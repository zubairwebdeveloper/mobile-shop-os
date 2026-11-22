import test from "node:test";
import assert from "node:assert/strict";

test("shop-management", async () => {
const m=await import("../barrels/shop-management.mjs");
// IMEI (356938035643809 is a standard valid Luhn example)
assert.ok(m.isValidImei("356938035643809")); assert.ok(!m.isValidImei("356938035643808")); assert.ok(!m.isValidImei("12345")); assert.ok(!m.isValidImei("35693803564380a")); assert.ok(!m.isValidImei(null));
assert.deepEqual(m.parseImeiLines("356938035643809\n\n 490154203237518 , 356938035643809;"),["356938035643809","490154203237518","356938035643809"]);
assert.ok(m.isValidImei("490154203237518"));
// warranty
const jan31=new Date("2026-01-31T10:00:00Z"); assert.equal(m.addMonths(jan31,1).toISOString().slice(0,10),"2026-02-28");
assert.equal(m.addMonths(new Date("2026-03-15T00:00:00Z"),12).toISOString().slice(0,10),"2027-03-15");
assert.equal(m.warrantyStatus("2026-12-01","2026-11-13"),"active"); assert.equal(m.warrantyStatus("2026-11-01","2026-11-13"),"expired"); assert.equal(m.warrantyStatus("2027-01-01","2026-11-13",true),"void");
// repair flow
assert.ok(m.canRepairTransition("received","diagnosing")&&m.canRepairTransition("repaired","delivered")&&m.canRepairTransition("waiting_parts","repaired"));
assert.ok(!m.canRepairTransition("received","delivered")&&!m.canRepairTransition("delivered","cancelled")&&!m.canRepairTransition("cancelled","received"));
// avg cost
assert.equal(m.weightedAvgCost(0,0,10,100000),100000); assert.equal(m.weightedAvgCost(10,100000,10,120000),110000); assert.equal(m.weightedAvgCost(-3,500,2,100),100);
// financials
const orders=[
 {id:"o1",statusKey:"delivered",createdAt:"2026-11-01T10:00:00Z",totals:{total:120000},items:[{productId:"p1",qty:1}]},
 {id:"o2",statusKey:"delivered",createdAt:"2026-11-01T12:00:00Z",totals:{total:240000},items:[{productId:"p1",qty:2}]}, // no cost snapshot -> avgCost fallback
 {id:"o3",statusKey:"shipped",createdAt:"2026-11-02T10:00:00Z",totals:{total:50000},items:[]},
 {id:"o4",statusKey:"pending",createdAt:"2026-11-02T10:00:00Z",totals:{total:10000},items:[]},
 {id:"o5",statusKey:"cancelled",createdAt:"2026-11-03T10:00:00Z",totals:{total:99999},items:[]}];
const f=m.computeFinancials({orders,costs:new Map([["o1",100000]]),avgCost:new Map([["p1",95000]]),stock:new Map([["p1",4]]),purchases:[{total:500000},{total:100000}],repairs:[{statusKey:"delivered",charge:3000},{statusKey:"received",charge:0}]});
assert.equal(f.salesRevenue,360000); assert.equal(f.repairRevenue,3000); assert.equal(f.revenue,363000);
assert.equal(f.cogs,100000+190000); assert.equal(f.grossProfit,363000-290000); assert.equal(f.marginPct,20.1);
assert.equal(f.purchaseSpend,600000); assert.equal(f.inventoryValue,380000); assert.equal(f.outstandingCod,50000); assert.equal(f.openOrders,2); assert.equal(f.deliveredOrders,2);
assert.deepEqual(f.daily,[["2026-11-01",360000]]);
assert.equal(m.computeFinancials({orders:[]}).marginPct,0);
// movement
const mv=m.movementDoc({tenantId:"t",productId:"p",type:"sale",delta:-1,balanceAfter:3,createdAt:"x"}); assert.equal(mv.delta,-1); assert.equal(mv.ref,"");
// schemas
const I1="356938035643809",I2="490154203237518";
const ok={supplierId:"s1",items:[{productId:"p1",qty:2,unitCost:100000,imeis:[I1,I2]}]};
assert.ok(m.purchaseSchema.safeParse(ok).success);
assert.ok(!m.purchaseSchema.safeParse({...ok,items:[{...ok.items[0],qty:1}]}).success); // more IMEIs than qty
assert.ok(!m.purchaseSchema.safeParse({...ok,items:[{...ok.items[0],imeis:[I1,I1]}]}).success); // dup
assert.ok(!m.purchaseSchema.safeParse({...ok,items:[{...ok.items[0],imeis:["123"]}]}).success);
assert.ok(!m.purchaseSchema.safeParse({...ok,items:[{...ok.items[0],unitCost:0}]}).success);
assert.ok(!m.purchaseSchema.safeParse({...ok,items:[]}).success);
assert.ok(m.purchaseSchema.safeParse({supplierId:"s",items:[{productId:"p",qty:5,unitCost:10}]}).success); // imeis default []
assert.ok(m.deviceSchema.safeParse({productId:"p",imei:I1,costPrice:5}).success); assert.ok(!m.deviceSchema.safeParse({productId:"p",imei:"1",costPrice:5}).success);
assert.ok(m.assignDeviceSchema.safeParse({orderId:"o",imei:I2}).success);
const rep={customerName:"Ali Khan",phone:"0300 1234567",deviceModel:"Galaxy A15",imei:"",issue:"Screen cracked",estimate:5000};
assert.ok(m.repairCreateSchema.safeParse(rep).success); assert.ok(!m.repairCreateSchema.safeParse({...rep,imei:"123"}).success); assert.ok(!m.repairCreateSchema.safeParse({...rep,phone:"123"}).success);
assert.ok(m.repairStatusSchema.safeParse({repairId:"r",status:"delivered",charge:100}).success); assert.ok(!m.repairStatusSchema.safeParse({repairId:"r",status:"nope"}).success);
assert.ok(m.stockAdjustSchema.safeParse({productId:"p",newStock:3,reason:"count"}).success); assert.ok(!m.stockAdjustSchema.safeParse({productId:"p",newStock:-1,reason:"count"}).success); assert.ok(!m.stockAdjustSchema.safeParse({productId:"p",newStock:3,reason:"x"}).success);
assert.ok(m.supplierSchema.safeParse({name:"Star Traders",phone:"",email:""}).success); assert.ok(!m.supplierSchema.safeParse({name:"S"}).success);
console.log("PHASE 06 LOGIC TESTS PASSED");
});
