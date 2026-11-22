import test from "node:test";
import assert from "node:assert/strict";

test("orders-cart", async () => {
const m=await import("../barrels/orders-cart.mjs");
const {buildOrder,OrderError,safeRedirect,rateLimit,__resetRateLimit,mergeCarts,orderToView,MOCK_PRODUCTS,MOCK_COUPONS,enrichProduct}=m;

// redirect
assert.equal(safeRedirect("/checkout"),"/checkout");
for (const bad of ["//evil.com","https://evil.com","/\\evil.com","javascript:1",null,undefined,"/login","/register"]) assert.equal(safeRedirect(bad),"/account/profile",String(bad));

// rate limit
__resetRateLimit(); let t=1000;
for(let i=0;i<5;i++) assert.ok(rateLimit("a",{limit:5,windowMs:60000,now:t+i}).ok);
assert.equal(rateLimit("a",{limit:5,windowMs:60000,now:t+10}).ok,false);
assert.ok(rateLimit("b",{limit:5,now:t}).ok);
assert.ok(rateLimit("a",{limit:5,windowMs:60000,now:t+61000}).ok);

// merge
const a=[{key:"k1",qty:2,maxStock:5},{key:"k2",qty:1,maxStock:5}];
const b=[{key:"k1",qty:4,maxStock:5},{key:"k3",qty:1,maxStock:5}];
const mg=mergeCarts(a,b); assert.equal(mg.length,3); assert.equal(mg.find(i=>i.key==="k1").qty,4);
assert.equal(mergeCarts(mg,mg).find(i=>i.key==="k1").qty,4); // idempotent
assert.equal(mergeCarts([{key:"x",qty:9,maxStock:3}],[{key:"x",qty:9,maxStock:3}])[0].qty,3);

// build-order
const prods=new Map(MOCK_PRODUCTS.map(enrichProduct).map(p=>[p.id,p]));
const p=prods.get("p-001");
const base={clientRequestId:"abcdef0123456789abcdef",items:[{productId:"p-001",colorName:p.colors[0].name,ram:8,storage:512,qty:2}],couponCode:null};
let r=buildOrder({request:base,products:prods,coupon:null,now:new Date("2026-11-13T00:00:00Z")});
assert.equal(r.lines[0].unitPrice,p.basePrice+60000); // server price (512GB delta)
assert.equal(r.totals.subtotal,(p.basePrice+60000)*2); assert.equal(r.totals.shipping,0);
assert.match(r.reference,/^ZM-20261113-[0-9A-Z]{4}$/);
assert.equal(r.reference,buildOrder({request:base,products:prods,coupon:null,now:new Date("2026-11-13T00:00:00Z")}).reference);
const err=(fn)=>{try{fn();}catch(e){return e}};
assert.equal(err(()=>buildOrder({request:{...base,items:[{...base.items[0],productId:"nope"}]},products:prods,coupon:null})).code,"PRODUCT_UNAVAILABLE");
assert.equal(err(()=>buildOrder({request:{...base,items:[{...base.items[0],colorName:"Pink"}]},products:prods,coupon:null})).code,"INVALID_VARIANT");
assert.equal(err(()=>buildOrder({request:{...base,items:[{...base.items[0],storage:9999}]},products:prods,coupon:null})).code,"INVALID_VARIANT");
// stock: 2 lines of same product summed
const split={...base,items:[{...base.items[0],qty:8},{...base.items[0],storage:256,qty:8}]};
assert.equal(err(()=>buildOrder({request:split,products:prods,coupon:null})).code,"OUT_OF_STOCK"); // stock 14 < 16
// coupon: unknown in firestore -> invalid; valid applies
assert.equal(err(()=>buildOrder({request:{...base,couponCode:"WELCOME10"},products:prods,coupon:null})).code,"INVALID_COUPON");
const c=MOCK_COUPONS.find(x=>x.code==="WELCOME10");
r=buildOrder({request:{...base,couponCode:"welcome10"},products:prods,coupon:c});
assert.equal(r.totals.discount,15000); assert.equal(r.couponCode,"WELCOME10");
// client-supplied price is ignored (schema doesn't carry it; builder only uses ids)
assert.ok(r.totals.total===r.totals.subtotal-15000);

// order view
const v=orderToView("id1",{reference:"ZM",createdAt:{toDate:()=>new Date("2026-01-01T00:00:00Z")},status:"pending",customer:{},address:{},items:[],totals:{}});
assert.equal(v.createdAt,"2026-01-01T00:00:00.000Z"); assert.equal(v.status,"Pending confirmation");
console.log("ALL LOGIC TESTS PASSED");
});
