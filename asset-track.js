'use strict';
// v0.88 (t283) asset tracker. Loaded first: every <img>/new Image() given an asset URL, and every fetch() of assets/, is counted
// as pending until it has loaded AND decoded (or failed). scene-veil.js keeps a new scene behind a veil until nothing is
// pending, so the first frame the player sees is already the final art - no fallback or low-tier image followed by a swap.
window.ASSETS={pending:new Set(),tag:'',n:0,done:0,failed:0,last:0,log:[],lastDone:0,
  isAsset(u){u=String(u||'');return !!u&&!/^(data|blob):/.test(u)&&/\.(webp|png|jpe?g|gif|avif|json)(\?|$)/i.test(u);}};
(()=>{const A=ASSETS,now=()=>performance.now(),D=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');
  if(D&&D.set){Object.defineProperty(HTMLImageElement.prototype,'src',{configurable:true,enumerable:D.enumerable,get(){return D.get.call(this);},set(v){
    if(A.isAsset(v)&&!this.__at){const im=this,tok={u:String(v),t:now(),tag:A.tag};this.__at=tok;A.pending.add(tok);A.n++;A.last=now();
      const fin=ok=>{if(!A.pending.has(tok))return;A.pending.delete(tok);im.__at=null;A.done++;if(!ok)A.failed++;A.lastDone=now();A.log.push([tok.u.replace(/\?.*$/,''),Math.round(tok.t),Math.round(now()),ok?1:0]);if(A.log.length>400)A.log.shift();};
      im.addEventListener('load',()=>{(im.decode?im.decode():Promise.resolve()).then(()=>fin(true),()=>fin(true));},{once:true});
      im.addEventListener('error',()=>fin(false),{once:true});}
    D.set.call(this,v);}});}
  const F=window.fetch;if(F)window.fetch=function(u,o){const url=typeof u==='string'?u:(u&&u.url)||'';const p=F.apply(this,arguments);if(!A.isAsset(url))return p;
    const tok={u:url,t:now(),tag:A.tag};A.pending.add(tok);A.n++;A.last=now();const fin=ok=>{if(!A.pending.has(tok))return;A.pending.delete(tok);A.done++;if(!ok)A.failed++;A.lastDone=now();A.log.push([url.replace(/\?.*$/,''),Math.round(tok.t),Math.round(now()),ok?1:0]);};
    p.then(r=>{r.clone().arrayBuffer().then(()=>fin(r.ok),()=>fin(false));},()=>fin(false));return p;};})();
