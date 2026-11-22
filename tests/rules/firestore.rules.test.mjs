// Firestore rules testi (Emulator par chalta hai, production par nahi):
//   npm i -D @firebase/rules-unit-testing firebase-tools
//   npx firebase emulators:exec --only firestore --project demo-zubair-mobile "node --test tests/rules/firestore.rules.test.mjs"
// NOTE: Yeh file maine sandbox mein (internet/emulator nahi) chala kar verify nahi ki; pehli baar apni machine par chalayein.
import test, { after, before, beforeEach } from "node:test";
import { readFileSync } from "node:fs";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, getDoc, getDocs, query, setDoc, updateDoc, where, collection, serverTimestamp } from "firebase/firestore";

const T = "zubair-mobile";
const tdoc = (db, path, tid = T) => doc(db, `tenants/${tid}/${path}`);
const tcol = (db, name, tid = T) => collection(db, `tenants/${tid}/${name}`);
let env;

before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-zubair-mobile",
    firestore: { rules: readFileSync(new URL("../../firestore.rules", import.meta.url), "utf8") },
  });
});
after(async () => env?.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(tdoc(db, "orders/o1"), { userId: "alice", tenantId: T, status: "pending" });
    await setDoc(tdoc(db, "orders/o2"), { userId: "bob", tenantId: T, status: "pending" });
    await setDoc(tdoc(db, "orders/oX"), { userId: "alice", tenantId: "other", status: "pending" });
    await setDoc(tdoc(db, "tickets/t1"), { userId: "alice", tenantId: T });
    await setDoc(tdoc(db, "notifications/n1"), { userId: "alice", tenantId: T, read: false, title: "x" });
    await setDoc(tdoc(db, "reviews/r1"), { userId: "bob", tenantId: T, status: "approved", rating: 5 });
    await setDoc(tdoc(db, "reviews/r2"), { userId: "bob", tenantId: T, status: "hidden", rating: 1 });
    await setDoc(tdoc(db, "products/p1"), { tenantId: T, status: "active" });
    await setDoc(tdoc(db, "products/p2"), { tenantId: T, status: "draft" });
    await setDoc(tdoc(db, "staff/boss"), { tenantId: T, role: "SUPER_ADMIN", active: true });
    await setDoc(tdoc(db, "auditLogs/a1"), { tenantId: T, action: "x" });
    await setDoc(tdoc(db, "inventory/p1"), { tenantId: T, stock: 3 });
  });
});

const as = (uid) => env.authenticatedContext(uid, { email: `${uid}@x.pk` }).firestore();
const anon = () => env.unauthenticatedContext().firestore();

test("customer reads only own orders", async () => {
  await assertSucceeds(getDoc(tdoc(as("alice"), "orders/o1")));
  await assertFails(getDoc(tdoc(as("alice"), "orders/o2")));
  await assertFails(getDoc(tdoc(anon(), "orders/o1")));
  await assertSucceeds(getDocs(query(tcol(as("alice"), "orders"), where("userId", "==", "alice"))));
  await assertFails(getDocs(tcol(as("alice"), "orders"))); // unfiltered list
});

test("tenant isolation on single-doc reads", async () => {
  await assertFails(getDoc(tdoc(as("alice"), "orders/oX")));
});

test("path isolation: another tenant's data and platform collections are closed", async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), "tenants/shop-b/orders/b1"), { userId: "alice", tenantId: "shop-b" });
    await setDoc(doc(ctx.firestore(), "tenants/shop-b"), { name: "B", status: "active" });
    await setDoc(doc(ctx.firestore(), "tenantDomains/x.pk"), { tenantId: "shop-b" });
    await setDoc(doc(ctx.firestore(), "platformAdmins/root"), { active: true });
  });
  // alice ka apna doc (tenantId == path tenant) dusri shop mein bhi tabhi padh sakti hai jab uska userId ho: yeh uska hi data hai.
  await assertSucceeds(getDoc(tdoc(as("alice"), "orders/b1", "shop-b")));
  await assertFails(getDoc(tdoc(as("bob"), "orders/b1", "shop-b")));
  await assertFails(getDoc(doc(as("alice"), "tenants/shop-b")));
  await assertFails(getDoc(doc(as("alice"), "tenantDomains/x.pk")));
  await assertFails(getDoc(doc(as("alice"), "platformAdmins/root")));
  await assertFails(getDoc(doc(anon(), "platformAdmins/root")));
});

test("customers can never write orders, tickets, warranties, repairs, tradeIns", async () => {
  for (const path of ["orders/o1", "orders/new", "tickets/t1", "tickets/new", "warranties/w", "repairs/r", "tradeIns/t"]) {
    await assertFails(setDoc(tdoc(as("alice"), path), { userId: "alice", tenantId: T }));
  }
  await assertFails(updateDoc(tdoc(as("alice"), "orders/o1"), { status: "delivered" }));
});

test("notifications: owner may only flip `read`", async () => {
  await assertSucceeds(updateDoc(tdoc(as("alice"), "notifications/n1"), { read: true }));
  await assertFails(updateDoc(tdoc(as("alice"), "notifications/n1"), { title: "hacked" }));
  await assertFails(updateDoc(tdoc(as("bob"), "notifications/n1"), { read: true }));
  await assertFails(setDoc(tdoc(as("alice"), "notifications/n9"), { userId: "alice", tenantId: T, read: false }));
});

test("reviews: approved are public, hidden only to owner, no client writes", async () => {
  await assertSucceeds(getDoc(tdoc(anon(), "reviews/r1")));
  await assertFails(getDoc(tdoc(anon(), "reviews/r2")));
  await assertSucceeds(getDoc(tdoc(as("bob"), "reviews/r2")));
  await assertFails(setDoc(tdoc(as("bob"), "reviews/r3"), { userId: "bob", tenantId: T, status: "approved" }));
});

test("catalog: only active products are public; nobody writes", async () => {
  await assertSucceeds(getDoc(tdoc(anon(), "products/p1")));
  await assertFails(getDoc(tdoc(anon(), "products/p2")));
  await assertFails(setDoc(tdoc(as("alice"), "products/p1"), { status: "active" }));
});

test("staff, auditLogs and admin collections are closed to every client (even staff)", async () => {
  for (const uid of ["alice", "boss"]) {
    for (const path of ["staff/boss", "auditLogs/a1", "inventory/p1", "coupons/c", "suppliers/s", "purchases/p", "devices/d", "stockMovements/m", "orderCosts/o1", "randomCollection/x"]) {
      await assertFails(getDoc(tdoc(as(uid), path)));
      await assertFails(setDoc(tdoc(as(uid), path), { tenantId: T }));
    }
  }
  await assertFails(setDoc(tdoc(as("alice"), "staff/alice"), { tenantId: T, role: "SUPER_ADMIN", active: true })); // self-promotion
});

test("users: own profile only; tenantId pinned; no delete", async () => {
  const base = { email: "alice@x.pk", tenantId: T, createdAt: serverTimestamp(), updatedAt: serverTimestamp() };
  await assertSucceeds(setDoc(tdoc(as("alice"), "users/alice"), base));
  await assertFails(setDoc(tdoc(as("alice"), "users/bob"), { ...base, email: "bob@x.pk" }));
  await assertFails(setDoc(tdoc(as("alice"), "users/alice"), { ...base, tenantId: "other" }));
  await assertFails(setDoc(tdoc(as("alice"), "users/alice"), { ...base, role: "SUPER_ADMIN" })); // extra key
  await assertFails(getDoc(tdoc(as("bob"), "users/alice")));
});

test("carts and wishlists: owner only, tenant pinned", async () => {
  await assertSucceeds(setDoc(tdoc(as("alice"), "carts/alice"), { items: [], tenantId: T, updatedAt: serverTimestamp() }));
  await assertFails(setDoc(tdoc(as("alice"), "carts/bob"), { items: [], tenantId: T, updatedAt: serverTimestamp() }));
  await assertFails(setDoc(tdoc(as("alice"), "carts/alice"), { items: [], tenantId: "other", updatedAt: serverTimestamp() }));
  await assertSucceeds(setDoc(tdoc(as("alice"), "wishlists/alice"), { ids: ["p1"], tenantId: T, updatedAt: serverTimestamp() }));
});
