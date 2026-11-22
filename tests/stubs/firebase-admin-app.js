export const cert=()=>({}), getApps=()=>[], initializeApp=()=>({}), getApp=()=>({});
const T=globalThis.__T??={ids:{},sess:{},users:{},revoked:[],claims:{},updates:[],links:0};
export const getAuth=()=>({
  verifyIdToken:async(t)=>{const v=T.ids[t];if(!v)throw new Error("bad");return v;},
  createSessionCookie:async(t)=>{const v=T.ids[t];const c="sess_"+t;T.sess[c]={uid:v.uid,iat:Math.floor(Date.now()/1000)};return c;},
  verifySessionCookie:async(c,rev)=>{const v=T.sess[c];if(!v||T.revoked.includes(v.uid))throw new Error("revoked");return v;},
  revokeRefreshTokens:async(uid)=>{T.revoked.push(uid);},
  getUserByEmail:async(e)=>{if(!T.users[e])throw new Error("nf");return T.users[e];},
  createUser:async(o)=>{const u={uid:"u_"+o.email,email:o.email};T.users[o.email]=u;T.created=o;return u;},
  setCustomUserClaims:async(uid,c)=>{T.claims[uid]=c;},
  updateUser:async(uid,o)=>{T.updates.push({uid,...o});},
  generatePasswordResetLink:async(e)=>{T.links++;return "https://reset/"+e;},
});
