import test from "node:test";
import assert from "node:assert/strict";

test("admin-auth-rbac", async () => {
process.env.FIREBASE_ADMIN_PROJECT_ID="p";process.env.FIREBASE_ADMIN_CLIENT_EMAIL="e@p.iam";process.env.FIREBASE_ADMIN_PRIVATE_KEY="k";
process.env.GEMINI_API_KEY="test-key"; process.env.NODE_ENV="development";

const m=await import("../barrels/admin-auth-rbac.mjs");
const T=globalThis.__T, DB=globalThis.__DB, CJ=globalThis.__cj;
let n=0; const ok=(c,msg)=>{assert.ok(c,msg);n++;}; const eq=(a,b,msg)=>{assert.deepEqual(a,b,msg);n++;};
const rejects=async(p,re)=>{try{await p;}catch(e){assert.match(String(e.message),re);n++;return;}assert.fail("expected rejection "+re);};
const nowS=()=>Math.floor(Date.now()/1000);

// ---- RBAC (pure)
eq(m.effectivePermissions("SUPER_ADMIN",[]).length,Object.keys(m.PERMISSIONS).length);
ok(!m.effectivePermissions("MANAGER").includes("staff.manage")&&!m.effectivePermissions("MANAGER").includes("audit.view"));
ok(!m.effectivePermissions("SALES",["staff.manage","orders.view","fake.perm"]).includes("staff.manage"));
eq(m.effectivePermissions("SALES",["staff.manage","orders.view","fake.perm"]),["orders.view"]);
eq(m.effectivePermissions("HACKER"),[]); ok(!m.can(null,"orders.view")); ok(m.can({permissions:["a"]},"a"));
ok(m.can({permissions:m.effectivePermissions("SUPPORT")},"support.manage")&&!m.can({permissions:m.effectivePermissions("SUPPORT")},"inventory.manage"));

// ---- seed
const seedStaff=(uid,role,extra={})=>{(DB.staff??={})[uid]={tenantId:"zubair-mobile",email:uid+"@shop.pk",displayName:uid,role,active:true,...extra};};
seedStaff("boss","SUPER_ADMIN"); seedStaff("sam","SALES"); seedStaff("gone","SUPPORT",{active:false}); seedStaff("alien","SALES",{tenantId:"other"});
const idt=(uid,age=10)=>{const t="id_"+uid+"_"+Math.random();T.ids[t]={uid,auth_time:nowS()-age};return t;};
const login=async(uid,age)=>{CJ.clear();m.__resetRateLimit();return m.exchangeSessionAction({idToken:idt(uid,age)});};

// ---- no cookie
ok((await m.getAdminSession())===null);
await rejects(m.requireAdminAction("orders.manage"),/UNAUTHORIZED|Error/);
await rejects(m.requireAdminPage("orders.view"),/REDIRECT:\/admin\/login/);
// ---- login exchange
let r=await login("nobody"); ok(!r.ok); ok(!CJ.size,"no cookie for non-staff");
r=await login("gone"); ok(!r.ok&&!CJ.size,"inactive");
r=await login("alien"); ok(!r.ok&&!CJ.size,"other tenant");
r=await login("sam",600); ok(!r.ok&&!CJ.size,"stale token");
eq(r.error,(await login("nobody")).error,"same error for every failure");
r=await m.exchangeSessionAction({idToken:"short"}); ok(!r.ok);
r=await login("sam"); ok(r.ok&&CJ.has("zm_admin")); ok(globalThis.__lastOpts.httpOnly===true&&globalThis.__lastOpts.sameSite==="strict"&&globalThis.__lastOpts.maxAge===28800);
let s=await m.getAdminSession(); eq(s.role,"SALES"); ok(s.permissions.includes("orders.manage")&&!s.permissions.includes("staff.manage"));
// permissions
ok((await m.requireAdminAction("orders.manage")).uid==="sam");
await rejects(m.requireAdminAction("staff.manage"),/FORBIDDEN|Error/);
await rejects(m.requireAdminPage("staff.manage"),/NOTFOUND/);
await rejects(m.requireAdminPage("reports.view"),/NOTFOUND/);
// disabling takes effect instantly (staff doc re-read)
DB.staff.sam.active=false; ok((await m.getAdminSession())===null); DB.staff.sam.active=true;
// role downgrade is instant
DB.staff.sam.permissions=["orders.view"]; await rejects(m.requireAdminAction("orders.manage"),/Error|FORBIDDEN/); delete DB.staff.sam.permissions;
// revoked session
T.revoked.push("sam"); ok((await m.getAdminSession())===null); T.revoked.length=0;
// tampered cookie
CJ.set("zm_admin","garbage"); ok((await m.getAdminSession())===null); await login("sam");

// ---- runAdminAction + audit via real actions
const audits=()=>Object.values(DB.auditLogs??{});
let before=audits().length;
r=await m.adjustStockAction({productId:"p1",newStock:5,reason:"recount"}); // SALES lacks inventory.manage
ok(!r.ok&&/permission/.test(r.error),"forbidden msg"); const a1=audits().at(-1); ok(a1.ok===false&&a1.note==="forbidden"&&a1.action==="stock.adjust"&&a1.actorEmail==="sam@shop.pk");
r=await m.setOrderStatusAction({orderId:"o1",status:"confirmed"}); ok(audits().length>before+1); // allowed perm: fails downstream (no order) but is audited
const a2=audits().at(-1); ok(a2.action==="order.status"&&a2.target==="orderId:o1"&&!JSON.stringify(a2).includes("confirmed"),"audit has no input values");
r=await m.replyTicketAction({ticketId:"t",message:"hello"}); ok(!r.ok);
CJ.clear(); r=await m.setOrderStatusAction({orderId:"o1",status:"confirmed"}); ok(!r.ok&&/expired/.test(r.error),"no session");

// ---- staff management
await login("sam"); r=await m.createStaffAction({email:"new@shop.pk",displayName:"New Guy",role:"SALES"}); ok(!r.ok&&/permission/.test(r.error),"sales cannot add staff");
await login("boss");
r=await m.createStaffAction({email:"new@shop.pk",displayName:"New Guy",role:"SALES"}); ok(r.ok&&r.data.resetLink.includes("reset/")); ok(T.created.password.length>=24,"random password"); ok(r.data.existingAccount===false&&!T.claims["u_new@shop.pk"],"no custom claims; provisioned by us");
ok(DB.staff["u_new@shop.pk"].role==="SALES"&&DB.staff["u_new@shop.pk"].active===true);
r=await m.createStaffAction({email:"new@shop.pk",displayName:"New Guy",role:"SALES"}); ok(!r.ok&&/already/.test(r.error));
ok(!m.staffCreateSchema.safeParse({email:"x@y.pk",displayName:"Xy",role:"SUPER_ADMIN"}).success,"UI cannot create super admin");
ok(!m.staffCreateSchema.safeParse({email:"x@y.pk",displayName:"Xy",role:"SALES",permissions:["nope"]}).success);
r=await m.updateStaffAction({uid:"boss",role:"SALES"}); ok(!r.ok&&/own access/.test(r.error),"self");
seedStaff("boss2","SUPER_ADMIN"); r=await m.updateStaffAction({uid:"boss2",role:"SALES"}); ok(!r.ok&&/script/.test(r.error),"super admin protected");
r=await m.setStaffActiveAction({uid:"boss2",active:false}); ok(!r.ok,"cannot disable super admin");
r=await m.updateStaffAction({uid:"sam",role:"MANAGER",permissions:["orders.view","staff.manage"]}); ok(r.ok);
eq(m.effectivePermissions(DB.staff.sam.role,DB.staff.sam.permissions),["orders.view"],"staff.manage never granted via override");
r=await m.updateStaffAction({uid:"sam",role:"SUPPORT"}); ok(r.ok&&!("permissions" in DB.staff.sam),"back to role defaults");
r=await m.setStaffActiveAction({uid:"sam",active:false}); ok(r.ok&&DB.staff.sam.active===false&&typeof DB.staff.sam.sessionsValidAfter==="number"&&!T.updates.some(u=>u.uid==="sam"&&u.disabled===true),"disable only blocks this shop (no global account disable)");
r=await m.setStaffActiveAction({uid:"ghost",active:true}); ok(!r.ok&&/not found/i.test(r.error));
ok(audits().some(a=>a.action==="staff.create")&&audits().some(a=>a.action==="staff.active"));
const logs=await m.listAuditLogs(); ok(logs.length>5&&!("password" in logs[0]));
// audit list is only for audit.view; logout
r=await m.logoutAction(); ok(r.ok&&!CJ.size&&typeof DB.staff.boss.sessionsValidAfter==="number"); ok(audits().some(a=>a.action==="admin.logout"));

// ---- proxy
const req=(p,host="shop.test")=>({nextUrl:{pathname:p},headers:new Headers({host}),url:"http://x"+p,cookies:{get:(n)=>CJ.has(n)?{value:CJ.get(n)}:undefined}});
CJ.clear();
let pr=m.proxy(req("/admin/orders")); eq(pr.status,307); ok(pr.location.endsWith("/admin/login"));
pr=m.proxy(req("/admin")); eq(pr.status,307);
pr=m.proxy(req("/admin/login")); eq(pr.status,200);
pr=m.proxy(req("/api/ai/admin/insights")); eq(pr.status,401);
pr=m.proxy(req("/shop")); eq(pr.status,200); eq(pr.headers.get("X-Frame-Options"),"DENY"); ok(!pr.headers.has("Cache-Control"));
CJ.set("zm_admin","x"); pr=m.proxy(req("/admin/orders")); eq(pr.status,200); eq(pr.headers.get("Cache-Control"),"no-store"); ok(pr.headers.get("X-Robots-Tag").includes("noindex"));

// ---- AI admin API authorization
const call=(route,body)=>{m.__resetRateLimit();return route(new Request("http://x/api",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)}));};
CJ.clear(); eq((await call(m.insights,{})).status,401); eq((await call(m.aiAssistant,{messages:[{role:"user",text:"hi"}]})).status,401);
DB.staff.sam.active=true; T.revoked.length=0; await login("sam"); // SUPPORT now: no ai.use, no reports.view
eq((await call(m.aiAssistant,{messages:[{role:"user",text:"hi"}]})).status,403); eq((await call(m.insights,{})).status,403);
console.log("logic11 OK",n);
});
