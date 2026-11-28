'use strict';
// v0.71 (t269) One gate. The village wall is sealed all the way round except the south gate, and every cart, convoy, plunder
// cart, wounded cart, column and settler that comes from or goes outside the village paths through that gate: a gate waypoint
// on the way in and out, the wall marked solid in the village nav grid, and a wall-crossing check that re-routes any segment
// that would cut through a wall.
const VG={HALF:30};
function vgScene(){try{return MODE==='cvil'&&CVIL.id?townScene():null;}catch(e){return null;}}
function vgGate(scene=vgScene()){if(!scene)return null;const G=scene.gate;return {x:G.x,y:G.y,out:{x:G.x,y:G.y+70},far:{x:G.x,y:G.y+260},inn:{x:G.x,y:G.y-70}};}
// the only opening in the wall
townGateOpening=function(scene,x,y){const b=scene.streets;return Math.abs(y-b.bottom)<18&&Math.abs(x-scene.gate.x)<VG.HALF;};
function vgInside(scene,p){return townInside([p.x??p[0],p.y??p[1]],scene.streets.polygon);}
function vgSegHit(a,b,c,d){const o=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);const d1=o(c,d,a),d2=o(c,d,b),d3=o(a,b,c),d4=o(a,b,d);return (d1>0)!==(d2>0)&&(d3>0)!==(d4>0)&&d1!==0&&d2!==0;}
// does segment a-b cut through a wall (anywhere but the gate opening)? returns the crossing count
function vgCrossings(scene,P){const poly=scene.streets.polygon,G=scene.gate,b=scene.streets;let n=0;
 for(let i=1;i<P.length;i++){const a=P[i-1],c=P[i];for(let j=0;j<poly.length;j++){const e0=poly[j],e1=poly[(j+1)%poly.length];if(!vgSegHit(a,c,e0,e1))continue;
   // crossing point
   const den=(a[0]-c[0])*(e0[1]-e1[1])-(a[1]-c[1])*(e0[0]-e1[0]);if(!den)continue;const t=((a[0]-e0[0])*(e0[1]-e1[1])-(a[1]-e0[1])*(e0[0]-e1[0]))/den,x=a[0]+t*(c[0]-a[0]),y=a[1]+t*(c[1]-a[1]);
   if(Math.abs(y-b.bottom)<2&&Math.abs(x-G.x)<VG.HALF)continue;n++;}}return n;}
function vgJoin(...parts){const out=[];for(const p of parts){if(!p)continue;for(const q of p){const l=out.at(-1);if(!l||Math.hypot(l[0]-q[0],l[1]-q[1])>.5)out.push([q[0],q[1]]);}}return out;}
// a path that is guaranteed to use the gate when it crosses the wall line
function vgPath(from,to){const scene=vgScene();if(!scene)return [[from.x,from.y],[to.x,to.y]];const G=vgGate(scene),A=vgInside(scene,from),Bi=vgInside(scene,to);
 const route=(a,b)=>{let p=null;try{p=VG.route?VG.route(a,b):null;}catch(e){}if(!p||p.length<2)p=[[a.x,a.y],[b.x,b.y]];return p;};
 const outer=(a,b)=>{const p=route(a,b);return vgCrossings(scene,p)?vgRing(scene,a,b):p;};
 let P;if(A===Bi){P=route(from,to);if(vgCrossings(scene,P)){P=A?vgJoin(route(from,G.inn),[[G.inn.x,G.inn.y]],route(G.inn,to)):vgRing(scene,from,to);}}
 else if(A){P=vgJoin(route(from,G.inn),[[G.inn.x,G.inn.y],[G.out.x,G.out.y]],outer(G.out,to));}
 else P=vgJoin(outer(from,G.out),[[G.out.x,G.out.y],[G.inn.x,G.inn.y]],route(G.inn,to));
 if(P.length<2)P=[[from.x,from.y],[to.x,to.y]];return P;}
// outside the wall: go round it by the corners
function vgRing(scene,a,b){const P=scene.streets.polygon,m=80,xs=P.map(p=>p[0]),ys=P.map(p=>p[1]),l=Math.min(...xs)-m,r=Math.max(...xs)+m,t=Math.min(...ys)-m,bt=Math.max(...ys)+m,C=[[l,t],[r,t],[r,bt],[l,bt]];
 const direct=[[a.x,a.y],[b.x,b.y]];if(!vgCrossings(scene,direct))return direct;const near=p=>{let k=0,d=1e18;C.forEach((c,i)=>{const e=Math.hypot(c[0]-p.x,c[1]-p.y);if(e<d){d=e;k=i;}});return k;};
 const i=near(a),j=near(b),fw=[],bw=[];for(let k=i;;k=(k+1)%4){fw.push(C[k]);if(k===j)break;}for(let k=i;;k=(k+3)%4){bw.push(C[k]);if(k===j)break;}const len=Q=>Q.reduce((n,q,k)=>k?n+Math.hypot(q[0]-Q[k-1][0],q[1]-Q[k-1][1]):0,0);
 const A=[[a.x,a.y],...fw,[b.x,b.y]],B=[[a.x,a.y],...bw,[b.x,b.y]],ok=Q=>!vgCrossings(scene,Q);return ok(A)&&(!ok(B)||len(A)<=len(B))?A:ok(B)?B:A;}
// keep the nav router, but make every route honour the gate
{VG.route=villageRoute;villageRoute=function(from,to){const scene=vgScene();if(!scene)return VG.route.apply(this,arguments);return vgPath(from,to);};}
// walkers (homecoming columns, wounded carts, raiders, draftees): any segment that crosses a wall is re-routed through the gate
{const old=vwWalker;vwWalker=function(o){try{const scene=vgScene();if(scene){const P0=o.P&&o.P.length>1?o.P:[[o.x0,o.y0],[o.x1,o.y1]];if(vgCrossings(scene,P0)){let P=[];for(let i=1;i<P0.length;i++){const seg=vgPath({x:P0[i-1][0],y:P0[i-1][1]},{x:P0[i][0],y:P0[i][1]});P=vgJoin(P,seg);}o={...o,P};}}}catch(e){console.error(e);}return old.call(this,o);};}
// follow a route at speed; heading from travel
function vgFollow(c,vmax,dt){if(!c.P||c.k>=c.P.length)return 0;let left=Math.min(vmax,(c.v=Math.min(vmax,(c.v||0)+MOTION.cartAcc*dt)))*dt,moved=0;
 while(left>0&&c.k<c.P.length){const t=c.P[c.k],dx=t[0]-c.x,dy=t[1]-c.y,d=Math.hypot(dx,dy);if(d<=left){c.x=t[0];c.y=t[1];left-=d;moved+=d;c.k++;continue;}c.x+=dx/d*left;c.y+=dy/d*left;moved+=left;c.f=Math.atan2(dy,dx);left=0;}
 return moved;}
// sampled cart/walker paths, for the test and the overlay
function vgSample(){const scene=vgScene();if(!scene)return [];const out=[];const G=vgGate(scene),inside=scene.records.filter(r=>r.built&&r.door).slice(0,12);
 for(const r of inside){out.push({k:'in:'+r.k,P:vgPath(G.far,r.door)});out.push({k:'out:'+r.k,P:vgPath(r.door,G.far)});}
 const h=scene.byKey.hospital;if(h)out.push({k:'wounded',P:villageRoute({x:G.x,y:G.y+50},h.door)});
 for(const c of (LOGV[CVIL.id]?.carts||[]))if(c.P)out.push({k:'loot',P:c.P});for(const w of (typeof VWX!=='undefined'?VWX.walk:[]))if(w.P)out.push({k:'walker:'+(w.kind||w.spr),P:w.P});return out;}
function vgOverlay(g){const S=vgSample(),scene=vgScene();if(!scene)return;g.save();g.lineWidth=4;for(const s of S){g.strokeStyle=vgCrossings(scene,s.P)?'#ff2020':s.k.startsWith('in')?'#2a7fff':s.k.startsWith('out')?'#ffb020':'#18c060';g.beginPath();s.P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();}
 const G=scene.gate;g.fillStyle='#ffe040';g.beginPath();g.arc(G.x,G.y,14,0,TAU);g.fill();g.restore();}
window.__vg={VG,gate:vgGate,path:vgPath,crossings:vgCrossings,sample:vgSample,overlay:vgOverlay,follow:vgFollow,inside:vgInside};
// a fresh visit: carts already at the stores are shown parked (they came in through the gate earlier); later ones drive in
{const old=showCVil;showCVil=function(id){try{if(typeof LOGV!=='undefined'&&LOGV[id])LOGV[id]._gateInit=0;}catch(e){}return old.apply(this,arguments);};}
