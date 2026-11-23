const mk=(status,body,loc)=>({status,body,json:async()=>body,location:loc,headers:new Map(),cookies:{get:()=>undefined,set(n,v,o){this.last={n,v,o};}}});
const wrap=(r)=>{const h=r.headers;h.set=h.set.bind(h);return r;};
export function NextResponse(body,o){return wrap(mk(o?.status??200,body));}
NextResponse.next=(o)=>{const r=wrap(mk(200));r.reqHeaders=o?.request?.headers;return r;};
NextResponse.json=(b,o)=>wrap(mk(o?.status??200,b));
NextResponse.redirect=(u)=>wrap(mk(307,null,String(u)));
NextResponse.rewrite=(u,o)=>{const r=wrap(mk(200));r.rewrite=u.pathname;r.reqHeaders=o?.request?.headers;return r;};
export const connection = async () => {};
