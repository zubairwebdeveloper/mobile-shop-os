import test from "node:test";
import assert from "node:assert/strict";

test("account-api", async () => {
process.env.FIREBASE_ADMIN_PROJECT_ID="p";process.env.FIREBASE_ADMIN_CLIENT_EMAIL="e@p.iam";process.env.FIREBASE_ADMIN_PRIVATE_KEY="k";
const m=await import("../barrels/account-api.mjs");
let n=0; const ok=(c,msg)=>{assert.ok(c,msg);n++;};
// publicName
assert.equal(m.publicName("Ali Raza Khan"),"Ali K."); assert.equal(m.publicName("Sara"),"Sara"); assert.equal(m.publicName("","x@y.com"),"x"); n+=3;
// trade-in flow
ok(m.canTradeInTransition("submitted","offered","staff")); ok(!m.canTradeInTransition("submitted","accepted","customer"));
ok(m.canTradeInTransition("offered","accepted","customer")); ok(!m.canTradeInTransition("offered","completed","staff"));
ok(m.canTradeInTransition("accepted","completed","staff")); ok(!m.canTradeInTransition("declined","offered","staff"));
// repair: requested flow
ok(m.canRepairTransition("requested","received")); ok(!m.canRepairTransition("requested","delivered"));
// whatsapp
assert.equal(m.normalizeWhatsAppNumber("0300 1234567"),"923001234567"); assert.equal(m.normalizeWhatsAppNumber("+92 300-1234567"),"923001234567"); assert.equal(m.normalizeWhatsAppNumber("abc"),""); n+=3;
const l=m.whatsAppLink("03001234567","Hi & bye"); ok(l.startsWith("https://wa.me/923001234567?text=")&&l.includes("Hi%20%26%20bye"));
assert.equal(m.whatsAppLink("",""),null); n++;
// timeline
const t=m.buildTimeline({statusKey:"shipped",createdAt:"2026-11-01T10:00:00Z",statusHistory:[{status:"pending",at:"2026-11-01T10:00:00Z"},{status:"confirmed",at:"2026-11-02T10:00:00Z"},{status:"shipped",at:"2026-11-03T10:00:00Z"}]});
ok(Array.isArray(t)&&t.length>=3);
const tc=m.buildTimeline({statusKey:"cancelled",createdAt:"2026-11-01T10:00:00Z",statusHistory:[]}); ok(tc.some(x=>/cancel/i.test(JSON.stringify(x))));
const to=m.buildTimeline({statusKey:"confirmed",createdAt:"2026-11-01T10:00:00Z"}); ok(to.length>=2);
// wishlist merge
const w=m.mergeWishlists(["a","b"],["b","c"]); assert.deepEqual([...w].sort(),["a","b","c"]); n++;
// validations
ok(!m.reviewSaveSchema.safeParse({productId:"p",rating:0,title:"abc",text:"long enough text here"}).success);
ok(m.reviewSaveSchema.safeParse({productId:"p",rating:5,title:"Great",text:"Really good phone, works well."}).success);
ok(!m.ticketCreateSchema.safeParse({subject:"hi",category:"order",message:"x"}).success);
ok(m.ticketCreateSchema.safeParse({subject:"Late delivery",category:"order",message:"My order is late please help"}).success);
ok(!m.repairBookSchema.safeParse({customerName:"Ali",phone:"123",deviceModel:"X",issue:"broken screen badly"}).success);
ok(m.tradeInOfferSchema.safeParse({tradeInId:"t1",offer:50000}).success); ok(!m.tradeInOfferSchema.safeParse({tradeInId:"t1",offer:0}).success);
ok(!m.reviewModerateSchema.safeParse({reviewId:"r",status:"deleted"}).success);
// dispatcher
const post=(action,body,h={})=>m.POST(new Request("http://x/api/account/"+action,{method:"POST",headers:{"content-type":"application/json",...h},body:JSON.stringify(body)}),{params:Promise.resolve({action})});
let r=await post("nope",{}); ok([404,405].includes(r.status),"unknown "+r.status);
r=await post("__proto__",{}); ok([404,405].includes(r.status),"proto "+r.status);
r=await post("ticket-create",{subject:"Late delivery",category:"order",message:"help me please now"}); ok(r.status===401,"noauth "+r.status);
console.log("logic10 OK",n);
});
