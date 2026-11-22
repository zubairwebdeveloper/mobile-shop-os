const mk=(status,body,loc)=>({status,body,json:async()=>body,location:loc,headers:new Map(),cookies:{get:()=>undefined}});
const wrap=(r)=>{const h=r.headers;h.set=h.set.bind(h);return r;};
export function NextResponse(body,o){return wrap(mk(o?.status??200,body));}
NextResponse.next=()=>wrap(mk(200));
NextResponse.json=(b,o)=>wrap(mk(o?.status??200,b));
NextResponse.redirect=(u)=>wrap(mk(307,null,String(u)));
NextResponse.rewrite=(u)=>{const r=wrap(mk(200));r.rewrite=u.pathname;return r;};
export const connection = async () => {};
