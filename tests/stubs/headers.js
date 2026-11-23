globalThis.__cj ??= new Map();
export const cookies=async()=>({get:(n)=>globalThis.__cj.has(n)?{value:globalThis.__cj.get(n)}:undefined,set(n,v,o){globalThis.__cj.set(n,v);globalThis.__lastOpts=o;},delete(n){globalThis.__cj.delete(n)}});
export const headers=async()=>new Headers({"x-forwarded-for":"1.2.3.4",...(globalThis.__host?{host:globalThis.__host}:{}),...(globalThis.__shop?{"x-zm-shop":globalThis.__shop}:{})});
