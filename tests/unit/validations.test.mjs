import test from "node:test";
import assert from "node:assert/strict";

test("validations", async () => {
const {orderRequestSchema:o,registerSchema:r,loginSchema:l}=await import("../barrels/validations.mjs");
const ok={clientRequestId:"abcdef0123456789abcdef",items:[{productId:"p-001",colorName:"X",ram:8,storage:256,qty:1}],couponCode:null,customer:{name:"Ali Khan",email:"a@b.com",phone:"0300 1234567"},address:{line:"House 1, Street 2",city:"Lahore",province:"Punjab",postalCode:""},notes:"",paymentMethod:"cod"};
assert.ok(o.safeParse(ok).success);
assert.ok(!o.safeParse({...ok,items:[]}).success);
assert.ok(!o.safeParse({...ok,items:[{...ok.items[0],qty:11}]}).success);
assert.ok(!o.safeParse({...ok,clientRequestId:"short"}).success);
assert.ok(!o.safeParse({...ok,paymentMethod:"card"}).success);
assert.ok(!o.safeParse({...ok,address:{...ok.address,province:"Mars"}}).success);
assert.ok(r.safeParse({name:"Ali Khan",email:"a@b.com",password:"abcd1234",confirmPassword:"abcd1234",acceptTerms:true}).success);
assert.ok(!r.safeParse({name:"Ali Khan",email:"a@b.com",password:"abcd1234",confirmPassword:"abcd12345",acceptTerms:true}).success);
assert.ok(!r.safeParse({name:"Ali Khan",email:"a@b.com",password:"abcdefgh",confirmPassword:"abcdefgh",acceptTerms:true}).success);
console.log("SCHEMA TESTS PASSED");
});
