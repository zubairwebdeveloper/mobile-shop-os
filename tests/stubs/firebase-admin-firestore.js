// In-memory Firestore stub. Path-based: tenants/<id>/<name>/<doc> ...
// Test ki aasani ke liye default tenant ("zubair-mobile") ka data DB[name] mein, baaqi tenants ka DB["<id>:<name>"] mein,
// aur top-level (tenants, tenantDomains, platformAdmins) DB[name] mein rehta hai.
const D = (globalThis.__DB ??= {});
export const FieldValue = { serverTimestamp: () => "TS", increment: (n) => n, arrayUnion: (...x) => ({ __au: x }), arrayRemove: (...x) => ({ __ar: x }), delete: () => ({ __del: true }) };
export const Timestamp = { now: () => 1, fromDate: (d) => d };
let n = 0;
const DEFAULT = "zubair-mobile";
const keyOf = (segs) => {
  // segs = collection path segments, e.g. ["tenants","t1","staff"] ya ["tenants"]
  if (segs[0] === "tenants" && segs.length >= 3) return segs[1] === DEFAULT ? segs[2] : `${segs[1]}:${segs[2]}`;
  return segs.join("/");
};
const colOf = (segs) => (D[keyOf(segs)] ??= {});
const merge = (cur, v) => {
  const nx = { ...cur };
  for (const [k, x] of Object.entries(v)) {
    if (x && x.__del) delete nx[k];
    else if (x && x.__au) nx[k] = [...new Set([...(cur[k] ?? []), ...x.__au])];
    else if (x && x.__ar) nx[k] = (cur[k] ?? []).filter((y) => !x.__ar.includes(y));
    else nx[k] = x;
  }
  return nx;
};
function docRef(colSegs, id) {
  return {
    id,
    __col: colSegs,
    get: async () => {
      const v = colOf(colSegs)[id];
      return { exists: !!v, id, data: () => v };
    },
    set: async (v, o) => {
      colOf(colSegs)[id] = o?.merge ? merge(colOf(colSegs)[id] ?? {}, v) : merge({}, v);
    },
    update: async (v) => {
      const cur = colOf(colSegs)[id];
      if (!cur) throw new Error("nf");
      colOf(colSegs)[id] = merge(cur, v);
    },
    delete: async () => {
      delete colOf(colSegs)[id];
    },
    collection: (name) => colRef([...colSegs, id, name]),
  };
}
const query = (segs, filters = []) => ({
  __query: true,
  where: (f, op, v) => query(segs, [...filters, [f, v]]),
  orderBy: () => query(segs, filters),
  limit: () => query(segs, filters),
  get: async () => {
    const docs = Object.entries(colOf(segs)).filter(([, d]) => filters.every(([f, v]) => d[f] === v)).map(([id, d]) => ({ id, exists: true, data: () => d }));
    return { docs, size: docs.length, empty: docs.length === 0 };
  },
});
function colRef(segs) {
  return {
    doc: (id = "a" + ++n) => docRef(segs, id),
    add: async (v) => {
      const id = "a" + ++n;
      colOf(segs)[id] = merge({}, v);
      return { id };
    },
    ...query(segs),
  };
}
const tx = () => ({
  get: (r) => r.get(),
  set: (r, v, o) => r.set(v, o),
  update: (r, v) => r.update(v),
  delete: (r) => r.delete(),
});
export const getFirestore = () => ({
  collection: (name) => colRef([name]),
  runTransaction: async (fn) => fn(tx()),
  batch: () => {
    const ops = [];
    return { set: (r, v, o) => ops.push(() => r.set(v, o)), update: (r, v) => ops.push(() => r.update(v)), delete: (r) => ops.push(() => r.delete()), commit: async () => { for (const f of ops) await f(); } };
  },
});
