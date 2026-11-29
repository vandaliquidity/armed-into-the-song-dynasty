'use strict';
// v0.74 (t271) adaptive battle resolution, deliberately conservative. Tactical
// battles redraw the whole field every frame; only when a battle stays below
// 23 fps for a full 3 s window (counted only after a 4 s settle, never while paused) does the battle canvas take
// ONE step from 2 to 1.75 device px per CSS px. It never steps further, never
// steps back up inside one battle, and the campaign map keeps full density.
// Devices that hold 23 fps, and all 1x screens, are untouched.
const BPF={cap:0,B:null,ts:[],lv:0,steps:[1.75],hold:0,min:23,win:3000};
function bpfApply(){const want=Math.min(2,window.devicePixelRatio||1),d=BPF.cap&&MODE==='battle'?Math.min(want,BPF.cap):want;if(Math.abs(d-DPR)<.01)return;DPR=d;cv.width=Math.round(VW*DPR);cv.height=Math.round(VH*DPR);ctx.setTransform(DPR,0,0,DPR,0,0);ctx.imageSmoothingQuality=BPF.cap&&MODE==='battle'?'low':'high';}
addEventListener('resize',()=>bpfApply());
{const old=renderBattle;renderBattle=function(){if(BPF.B!==B){BPF.B=B;BPF.cap=0;BPF.lv=0;BPF.ts=[];BPF.hold=performance.now()+4000;bpfApply();}
  const now=performance.now(),ts=BPF.ts;if(now<BPF.hold||(B&&B.paused)||document.hidden)ts.length=0;else ts.push(now);while(ts.length&&now-ts[0]>BPF.win)ts.shift();
  if(!BPF.off&&now>BPF.hold&&ts.length>8&&now-ts[0]>BPF.win-200&&!document.hidden&&!(B&&B.paused)){const fps=(ts.length-1)*1000/(now-ts[0]);
    if(fps<BPF.min&&BPF.lv<BPF.steps.length&&Math.min(2,window.devicePixelRatio||1)>BPF.steps[BPF.lv]+.01){BPF.cap=BPF.steps[BPF.lv++];bpfApply();BPF.ts=[];BPF.hold=now+1200;}}
  if(BPF.cap)ctx.imageSmoothingQuality='low';try{return old.apply(this,arguments);}finally{if(BPF.cap)ctx.imageSmoothingQuality='high';}};}
setInterval(()=>{if(MODE!=='battle'&&BPF.cap){BPF.cap=0;BPF.B=null;bpfApply();}},500);
window.__bpf=BPF;
// ---- battle ground as a composited layer: the baked terrain sits in a DOM
// canvas under the battle canvas and is moved/zoomed with a CSS transform, so
// the browser compositor (GPU) scales it instead of redrawing ~2M pixels per
// frame on the main thread. The battle canvas is cleared to transparent.
const BGL={on:true,el:null,src:null,act:false};
// The ground is pre-scaled once per zoom level into a device-pixel canvas and
// copied into the battle canvas each frame at a whole-pixel offset with the
// 'copy' operator (no blending, no resampling). Capped at ~16 Mpx; beyond
// that (very close zoom) the original tiled drawing is used.
function bglSync(sx,sy){const want=BGL.on&&MODE==='battle'&&B&&TERR;BGL.act=false;if(!want)return false;
  const z=CAM.z,k=z*DPR,Ww=B.W*TS,Hw=B.H*TS;if(Ww*Hw*k*k>16e6)return false;
  if(!BGL.el)BGL.el=mkCanvas(8,8);const e=BGL.el;
  if(BGL.src!==TERR||Math.abs(BGL.k-k)>1e-4){e.width=Math.round(Ww*k);e.height=Math.round(Hw*k);const g=e.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(TERR,0,0,TERR.width,TERR.height,0,0,e.width,e.height);BGL.src=TERR;BGL.k=k;}
  const ox=Math.round((CAM.x-sx)*k),oy=Math.round((CAM.y-sy)*k),W=cv.width,H=cv.height;
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#2a2016';
  if(ox<0||oy<0||ox+W>e.width||oy+H>e.height)ctx.fillRect(0,0,W,H);
  const x0=Math.max(0,ox),y0=Math.max(0,oy),x1=Math.min(e.width,ox+W),y1=Math.min(e.height,oy+H);
  if(x1>x0&&y1>y0){ctx.globalCompositeOperation='copy';ctx.imageSmoothingQuality='low';ctx.drawImage(e,x0,y0,x1-x0,y1-y0,x0-ox,y0-oy,x1-x0,y1-y0);}
  ctx.restore();BGL.act=true;return true;}
// ---- screen overlays as layers: the vignette/haze/tint and the HUD are drawn
// into their own canvases stacked above the battle canvas. The vignette layer
// is redrawn only when its look changes; the HUD layer every frame on fast
// devices and at ~8 Hz when frames are expensive (bars and text still update).
const BOV={on:true,dropVig:true,vig:null,hud:null,vk:'',hudT:0,ft:16};
const BOV_KEYS=(()=>{const P=CanvasRenderingContext2D.prototype,out=[];for(const k of Object.getOwnPropertyNames(P)){if(k==='constructor'||k==='canvas')continue;const d=Object.getOwnPropertyDescriptor(P,k);out.push([k,typeof d.value==='function']);}return out;})();
function bovInto(tctx,fn){const saved=[];for(const [k,f] of BOV_KEYS){const own=Object.getOwnPropertyDescriptor(ctx,k);if(own)saved.push([k,own]);if(f)Object.defineProperty(ctx,k,{configurable:true,writable:true,value:tctx[k].bind(tctx)});else Object.defineProperty(ctx,k,{configurable:true,get:()=>tctx[k],set:v=>{tctx[k]=v;}});}
  try{fn();}finally{for(const [k] of BOV_KEYS)delete ctx[k];for(const [k,d] of saved)Object.defineProperty(ctx,k,d);}}
// on a device that already had to drop effects (GFX.drop 2) the full-screen
// vignette/tint pass is skipped too; otherwise it is drawn as before.
function bovVignette(){return !!(BOV.on&&BOV.dropVig&&GFX.drop>=2&&BGL.act);}
// the HUD is drawn into its own canvas layer stacked above the battle canvas:
// every frame on fast devices, ~5 Hz when frames are expensive.
function bovHud(){if(!BOV.on||!BGL.act){if(BOV.hud)BOV.hud.style.display='none';drawHUD();return;}
  if(!BOV.hud){const c=document.createElement('canvas');c.id='battleHud';c.style.cssText='position:absolute;left:0;top:0;pointer-events:none;display:none';cv.after(c);BOV.hud=c;}
  const e=BOV.hud,w=Math.round(VW*DPR),h=Math.round(VH*DPR),rs=e.width!==w||e.height!==h;if(rs){e.width=w;e.height=h;e.style.width=VW+'px';e.style.height=VH+'px';}const now=performance.now();
  if(rs||BOV.ft<30||now-BOV.hudT>200){BOV.hudT=now;const g=e.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);g.setTransform(DPR,0,0,DPR,0,0);bovInto(g,()=>drawHUD());}
  e.style.display='block';}
setInterval(()=>{if(BOV.hud&&(MODE!=='battle'||!BGL.act))BOV.hud.style.display='none';},250);
{let last=0;const old=renderBattle;renderBattle=function(){const now=performance.now();if(last)BOV.ft=BOV.ft*.9+Math.min(200,now-last)*.1;last=now;return old.apply(this,arguments);};}
{const src=renderBattle0.toString();const R=[["ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle='#2a2016';ctx.fillRect(0,0,VW,VH);","ctx.setTransform(DPR,0,0,DPR,0,0);if(!bglSync(sx,sy)){ctx.fillStyle='#2a2016';ctx.fillRect(0,0,VW,VH);}"],
  ["if(TERR)drawTerrTiles(x0,y0,x1,y1);","if(TERR&&!BGL.act)drawTerrTiles(x0,y0,x1,y1);"],["  drawVignette();","  if(!bovVignette())drawVignette();"],["if(!window.__noHud)drawHUD();","if(!window.__noHud)bovHud();"]];
  if(R.every(([a])=>src.includes(a))){let t=src;for(const [a,b] of R)t=t.replace(a,b);renderBattle0=(0,eval)('('+t+')');BGL.patched=1;}}
// ---- unit rings as cached sprites (one drawImage each instead of a path fill + stroke)
const RING_IMG=new Map();
function ringImg(f,st,r,sc){const k=f+st+'|'+r+'|'+sc;let c=RING_IMG.get(k);if(c)return c;const rx=r*1.15,ry=r*.56,pad=2,w=Math.ceil((rx+pad)*2*sc),h=Math.ceil((ry+pad)*2*sc);c=mkCanvas(w,h);const g=c.getContext('2d');g.scale(sc,sc);g.beginPath();g.ellipse(rx+pad,ry+pad,rx,ry,0,0,TAU);g.fillStyle=f;g.fill();g.strokeStyle=st;g.lineWidth=1.6;g.stroke();c._ox=rx+pad;c._oy=ry+pad;c._w=w/sc;c._h=h/sc;c._sc=sc;RING_IMG.set(k,c);if(RING_IMG.size>200)RING_IMG.clear();return c;}
{const old=drawRings;drawRings=function(L2){if(!BOV.on)return old(L2);const sc=Math.min(4,Math.max(.5,Math.round(CAM.z*DPR*20)/20));for(const e of L2){if(e[1]!==2)continue;const u=e[2];if(u.dead)continue;if(spfMerges(u))continue;const sq=u.kind==='squad',f=sq?'rgba(120,220,255,.55)':UNIT_RING[u.team]||UNIT_RING[0],st=sq?'#8fe6ff':RING_EDGE[u.team]||RING_EDGE[0];const r=Math.round(u.r*2)/2,im=ringImg(f,st,r,sc);bpfBlit(im,u.x-im._ox,u.y+u.r*.35-im._oy,im._w,im._h);}
  // selected soldiers: same idea for the green selection ellipse (drawUnit skips it while selU is swapped out)
  if(B.selU&&B.selU.size){const S=B.selU;for(const e of L2){if(e[1]!==2)continue;const u=e[2];if(u.dead||!S.has(u)||spfMerges(u))continue;const r=Math.round(u.r*2)/2,im=selImg(r,sc);bpfBlit(im,u.x-im._ox,u.y+u.r*.35-im._oy,im._w,im._h);}}if(B.selU){BOV.selSave=B.selU;B.selU=BOV.noSel;}};}
BOV.noSel=new Set();
function selImg(r,sc){const k='sel|'+r+'|'+sc;let c=RING_IMG.get(k);if(c)return c;const rx=r*1.45+2,ry=r*.75+1,pad=2,w=Math.ceil((rx+pad)*2*sc),h=Math.ceil((ry+pad)*2*sc);c=mkCanvas(w,h);const g=c.getContext('2d');g.scale(sc,sc);g.beginPath();g.ellipse(rx+pad,ry+pad,rx,ry,0,0,TAU);g.strokeStyle='#6dff8e';g.lineWidth=2.2;g.stroke();c._ox=rx+pad;c._oy=ry+pad;c._w=w/sc;c._h=h/sc;RING_IMG.set(k,c);return c;}
// restore the real selection right after the soldier pass
{const old=drawParts;drawParts=function(){if(BOV.selSave){B.selU=BOV.selSave;BOV.selSave=null;}return old.apply(this,arguments);};}
// draw an image cached at device scale on whole device pixels with the cheap filter
function bpfBlit(im,x,y,w,h){const m=ctx.getTransform();if(m.b===0&&m.c===0&&Math.abs(w*m.a/im.width-1)<.06){const px=Math.round(x*m.a+m.e),py=Math.round(y*m.d+m.f);ctx.drawImage(im,(px-m.e)/m.a,(py-m.f)/m.d,im.width/m.a,im.height/m.d);}else ctx.drawImage(im,x,y,w,h);}

window.__bgl=BGL;window.__bov=BOV;
// ---- cheaper soldier sprites. Measured on a throttled phone, each sprite
// drawImage costs in proportion to the cell area, and ~3x more when it is
// resampled at a fractional position or scale. So inside battles: (1) scaled
// sprite sheets come in finer size steps (~7%) so a cached sheet is almost
// exactly the on-screen size; (2) a sprite cell is drawn trimmed to its opaque
// pixels; (3) when the cached size is within 6% of the screen size the cell is
// placed on whole device pixels at 1:1 (the fast copy path).
const SPF={on:true,rows:new WeakSet(),bb:new WeakMap(),probe:null};
const SPF_QB=(()=>{const o=[];for(let q=.18;q<1;q*=1.07)o.push(+q.toFixed(4));o.push(1);return o;})();
{const old=sprQB;sprQB=function(q){if(!SPF.on||MODE!=='battle')return old(q);for(const b of SPF_QB)if(q<=b*1.0001)return b;return 1;};}
{const old=sprScaled;sprScaled=function(d,q){const e=old(d,q);if(e&&SPF.on&&d._pc){const ks=Object.keys(d._pc);if(ks.length>4){d._pcU=d._pcU||{};const now=++SPF.tick;d._pcU[sprQB(q)]=now;for(const k of ks)if(+k!==sprQB(q)&&(d._pcU[k]||0)<now-600){delete d._pc[k];}}else{d._pcU=d._pcU||{};d._pcU[sprQB(q)]=++SPF.tick;}}return e;};SPF.tick=0;}
{const old=sprRow;sprRow=function(e,r){const o=old(e,r);if(o&&o.c&&!SPF.rows.has(o.c))SPF.rows.add(o.c);return o;};}
function spfBox(img,sx,sy,sw,sh){let m=SPF.bb.get(img);if(!m){m=new Map();SPF.bb.set(img,m);}const k=sx*65536+sy;let b=m.get(k);if(b)return b;
  const c=SPF.probe||(SPF.probe=mkCanvas(8,8)),w=Math.ceil(sw),h=Math.ceil(sh);if(c.width<w)c.width=w;if(c.height<h)c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.clearRect(0,0,w,h);g.drawImage(img,sx,sy,sw,sh,0,0,sw,sh);const a=g.getImageData(0,0,w,h).data;
  let x0=w,y0=h,x1=-1,y1=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(a[(y*w+x)*4+3]>2){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
  b=x1<0?{e:1}:{x:x0,y:y0,w:x1-x0+1,h:y1-y0+1};m.set(k,b);return b;}
{const P=CanvasRenderingContext2D.prototype,_di=P.drawImage;let mt=null,mtF=-1;
  ctx.drawImage=function(img,sx,sy,sw,sh,dx,dy,dw,dh){if(arguments.length!==9||!SPF.on||MODE!=='battle'||!SPF.rows.has(img))return _di.apply(ctx,arguments);
    if(SPF.main&&SPF.cur){img=spfRinged(img,SPF.cur,dx,dy,dw/sw,dh/sh,sw);}
    const b=spfBox(img,sx,sy,sw,sh);SPF.n=(SPF.n||0)+1;if(b.e)return;SPF.a0=(SPF.a0||0)+sw*sh;SPF.a1=(SPF.a1||0)+b.w*b.h;const fx=dw/sw,fy=dh/sh;let X=dx+b.x*fx,Y=dy+b.y*fy,W=b.w*fx,H=b.h*fy;
    if(mtF!==SPF.frame){mt=ctx.getTransform();mtF=SPF.frame;}const m=mt;
    if(m.b===0&&m.c===0){const devW=W*m.a;if(Math.abs(devW/b.w-1)<.06){const px=Math.round(X*m.a+m.e),py=Math.round(Y*m.d+m.f);X=(px-m.e)/m.a;Y=(py-m.f)/m.d;W=b.w/m.a;H=b.h/m.d;SPF.snap=(SPF.snap||0)+1;
      // exact 1:1 copy: the cheap filter gives identical pixels and is ~2x faster than 'high'
      const q=ctx.imageSmoothingQuality;if(q!=='low'){ctx.imageSmoothingQuality='low';_di.call(ctx,img,sx+b.x,sy+b.y,b.w,b.h,X,Y,W,H);ctx.imageSmoothingQuality=q;return;}}else SPF.miss=(SPF.miss||0)+1;}
    return _di.call(ctx,img,sx+b.x,sy+b.y,b.w,b.h,X,Y,W,H);};}
// the battle transform is set once per frame; invalidate the cached matrix
SPF.frame=0;{const old=renderBattle;renderBattle=function(){SPF.frame++;return old.apply(this,arguments);};}
{const P=CanvasRenderingContext2D.prototype;for(const k of ['setTransform','transform','translate','scale','rotate','resetTransform','restore']){const f=P[k];ctx[k]=function(){SPF.frame++;return f.apply(ctx,arguments);};}}
// soft blurred shadows and the cached rings do not need the expensive filter
for(const k of ['gfxUnder','drawRings']){const old=window[k];window[k]=function(){if(!SPF.on)return old.apply(this,arguments);const q=ctx.imageSmoothingQuality;ctx.imageSmoothingQuality='low';try{return old.apply(this,arguments);}finally{ctx.imageSmoothingQuality=q;}};}
// ---- one draw per soldier: the team ring (and the selection ellipse) is
// baked under the sprite cell, so a soldier is a single drawImage.
function spfMerges(u){return SPF.merge&&SPF.on&&(u.kind==='troop'||u.kind==='enemy')&&!u.inVeh&&!u.cart&&!!(SPR[u.spr]||SPR[SPR_ALIAS[u.spr]]);}
SPF.merge=true;SPF.ringed=new WeakMap();
{const old=drawUnit;drawUnit=function(u){SPF.cur=u;try{return old.apply(this,arguments);}finally{SPF.cur=null;SPF.main=0;}};}
{const old=sprUnit;sprUnit=function(name,x,y,r){const u=SPF.cur;SPF.main=u&&!u.dead&&x===u.x&&y===u.y&&spfMerges(u)?1:0;try{return old.apply(this,arguments);}finally{SPF.main=0;}};}
function spfRinged(img,u,dx,dy,fx,fy,cwid){const sel=BOV.selSave?BOV.selSave.has(u):B.selU.has(u);if(u._ri===img&&u._rs===sel&&u._rt===u.team)return u._rc;const c0=spfRinged0(img,u,dx,dy,fx,fy,cwid,sel);u._ri=img;u._rs=sel;u._rt=u.team;u._rc=c0;return c0;}
function spfRinged0(img,u,dx,dy,fx,fy,cwid,sel){const f=UNIT_RING[u.team]||UNIT_RING[0],st=RING_EDGE[u.team]||RING_EDGE[0];
  const cx=(u.x-dx)/fx,cy=(u.y+u.r*.35-dy)/fy,k=1/fx;const key=f+st+(sel?'s':'')+'|'+Math.round(cx)+'|'+Math.round(cy)+'|'+Math.round(u.r*k*4);
  let m=SPF.ringed.get(img);if(!m){m=new Map();SPF.ringed.set(img,m);}let c=m.get(key);if(c)return c;
  const W=img.width,H=img.height;c=mkCanvas(W,H);const g=c.getContext('2d');const cols=Math.max(1,Math.round(W/cwid));
  for(let i=0;i<cols;i++){const ox=i*cwid+cx;g.beginPath();g.ellipse(ox,cy,u.r*1.15*k,u.r*.56*k,0,0,TAU);g.fillStyle=f;g.fill();g.strokeStyle=st;g.lineWidth=1.6*k;g.stroke();
    if(sel){g.beginPath();g.ellipse(ox,cy,(u.r*1.45+2)*k,(u.r*.75+1)*k,0,0,TAU);g.strokeStyle='#6dff8e';g.lineWidth=2.2*k;g.stroke();}}
  g.drawImage(img,0,0);m.set(key,c);return c;}
window.__spf=SPF;

// ---- separation without a closure per soldier: same pushes, walked cell by
// cell over the spatial hash (each pair once).
separate=function(){const R=HC;for(const [k,a] of HASH){const cx=(k/4096)|0,cy=k-cx*4096;
  for(let n=0;n<5;n++){const b=n===0?a:HASH.get((cx+(n===1?1:n===2?1:n===3?0:-1))*4096+cy+(n===1?0:1));if(!b)continue;
    for(let i=0;i<a.length;i++){const u=a[i];if(u.dead||u.inVeh||u.kind==='veh'||u.cart)continue;for(let j=n===0?i+1:0;j<b.length;j++){const o=b[j];if(o===u||o.dead||o.inVeh)continue;
      const dx=o.x-u.x,dy=o.y-u.y,m=u.r+o.r-2;if(dx>m||dx<-m||dy>m||dy<-m)continue;const d=Math.hypot(dx,dy)||.01;if(d>=m)continue;
      // keep the original pairing convention: the lower id is the 'u' side
      let U=u,O=o,nx=dx/d,ny=dy/d;if(o.id<u.id){if(o.kind==='veh'||o.cart)continue;U=o;O=u;nx=-nx;ny=-ny;}else if(false){}
      const push=(m-d)/2,wu=U.kind==='veh'||U.cart||U.braced?0:1,wo=O.kind==='veh'||O.cart||O.braced?0:1,tot=wu+wo||1;
      if(wu&&!blockedPx(U.x-nx*push*2*wu/tot,U.y-ny*push*2*wu/tot,U.r,U.team)){U.x-=nx*push*2*wu/tot;U.y-=ny*push*2*wu/tot;}
      if(wo&&!blockedPx(O.x+nx*push*2*wo/tot,O.y+ny*push*2*wo/tot,O.r,O.team)){O.x+=nx*push*2*wo/tot;O.y+=ny*push*2*wo/tot;}}}}}};

// ---- projectiles batched: all shadows in one fill, all shafts of a kind in
// one stroke, all tips in one fill (was 3 draw calls per bolt).
const PJB={on:true,sh:[],ar:[],bo:[],tip:[]};
{const old=drawProj;drawProj=function(p){if(!PJB.on||!(p.kind==='arrow'||p.kind==='bolt'||p.kind==='tbolt'))return old(p);const x=p.x,y=p.y-p.h;PJB.sh.push(p.x,p.y);
  const k=Math.min(1,p.t/p.life),dh=Math.cos(Math.PI*k)*p.arc*Math.PI/p.life,vx=(p.tx-p.sx)/p.life,vy=(p.ty-p.sy)/p.life-dh,a=Math.atan2(vy,vx),L=p.kind==='arrow'?11:9;
  (p.kind==='arrow'?PJB.ar:PJB.bo).push(x-Math.cos(a)*L,y-Math.sin(a)*L,x,y);PJB.tip.push(x,y);};}
function pjbFlush(){const P=PJB;if(!P.sh.length)return;ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();for(let i=0;i<P.sh.length;i+=2){ctx.moveTo(P.sh[i]+3,P.sh[i+1]);ctx.ellipse(P.sh[i],P.sh[i+1],3,1.5,0,0,TAU);}ctx.fill();
  for(const [arr,c,w] of [[P.ar,'#3a2a1a',1.3],[P.bo,'#2a1a10',2]]){if(!arr.length)continue;ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();for(let i=0;i<arr.length;i+=4){ctx.moveTo(arr[i],arr[i+1]);ctx.lineTo(arr[i+2],arr[i+3]);}ctx.stroke();}
  ctx.fillStyle='#ddd';ctx.beginPath();for(let i=0;i<P.tip.length;i+=2)ctx.rect(P.tip[i]-1,P.tip[i+1]-1,2,2);ctx.fill();P.sh.length=P.ar.length=P.bo.length=P.tip.length=0;}
{const old=drawParts;drawParts=function(){pjbFlush();return old.apply(this,arguments);};}
// ---- health bars batched: fillRects grouped by colour into one fill each
{const old=drawBars;drawBars=function(){if(!SPF.on||B&&B.les)return old.apply(this,arguments);const P=CanvasRenderingContext2D.prototype,buckets=new Map(),own=Object.getOwnPropertyDescriptor(ctx,'fillRect');
  Object.defineProperty(ctx,'fillRect',{configurable:true,writable:true,value:function(x,y,w,h){const k=ctx.fillStyle+'|'+ctx.globalAlpha;let a=buckets.get(k);if(!a)buckets.set(k,a=[]);a.push(x,y,w,h);}});
  try{old.apply(this,arguments);}finally{delete ctx.fillRect;if(own)Object.defineProperty(ctx,'fillRect',own);}
  const ga=ctx.globalAlpha;for(const [k,a] of buckets){const i=k.lastIndexOf('|');ctx.fillStyle=k.slice(0,i);ctx.globalAlpha=+k.slice(i+1);ctx.beginPath();for(let j=0;j<a.length;j+=4)ctx.rect(a[j],a[j+1],a[j+2],a[j+3]);ctx.fill();}ctx.globalAlpha=ga;};}
