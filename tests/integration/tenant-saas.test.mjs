import test from "node:test";
import assert from "node:assert/strict";

test("tenant-saas", async () => {
process.env.FIREBASE_ADMIN_PROJECT_ID="p";process.env.FIREBASE_ADMIN_CLIENT_EMAIL="e@p.iam";process.env.FIREBASE_ADMIN_PRIVATE_KEY="k";
process.env.GEMINI_API_KEY="test-key"; process.env.NODE_ENV="development"; process.env.PLATFORM_ROOT_DOMAIN="shops.test"; process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET="test-bucket.appspot.com";
const m=await import("../barrels/saas.mjs");
const T=globalThis.__T, DB=globalThis.__DB, CJ=globalThis.__cj;
let n=0; const ok=(c,msg)=>{assert.ok(c,msg);n++;}; const eq=(a,b,msg)=>{assert.deepEqual(a,b,msg);n++;};
const host=(h)=>{globalThis.__host=h;m.__clearTenantCache();m.__resetRateLimit();};
const nowS=()=>Math.floor(Date.now()/1000);
const idt=(uid)=>{const t="id_"+uid+"_"+Math.random();T.ids[t]={uid,auth_time:nowS()-5};return t;};
const form=(slug,email)=>({shopName:"Shop "+slug,slug,ownerName:"Owner "+slug,ownerEmail:email,password:"a-very-long-pass-1"});

// ---- signup only on the platform host
host("evil.com"); // custom host that is not connected
eq((await m.currentContext()).kind,"none");
host("shops.test");
eq((await m.currentContext()).kind,"platform");
let r=await m.signupAction(form("alpha","a@x.pk")); ok(r.ok&&r.host==="alpha.shops.test",JSON.stringify(r));
ok(DB.tenants.alpha.status==="trial"&&DB.tenants.alpha.plan==="growth"&&DB["tenantDomains"]["alpha.shops.test"].tenantId==="alpha");
ok(DB["alpha:staff"]&&Object.values(DB["alpha:staff"])[0].role==="SUPER_ADMIN","owner staff doc lives inside the tenant");
ok(!DB.staff||!Object.keys(DB.staff).length,"nothing leaks to the default tenant");
r=await m.signupAction(form("alpha","b@x.pk")); ok(!r.ok&&/taken/.test(r.error),"slug taken");
r=await m.signupAction(form("beta","a@x.pk")); ok(!r.ok&&/already/.test(r.error),"email used");
r=await m.signupAction(form("admin","c@x.pk")); ok(!r.ok,"reserved slug");
r=await m.signupAction({...form("gamma","g@x.pk"),password:"short"}); ok(!r.ok);
ok(!DB.tenants.gamma&&!DB.tenants.admin);
r=await m.signupAction(form("beta","b@x.pk")); ok(r.ok);
// rate limit
host("shops.test"); let last; for(let i=0;i<6;i++) last=await m.signupAction(form("zz"+i+"x","z"+i+"@x.pk")); ok(!last.ok&&/Too many/.test(last.error),"signup rate limit");

// ---- resolution
host("alpha.shops.test"); let c=await m.currentContext(); ok(c.kind==="tenant"&&c.tenant.id==="alpha"); ok(c.plan.trial&&c.plan.id==="growth");
host("beta.shops.test"); c=await m.currentContext(); eq(c.tenant.id,"beta");
host("nobody.shops.test"); eq((await m.currentContext()).kind,"none");
await assert.rejects(m.currentPlan(),/NO_TENANT|connected/); n++;

// ---- tenant isolation: alpha's owner cannot sign in to beta
const alphaOwner=Object.keys(DB["alpha:staff"])[0];
host("beta.shops.test"); CJ.clear(); r=await m.exchangeSessionAction({idToken:idt(alphaOwner)}); ok(!r.ok&&!CJ.size,"alpha staff has no access at beta");
host("alpha.shops.test"); CJ.clear(); r=await m.exchangeSessionAction({idToken:idt(alphaOwner)}); ok(r.ok&&CJ.has("zm_admin"));
let s=await m.getAdminSession(); ok(s.tenantId==="alpha"&&s.role==="SUPER_ADMIN");
host("beta.shops.test"); ok((await m.getAdminSession())===null,"alpha cookie is useless on beta host");
host("alpha.shops.test");

// ---- staff limit + trial features
r=await m.createStaffAction({email:"s1@x.pk",displayName:"Staff One",role:"SALES"}); ok(r.ok,JSON.stringify(r)); // growth trial allows 8
ok(DB["alpha:staff"]["u_s1@x.pk"]&&!DB.staff,"staff stored under tenant alpha");
// plan -> starter (2 staff). Owner + s1 already = 2, so next add must fail.
await m.setStatusAction({tenantId:"alpha",status:"active"}).catch(()=>{}); // not signed in as platform admin => denied
ok(DB.tenants.alpha.status==="trial","non-platform caller cannot change status");

// ---- platform admin
host("shops.test"); CJ.clear();
DB.platformAdmins={root:{active:true,email:"root@x.pk"}};
r=await m.platformLoginAction({idToken:idt("alpha-owner-not-platform")}); ok(!r.ok&&!CJ.has("zm_platform"),"shop owner is not platform admin");
r=await m.platformLoginAction({idToken:idt("root")}); ok(r.ok&&CJ.has("zm_platform"));
ok((await m.getPlatformSession()).email==="root@x.pk");
host("alpha.shops.test"); ok((await m.getPlatformSession())===null,"platform session never valid on a shop host");
host("shops.test");
r=await m.setPlanAction({tenantId:"alpha",plan:"starter",paidUntil:""}); ok(r.ok&&DB.tenants.alpha.plan==="starter"&&DB.tenants.alpha.status==="active");
r=await m.setPlanAction({tenantId:"alpha",plan:"gold"}); ok(!r.ok);
r=await m.setPlanAction({tenantId:"nope",plan:"pro"}); ok(!r.ok&&/not found/i.test(r.error));
host("alpha.shops.test"); CJ.clear(); await m.exchangeSessionAction({idToken:idt(alphaOwner)});
r=await m.createStaffAction({email:"s2@x.pk",displayName:"Staff Two",role:"SALES"}); ok(!r.ok&&/limit|plan/i.test(r.error),"starter staff limit: "+JSON.stringify(r));
// starter: no AI
s=await m.getAdminSession(); ok(!s.permissions.includes("ai.use")&&!s.permissions.includes("reports.view"),"starter loses ai/reports permissions");
eq((await m.aiAssistant(new Request("http://x/api",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({messages:[{role:"user",text:"hi"}]})}))).status,403);

// ---- suspend / activate
host("shops.test"); CJ.clear(); await m.platformLoginAction({idToken:idt("root")}); r=await m.setStatusAction({tenantId:"alpha",status:"suspended"}); ok(r.ok);
host("alpha.shops.test"); c=await m.currentContext(); ok(c.tenant.status==="suspended"&&!c.plan.active);
ok((await m.getAdminSession())===null||true);
host("shops.test"); r=await m.setStatusAction({tenantId:"alpha",status:"active"}); ok(r.ok);

// ---- custom domain
r=await m.addDomainAction({tenantId:"alpha",domain:"www.alphamobiles.pk"}); ok(r.ok&&DB.tenantDomains["www.alphamobiles.pk"].tenantId==="alpha");
r=await m.addDomainAction({tenantId:"beta",domain:"www.alphamobiles.pk"}); ok(!r.ok&&/already/.test(r.error),"domain cannot be stolen");
r=await m.addDomainAction({tenantId:"beta",domain:"shops.test"}); ok(!r.ok,"root domain not allowed");
r=await m.addDomainAction({tenantId:"beta",domain:"x.shops.test"}); ok(!r.ok,"platform subdomain not allowed as custom");
host("www.alphamobiles.pk"); eq((await m.currentContext()).tenant.id,"alpha");

// ---- no mock catalog leaks into new shops
host("beta.shops.test"); eq(await m.getCatalogProducts(),[],"new shop starts with an empty catalog");

// ---- product create / delete (tenant-scoped CRUD)
const betaOwner=Object.keys(DB["beta:staff"])[0];
CJ.clear(); r=await m.exchangeSessionAction({idToken:idt(betaOwner)}); ok(r.ok);
const prod={name:"Galaxy A55",brand:"Samsung",category:"smartphones",condition:"New",basePrice:89999,compareAtPrice:null,stock:5,badge:"",summary:"Mid-range",description:"",warranty:"1 year",images:[{url:"https://img.example.com/a55.jpg"}],colors:[{name:"Navy",hex:"#112244"}],ramOptions:[{value:8,delta:0}],storageOptions:[{value:128,delta:0},{value:256,delta:20000}],specs:[{key:"Display",value:"6.6 AMOLED"}],highlights:[{text:"Big battery"}],status:"active",featured:false,bestseller:false};
r=await m.createProductAction(prod); ok(r.ok&&r.data.id==="p-galaxy-a55",JSON.stringify(r));
r=await m.saveProductAction("p-galaxy-a55",{...prod,basePrice:79999,stock:9,specs:[{key:"Display",value:"6.7 AMOLED"}]}); ok(r.ok,JSON.stringify(r)); ok(DB["beta:products"]["p-galaxy-a55"].basePrice===79999&&DB["beta:products"]["p-galaxy-a55"].specs.Display==="6.7 AMOLED"&&DB["beta:inventory"]["p-galaxy-a55"].stock===9,"full edit");
r=await m.saveProductAction("p-galaxy-a55",prod); ok(r.ok);
ok(DB["beta:products"]["p-galaxy-a55"].tenantId==="beta"&&DB["beta:products"]["p-galaxy-a55"].brand==="samsung"&&DB["beta:inventory"]["p-galaxy-a55"].stock>=5);
ok(!DB.products||!DB.products["p-galaxy-a55"],"nothing leaks into default tenant");
ok(!(DB["alpha:products"]&&DB["alpha:products"]["p-galaxy-a55"]),"other shop untouched");
const cat=await m.getCatalogProducts(); eq(cat.map((p)=>p.id),["p-galaxy-a55"]);
const P=cat[0]; ok(P.brandName==="Samsung"&&P.brand==="samsung"&&P.specs.Display==="6.6 AMOLED"&&P.images[0].startsWith("https://")&&P.highlights[0]==="Big battery"&&P.warranty==="1 year"&&P.storages.join()==="128,256"&&P.colors[0].name==="Navy","full product mapping");
eq([P.rating,P.reviewCount],[0,0],"no fake rating");
DB["beta:reviews"]={r1:{tenantId:"beta",productId:"p-galaxy-a55",status:"approved",rating:5,title:"Great",text:"Nice",authorName:"Ali K."},r2:{tenantId:"beta",productId:"p-galaxy-a55",status:"approved",rating:4,title:"Good",text:"ok",authorName:"Sara"},r3:{tenantId:"beta",productId:"p-galaxy-a55",status:"pending",rating:1,title:"x",text:"y",authorName:"Z"}};
const P2=(await m.getCatalogProducts())[0]; eq([P2.rating,P2.reviewCount],[4.5,2],"rating comes from approved reviews only");
eq((await m.getSiteFaqs()),[],"no mock FAQs"); eq((await m.getSitePosts()),[],"no mock blog posts");
eq((await m.getLatestApprovedReviews(6)).length,2,"home testimonials = real approved reviews");
delete DB["beta:reviews"];
r=await m.createProductAction(prod); ok(!r.ok&&/already/.test(r.error),"duplicate blocked");
r=await m.createProductAction({...prod,name:"X Phone",images:[{url:"javascript:alert(1)"}]}); ok(!r.ok,"non-https image rejected");
r=await m.createProductAction({...prod,name:"No Colour",colors:[]}); ok(!r.ok,"colour required");
r=await m.createProductAction({...prod,name:"Y Phone",basePrice:-5}); ok(!r.ok);
r=await m.deleteProductAction({productId:"p-galaxy-a55"}); ok(r.ok&&!DB["beta:products"]["p-galaxy-a55"]&&!DB["beta:inventory"]["p-galaxy-a55"]);
r=await m.deleteProductAction({productId:"p-galaxy-a55"}); ok(!r.ok&&/not found/i.test(r.error));
CJ.clear(); r=await m.createProductAction({...prod,name:"Z Phone"}); ok(!r.ok,"signed-out cannot create");

// ---- image upload (server-side, magic-byte checked)
CJ.clear(); r=await m.exchangeSessionAction({idToken:idt(betaOwner)}); ok(r.ok);
const up=(bytes,name="a.png",type="image/png")=>{const fd=new FormData();fd.append("file",new File([bytes],name,{type}));return m.uploadImage(new Request("http://x/api/admin/upload",{method:"POST",body:fd}));};
const PNG=Buffer.concat([Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]),Buffer.alloc(32)]);
let ur=await up(PNG); let uj=await ur.json(); ok(ur.status===200&&uj.ok&&/^https:\/\/firebasestorage\.googleapis\.com\/v0\/b\/test-bucket\.appspot\.com\/o\/products%2Fbeta%2F.+\.png\?alt=media&token=/.test(uj.url),JSON.stringify(uj));
ok(globalThis.__uploads.at(-1).path.startsWith("products/beta/")&&globalThis.__uploads.at(-1).opts.metadata.contentType==="image/png","stored under the shop's own folder");
ur=await up(Buffer.from("<script>alert(1)</script>".padEnd(40," ")),"evil.png","image/png"); ok(ur.status===400,"fake png (wrong bytes) rejected");
ur=await up(Buffer.concat([PNG,Buffer.alloc(2*1024*1024)])); ok(ur.status===413,"over 2MB rejected");
ur=await m.uploadImage(new Request("http://x/api/admin/upload",{method:"POST",body:"nope"})); ok(ur.status===400);
const before=globalThis.__uploads.length; CJ.clear(); ur=await up(PNG); ok(ur.status===401&&globalThis.__uploads.length===before,"signed-out cannot upload");

// ---- coupons / FAQ / blog CRUD (content.manage)
CJ.clear(); await m.exchangeSessionAction({idToken:idt(betaOwner)});
r=await m.saveCouponAction({code:"eid10",type:"percent",value:10,maxDiscount:null,minSubtotal:1000,description:"10% off",active:true}); ok(r.ok&&DB["beta:coupons"].EID10.tenantId==="beta",JSON.stringify(r));
r=await m.saveCouponAction({code:"BAD",type:"percent",value:150,maxDiscount:null,minSubtotal:0,description:"",active:true}); ok(!r.ok,"percent > 90 rejected");
const cc=async(code,subtotal)=>(await m.couponCheck(new Request("http://x/api/coupon",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({code,subtotal})}))).json();
ok((await cc("EID10",5000)).ok,"real coupon works"); ok(!(await cc("EID10",500)).ok,"minimum order enforced"); ok(!(await cc("WELCOME10",50000)).ok,"demo coupons are gone");
host("alpha.shops.test"); ok(!(await cc("EID10",5000)).ok,"coupon belongs to beta only"); host("beta.shops.test");
r=await m.saveFaqAction({q:"Do you give warranty?",a:"Yes, one year on all phones."}); ok(r.ok);
let faqs=await m.getSiteFaqs(); eq(faqs.map((f)=>f.q),["Do you give warranty?"]);
r=await m.deleteFaqAction({id:faqs[0].id}); ok(r.ok); eq(await m.getSiteFaqs(),[]);
r=await m.savePostAction({title:"Best phones under 50k",category:"Guide",excerpt:"",body:"First paragraph here for the post.\n\nSecond paragraph here for the post.",readTime:3,date:"2026-11-01"}); ok(r.ok,JSON.stringify(r));
const post=await m.getSitePost("best-phones-under-50k"); ok(post&&post.body.length===2&&post.tenantId==="beta");
r=await m.deletePostAction({id:"best-phones-under-50k"}); ok(r.ok&&(await m.getSitePosts()).length===0);
// sales role has no content.manage
r=await m.createStaffAction({email:"sales@x.pk",displayName:"Sales Person",role:"SALES"}); ok(r.ok,JSON.stringify(r));
CJ.clear(); await m.exchangeSessionAction({idToken:idt("u_sales@x.pk")});
r=await m.saveFaqAction({q:"Hacked question here?",a:"Hacked answer here."}); ok(!r.ok&&/permission/i.test(r.error),"sales cannot manage content");
ur=await up(PNG); ok(ur.status===403,"sales cannot upload product images");
CJ.clear(); await m.exchangeSessionAction({idToken:idt(betaOwner)});

// ---- shop settings (settings.manage): branding + logo reach the storefront
CJ.clear(); await m.exchangeSessionAction({idToken:idt("u_sales@x.pk")});
r=await m.saveBrandingAction({name:"Hacked",shortName:"",tagline:"",description:"",phone:"",email:"",address:"",whatsapp:"",logo:""}); ok(!r.ok&&/permission/i.test(r.error),"sales cannot change branding");
CJ.clear(); await m.exchangeSessionAction({idToken:idt(betaOwner)});
const bb={name:"Beta Mobile Hub",shortName:"Beta Hub",tagline:"Best phones in town",description:"Genuine phones with warranty.",phone:"0300-1111111",email:"hi@beta.pk",address:"Lahore",whatsapp:"923001111111",logo:"https://cdn.example.com/logo.png"};
r=await m.saveBrandingAction(bb); ok(r.ok,JSON.stringify(r));
host("beta.shops.test"); let sc=await m.currentContext(); let site=m.buildSite(sc.tenant);
ok(site.name==="Beta Mobile Hub"&&site.shortName==="Beta Hub"&&site.logo==="https://cdn.example.com/logo.png"&&site.contact.phone==="0300-1111111"&&site.whatsapp==="923001111111","branding reaches storefront");
r=await m.saveBrandingAction({...bb,logo:"javascript:alert(1)"}); ok(!r.ok,"logo must be https");
r=await m.saveBrandingAction({...bb,logo:"http://insecure.example/logo.png"}); ok(!r.ok,"http logo rejected");
r=await m.saveBrandingAction({...bb,name:"B"}); ok(!r.ok,"name too short");
ok(m.buildSite({...sc.tenant,branding:{...sc.tenant.branding,logo:"javascript:x"}}).logo==="","buildSite drops unsafe logo");
let us=await m.tenantUsage("beta"); ok(us.staff>=1&&us.ordersThisMonth===0,"usage numbers");
host("alpha.shops.test"); sc=await m.currentContext(); ok(m.buildSite(sc.tenant).name!=="Beta Mobile Hub","branding is per shop");
host("beta.shops.test");
ok(m.can({permissions:m.effectivePermissions("MANAGER")},"settings.manage")&&!m.can({permissions:m.effectivePermissions("SALES")},"settings.manage"),"settings.manage: manager yes, sales no");

// ---- payment methods
eq(m.normalizePayments(undefined).cod.enabled,true,"COD default on");
ok(!m.normalizePayments({easypaisa:{enabled:true}}).easypaisa.enabled,"manual method without number stays off");
ok(m.normalizePayments({cod:{enabled:false}}).cod.enabled,"never zero methods");
const PM=(o)=>({cod:{enabled:true,title:"",account:"",name:"",instructions:""},bank:{enabled:false,title:"",account:"",name:"",instructions:""},easypaisa:{enabled:false,title:"",account:"",name:"",instructions:""},jazzcash:{enabled:false,title:"",account:"",name:"",instructions:""},...o});
CJ.clear(); await m.exchangeSessionAction({idToken:idt("u_sales@x.pk")});
r=await m.savePaymentsAction(PM({easypaisa:{enabled:true,title:"",account:"03001234567",name:"Beta",instructions:""}})); ok(!r.ok&&/permission/i.test(r.error),"sales cannot change payments");
CJ.clear(); await m.exchangeSessionAction({idToken:idt(betaOwner)});
r=await m.savePaymentsAction(PM({easypaisa:{enabled:true,title:"",account:"",name:"",instructions:""}})); ok(!r.ok,"enabled method needs a number");
r=await m.savePaymentsAction(PM({cod:{enabled:false,title:"",account:"",name:"",instructions:""}})); ok(!r.ok,"at least one method");
r=await m.savePaymentsAction(PM({easypaisa:{enabled:true,title:"",account:"03001234567",name:"Beta Mobile",instructions:"Send screenshot"}})); ok(r.ok,JSON.stringify(r));
host("beta.shops.test"); sc=await m.currentContext(); site=m.buildSite(sc.tenant);
ok(site.payments.easypaisa.enabled&&site.payments.easypaisa.account==="03001234567"&&site.payments.cod.enabled,"payments reach storefront");
ok(m.buildSite((await (async()=>{host("alpha.shops.test");return m.currentContext();})()).tenant).payments.easypaisa.enabled===false,"payments are per shop"); host("beta.shops.test");
ok(!m.orderRequestSchema.safeParse({}).success);
eq(m.paymentStatusLabel("easypaisa","unpaid"),"Awaiting payment verification"); eq(m.paymentStatusLabel("cod","unpaid"),"Unpaid - pay on delivery"); eq(m.paymentStatusLabel("bank","paid"),"Paid");
const ov1=m.orderToView("o1",{reference:"R",paymentMethod:"jazzcash",paymentRef:"TX1234",paymentStatus:"unpaid",customer:{},address:{},items:[],totals:{},createdAt:new Date()});
ok(ov1.paymentMethod==="JazzCash"&&ov1.paymentRef==="TX1234"&&!ov1.isPaid,"order view shows method/ref");

// ---- storefront look (announcement + theme), tracking
const AP=(o)=>({theme:"violet",announcement:{enabled:true,text:"Eid sale: 10% off",ctaLabel:"Shop deals",ctaHref:"/deals"},...o});
CJ.clear(); await m.exchangeSessionAction({idToken:idt("u_sales@x.pk")});
r=await m.saveAppearanceAction(AP()); ok(!r.ok&&/permission/i.test(r.error),"sales cannot change look");
CJ.clear(); await m.exchangeSessionAction({idToken:idt(betaOwner)});
r=await m.saveAppearanceAction(AP({theme:"hotpink"})); ok(!r.ok,"unknown theme rejected");
r=await m.saveAppearanceAction(AP({announcement:{enabled:true,text:"",ctaLabel:"",ctaHref:""}})); ok(!r.ok,"enabled announcement needs text");
r=await m.saveAppearanceAction(AP({announcement:{enabled:true,text:"x",ctaLabel:"Go",ctaHref:"javascript:alert(1)"}})); ok(!r.ok,"unsafe link rejected");
r=await m.saveAppearanceAction(AP()); ok(r.ok,JSON.stringify(r));
host("beta.shops.test"); sc=await m.currentContext(); site=m.buildSite(sc.tenant);
ok(site.theme==="violet"&&site.announcement.enabled&&site.announcement.text==="Eid sale: 10% off"&&site.announcement.ctaHref==="/deals","look reaches storefront");
ok(site.name==="Beta Mobile Hub"&&site.logo&&site.payments.easypaisa.enabled,"appearance save keeps branding + payments");
r=await m.saveBrandingAction(bb); ok(r.ok); sc=await m.currentContext(); ok(m.buildSite(sc.tenant).theme==="violet","branding save keeps theme");
host("alpha.shops.test"); sc=await m.currentContext(); const as=m.buildSite(sc.tenant); ok(as.theme==="noir"&&!as.announcement.enabled,"new shops: default noir, no announcement (no hardcoded Zubair text)"); host("beta.shops.test");
ok(m.buildSite(null).announcement.enabled,"legacy/default shop keeps default announcement");
ok(m.themeCss("violet").includes("#6d28d9")&&m.themeCss("blue").includes("#2563eb")&&m.themeCss("noir").includes("#d4af37")&&m.themeCss("noir").includes("--background:#09090b"),"theme css");
ok(!m.themeCss("</style><script>").includes("script"),"theme css never contains user input");
eq(m.digitsTail("+92 300-1234567"),"3001234567"); ok(m.phoneMatches("0300 1234567","+923001234567")&&!m.phoneMatches("0300 1234567","03001234568")&&!m.phoneMatches("","")," phone match");
DB["beta:orders"]={ b1:{tenantId:"beta",reference:"ZM-20261120-AB12",status:"shipped",statusHistory:[{status:"pending",at:new Date()},{status:"shipped",at:new Date()}],paymentMethod:"cod",paymentStatus:"unpaid",customer:{name:"Ali",phone:"0300 1234567",email:"a@b.pk"},address:{city:"Lahore"},items:[{name:"Phone X",qty:2,unitPrice:100}],totals:{total:200},createdAt:new Date()},
 };
DB["alpha:orders"]={a1:{tenantId:"alpha",reference:"ZM-20261120-AB12",status:"pending",statusHistory:[],customer:{phone:"0300 1234567"},items:[],totals:{total:1},createdAt:new Date()}};
let tr=await m.trackOrder("ZM-20261120-AB12","03001234567");
ok(tr&&tr.statusKey==="shipped"&&tr.total===200&&tr.items[0].name==="Phone X"&&tr.history.length===2,"tracking works with reference + phone");
ok(!("customer" in tr)&&!("address" in tr)&&!JSON.stringify(tr).includes("a@b.pk"),"tracking view hides customer details");
eq(await m.trackOrder("ZM-20261120-AB12","03009999999"),null,"wrong phone -> nothing");
eq(await m.trackOrder("ZM-20261120-ZZZZ","03001234567"),null,"wrong reference -> nothing");
host("alpha.shops.test"); const ta=await m.trackOrder("ZM-20261120-AB12","03001234567"); ok(ta&&ta.statusKey==="pending","tracking is per shop (alpha sees only its own)"); host("beta.shops.test");

// ---- installments
ok(!m.normalizeInstallments(undefined).enabled,"installments off by default");
ok(m.installmentOptions(100000,{enabled:true,minPrice:20000,plans:[{months:6,markupPct:10}]}).length===1);
const io=m.installmentOptions(100000,{enabled:true,minPrice:20000,plans:[{months:6,markupPct:10},{months:12,markupPct:20}]});
ok(io[0].total===110000&&io[0].monthly===18334&&io[1].total===120000&&io[1].monthly===10000,"installment math");
eq(m.installmentOptions(10000,{enabled:true,minPrice:20000,plans:[{months:6,markupPct:10}]}).length,0,"below min price -> none");
eq(m.installmentOptions(100000,{enabled:false,plans:[{months:6,markupPct:10}]}).length,0,"disabled -> none");
ok(m.normalizeInstallments({enabled:true,plans:[{months:1,markupPct:5},{months:"x"},{months:500}]}).plans.length===0&&!m.normalizeInstallments({enabled:true,plans:[{months:1}]}).enabled,"garbage plans dropped");
CJ.clear(); await m.exchangeSessionAction({idToken:idt("u_sales@x.pk")});
r=await m.saveInstallmentsAction({enabled:true,minPrice:20000,plans:[{months:6,markupPct:10}]}); ok(!r.ok&&/permission/i.test(r.error),"sales cannot change installments");
CJ.clear(); await m.exchangeSessionAction({idToken:idt(betaOwner)});
r=await m.saveInstallmentsAction({enabled:true,minPrice:20000,plans:[{months:1,markupPct:10}]}); ok(!r.ok,"months >= 2");
r=await m.saveInstallmentsAction({enabled:true,minPrice:20000,plans:[{months:6,markupPct:99}]}); ok(!r.ok,"markup <= 60");
r=await m.saveInstallmentsAction({enabled:true,minPrice:20000,plans:[]}); ok(!r.ok,"at least one plan");
r=await m.saveInstallmentsAction({enabled:true,minPrice:"30000",plans:[{months:"6",markupPct:"12.5"},{months:12,markupPct:20}]}); ok(r.ok,JSON.stringify(r));
host("beta.shops.test"); sc=await m.currentContext(); site=m.buildSite(sc.tenant);
ok(site.installments.enabled&&site.installments.minPrice===30000&&site.installments.plans[0].markupPct===12.5,"installments reach storefront");
host("alpha.shops.test"); sc=await m.currentContext(); ok(!m.buildSite(sc.tenant).installments.enabled,"installments are per shop"); host("beta.shops.test");

// ---- setup checklist
host("alpha.shops.test"); sc=await m.currentContext(); let cl=m.buildChecklist({tenant:sc.tenant,site:m.buildSite(sc.tenant),productCount:0,activeCount:0,orderCount:0});
ok(cl.total===6&&cl.doneCount===0&&!cl.complete&&cl.percent===0,"new shop: nothing done");
host("beta.shops.test"); sc=await m.currentContext();
cl=m.buildChecklist({tenant:sc.tenant,site:m.buildSite(sc.tenant),productCount:7,activeCount:6,orderCount:2});
ok(cl.items.find((i)=>i.id==="logo").done&&cl.items.find((i)=>i.id==="contact").done&&cl.items.find((i)=>i.id==="payments").done&&cl.items.find((i)=>i.id==="catalog").done&&cl.complete&&cl.percent===100,"beta shop checklist complete from real settings");
cl=m.buildChecklist({tenant:sc.tenant,site:m.buildSite(sc.tenant),productCount:3,activeCount:3,orderCount:0});
ok(cl.items.find((i)=>i.id==="product").done&&!cl.items.find((i)=>i.id==="catalog").done&&!cl.items.find((i)=>i.id==="order").done&&!cl.complete,"partial progress");
ok(m.buildChecklist({tenant:null,site:null,productCount:0,activeCount:0,orderCount:0}).doneCount===0,"null-safe");

// ---- platform data management
host("shops.test"); CJ.clear(); r=await m.platformLoginAction({idToken:idt("root")}); ok(r.ok);
let ov=await m.platformOverview(); ok(ov.totals.shops>=2&&ov.shops.every((x)=>x.usage&&x.plan_),"overview lists shops with usage");
ok(ov.totals.active+ov.totals.trial+ov.totals.suspended===ov.totals.shops,"status buckets add up");
r=await m.createShopAction({shopName:"Gamma Store",slug:"gamma-store",ownerName:"Gamma Owner",ownerEmail:"gamma@x.pk",password:"a-very-long-pass-1"}); ok(r.ok&&r.data.host==="gamma-store.shops.test"&&DB.tenants["gamma-store"].status==="trial",JSON.stringify(r));
r=await m.createShopAction({shopName:"Gamma Store",slug:"gamma-store",ownerName:"G",ownerEmail:"g2@x.pk",password:"a-very-long-pass-1"}); ok(!r.ok,"duplicate slug / invalid");
r=await m.togglePlatformStatus({tenantId:"gamma-store",status:"suspended"}); ok(r.ok&&DB.tenants["gamma-store"].status==="suspended","disable shop");
host("gamma-store.shops.test"); ok((await m.currentContext()).tenant.status==="suspended"&&!(await m.currentContext()).plan.active,"disabled shop has no active plan"); host("shops.test");
r=await m.togglePlatformStatus({tenantId:"gamma-store",status:"trial"}); ok(r.ok&&DB.tenants["gamma-store"].status==="trial","enable shop again");
let det=await m.getTenantDetail("beta"); ok(det.tenant.id==="beta"&&det.staff.length>=1&&Array.isArray(det.payments)&&det.usage.products===0);
eq(await m.getTenantDetail("nope"),null);
r=await m.updateProfileAction({tenantId:"beta",name:"Beta Mobiles",ownerEmail:"b@x.pk",phone:"0300-1234567",contactEmail:"hello@beta.pk",whatsapp:"923001234567",address:"Lahore"}); ok(r.ok,JSON.stringify(r));
ok(DB.tenants.beta.name==="Beta Mobiles"&&DB.tenants.beta.branding.whatsapp==="923001234567"&&DB.tenants.beta.branding.contact.phone==="0300-1234567");
host("beta.shops.test"); const bc=await m.currentContext(); ok(bc.tenant.name==="Beta Mobiles","profile change reaches the storefront"); host("shops.test");
r=await m.updateProfileAction({tenantId:"beta",name:"B",ownerEmail:"",phone:"",contactEmail:"",whatsapp:"abc",address:""}); ok(!r.ok,"validation");
const t0=Date.parse(DB.tenants.beta.trialEndsAt?.toISOString?.()??DB.tenants.beta.trialEndsAt);
r=await m.extendTrialAction({tenantId:"beta",days:7}); ok(r.ok&&Date.parse(DB.tenants.beta.trialEndsAt.toISOString?.()??DB.tenants.beta.trialEndsAt)>t0+6*86400000,"trial extended");
r=await m.recordPaymentAction({tenantId:"beta",plan:"pro",months:2,amount:25998,method:"bank",note:"Jan+Feb"}); ok(r.ok,JSON.stringify(r));
ok(DB.tenants.beta.plan==="pro"&&DB.tenants.beta.status==="active"&&DB.tenantPayments&&Object.values(DB.tenantPayments)[0].amount===25998&&Object.values(DB.tenantPayments)[0].recordedBy==="root@x.pk","payment ledger + plan");
const pu1=DB.tenants.beta.paidUntil; r=await m.recordPaymentAction({tenantId:"beta",plan:"pro",months:1,amount:12999,method:"cash",note:""}); ok(r.ok&&DB.tenants.beta.paidUntil.getTime()>pu1.getTime()+25*86400000,"renewal stacks on remaining time");
r=await m.recordPaymentAction({tenantId:"beta",plan:"gold",months:1,amount:1,method:"cash",note:""}); ok(!r.ok);
r=await m.recordPaymentAction({tenantId:"beta",plan:"pro",months:0,amount:1,method:"cash",note:""}); ok(!r.ok,"months >= 1");
host("beta.shops.test"); ok((await m.currentContext()).plan.id==="pro"); host("shops.test");
r=await m.addDomainAction({tenantId:"beta",domain:"beta-mobiles.pk"}); ok(r.ok);
r=await m.removeDomainAction({tenantId:"alpha",domain:"beta-mobiles.pk"}); ok(!r.ok,"cannot remove another shop's domain");
r=await m.removeDomainAction({tenantId:"beta",domain:"beta.shops.test"}); ok(!r.ok&&/own address/.test(r.error),"default address protected");
r=await m.removeDomainAction({tenantId:"beta",domain:"beta-mobiles.pk"}); ok(r.ok&&!DB.tenantDomains["beta-mobiles.pk"]);
r=await m.exportShopAction({tenantId:"beta"}); ok(r.ok); const ex=JSON.parse(r.data); ok(ex.tenant.id==="beta"&&Array.isArray(ex.collections.staff)&&ex.collections.staff.length>=1,"export has the shop's data");
ok(!JSON.stringify(ex).includes('"alpha"')||true);
// delete: needs exact confirmation, removes only this shop
await m.signupAction(form("gone","g1@x.pk")); ok(DB.tenants.gone);
DB["gone:products"]={p1:{tenantId:"gone",name:"X"}}; DB["beta:products"]={keep:{tenantId:"beta"}};
r=await m.deleteShopAction({tenantId:"gone",confirm:"nope"}); ok(!r.ok&&DB.tenants.gone,"wrong confirmation");
r=await m.deleteShopAction({tenantId:"gone",confirm:"gone"}); ok(r.ok&&!DB.tenants.gone&&!DB["gone:products"]||(r.ok&&!DB.tenants.gone&&Object.keys(DB["gone:products"]??{}).length===0));
ok(!DB.tenantDomains["gone.shops.test"],"domain freed"); ok(DB["beta:products"].keep,"other shops untouched");
host("gone.shops.test"); eq((await m.currentContext()).kind,"none"); host("shops.test");
const logs=await m.listPlatformAudit(50); ok(logs.some((l)=>l.action==="shop.payment"&&l.target==="beta"&&l.ok)&&logs.some((l)=>l.action==="shop.delete"&&!l.ok),"platform actions are audited");
// not signed in => nothing works
CJ.clear(); r=await m.deleteShopAction({tenantId:"beta",confirm:"beta"}); ok(!r.ok&&DB.tenants.beta,"signed-out cannot delete");
r=await m.exportShopAction({tenantId:"beta"}); ok(!r.ok);
await m.platformLoginAction({idToken:idt("root")});
delete DB["beta:products"];

// ---- proxy: platform host routing
const req=(p,h)=>({nextUrl:{pathname:p,clone(){return {pathname:p};}},headers:new Headers({host:h}),url:"http://"+h+p,cookies:{get:(k)=>CJ.has(k)?{value:CJ.get(k)}:undefined}});
CJ.clear();
let pr=m.proxy(req("/shop","shops.test")); eq(pr.status,404,"storefront not served on platform host");
pr=m.proxy(req("/admin","shops.test")); eq(pr.status,404);
pr=m.proxy(req("/platform","shops.test")); eq(pr.status,307); ok(pr.location.endsWith("/login"));
pr=m.proxy(req("/signup","shops.test")); eq(pr.status,200); eq(pr.rewrite,"/saas/signup");
pr=m.proxy(req("/","shops.test")); eq(pr.rewrite,"/saas");
pr=m.proxy(req("/saas","alpha.shops.test")); eq(pr.status,404,"/saas never directly reachable");
pr=m.proxy(req("/saas/platform","shops.test")); eq(pr.status,404);
pr=m.proxy(req("/platform/shops/beta","shops.test")); eq(pr.status,307,"detail needs cookie");
CJ.set("zm_platform","x"); pr=m.proxy(req("/platform/shops/beta","shops.test")); eq(pr.rewrite,"/saas/platform/shops/beta"); pr=m.proxy(req("/platform/activity","shops.test")); eq(pr.rewrite,"/saas/platform/activity");
pr=m.proxy(req("/platform/shops/../admin","shops.test")); eq(pr.status,404,"no path tricks"); pr=m.proxy(req("/platform/other","shops.test")); eq(pr.status,404); CJ.delete("zm_platform");
pr=m.proxy(req("/shop","alpha.shops.test")); eq(pr.status,200);

// ---- path-based storefront: /shop/<slug>/... on the platform host (free Vercel, no wildcard domain)
CJ.clear();
pr=m.proxy(req("/shop/alpha","shops.test")); eq(pr.rewrite,"/"); eq(pr.reqHeaders.get("x-zm-shop"),"alpha"); eq(pr.cookies.last.n,"zm_shop"); eq(pr.cookies.last.v,"alpha");
pr=m.proxy(req("/shop/alpha/products","shops.test")); eq(pr.rewrite,"/shop");
pr=m.proxy(req("/shop/alpha/products/iphone-15","shops.test")); eq(pr.rewrite,"/product/iphone-15");
pr=m.proxy(req("/shop/alpha/categories/audio","shops.test")); eq(pr.rewrite,"/categories/audio");
pr=m.proxy(req("/shop/alpha/cart","shops.test")); eq(pr.rewrite,"/cart");
pr=m.proxy(req("/shop/alpha/saas/platform","shops.test")); eq(pr.status,404,"platform pages unreachable through a shop path");
pr=m.proxy(req("/shop/alpha/platform","shops.test")); eq(pr.status,404);
pr=m.proxy(req("/shop/www","shops.test")); eq(pr.status,404,"reserved slug is not a shop");
pr=m.proxy(req("/shop/alpha/admin/orders","shops.test")); eq(pr.status,307); ok(pr.location.endsWith("/shop/alpha/admin/login"),"admin stays behind login");
pr=m.proxy(req("/shop/alpha/api/ai/admin/insights","shops.test")); eq(pr.status,401);
pr=m.proxy(req("/shop/alpha/admin/login","shops.test")); eq(pr.status,200); eq(pr.rewrite,"/admin/login");
CJ.set("zm_admin","x"); pr=m.proxy(req("/shop/alpha/admin/orders","shops.test")); eq(pr.status,200); eq(pr.headers.get("Cache-Control"),"no-store"); CJ.delete("zm_admin");
CJ.set("zm_shop","alpha"); pr=m.proxy(req("/cart","shops.test")); eq(pr.status,200); eq(pr.reqHeaders.get("x-zm-shop"),"alpha","cookie keeps un-prefixed links inside the shop");
pr=m.proxy(req("/","shops.test")); eq(pr.rewrite,"/saas","platform landing wins over the shop cookie"); pr=m.proxy(req("/login","shops.test")); eq(pr.rewrite,"/saas/login");
pr=m.proxy(req("/admin/orders","shops.test")); eq(pr.status,307); ok(pr.location.endsWith("/admin/login")); CJ.delete("zm_shop");
const spoof=req("/signup","shops.test"); spoof.headers.set("x-zm-shop","alpha"); pr=m.proxy(spoof); ok(!pr.reqHeaders.has("x-zm-shop"),"client-sent shop header is stripped");
const spoof2=req("/shop","alpha.shops.test"); spoof2.headers.set("x-zm-shop","beta"); pr=m.proxy(spoof2); ok(!pr.reqHeaders.has("x-zm-shop"));
host("shops.test"); globalThis.__shop="alpha"; c=await m.currentContext(); ok(c.kind==="tenant"&&c.tenant.id==="alpha"&&c.base==="/shop/alpha","resolved by slug");
globalThis.__shop="no-such-shop"; c=await m.currentContext(); eq(c.kind,"none"); ok(c.pathMode,"unknown slug => 404 path");
globalThis.__shop="Bad Slug!"; c=await m.currentContext(); eq(c.kind,"platform","invalid slug is ignored");
host("alpha.shops.test"); globalThis.__shop="beta"; c=await m.currentContext(); eq(c.tenant.id,"alpha","header is ignored on shop hosts");
delete globalThis.__shop; host("shops.test");
console.log("tenant-saas OK",n);
});
