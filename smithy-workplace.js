'use strict';
// One baked geometry contract owns the smithy's objects, walking and contact points.
const SMITHY={v:'1.08',meta:null,im:null,ready:false,failed:false,promise:null};
function smithyLoad(){if(SMITHY.promise)return SMITHY.promise;SMITHY.promise=Promise.all([
 fetch('assets/song/smithy/smithy.json?v='+SMITHY.v).then(r=>{if(!r.ok)throw Error('Smithy contract');return r.json();}),
 new Promise((resolve,reject)=>{const im=new Image();im.decoding='async';im.onload=()=>resolve(im);im.onerror=reject;im.src='assets/song/smithy/smithy.webp?v='+SMITHY.v;})
]).then(([meta,im])=>{SMITHY.meta=meta;SMITHY.im=im;SMITHY.ready=true;if(TOWN.scene)TOWN.scene=null;SONG_ART.maps.clear();songInvalidate();}).catch(()=>{SMITHY.failed=true;});return SMITHY.promise;}
function smithyReady(){if(!SMITHY.ready){smithyLoad();if(typeof veilNeed==='function'&&!SMITHY.failed)veilNeed('smithy','workplace');}return SMITHY.ready;}
function smithyIs(r){return r?.dev==='smithy'&&songBuildingAllowed();}
function smithyPoint(r,key){const p=SMITHY.meta.points[key];return {x:r.x+p.x,y:r.y+p.y};}
function smithyItem(scene,r){const cycle=scene.production?.get('wk:smithy');return Object.keys(cycle?.plan.output||{})[0]||wkOrder(scene.id,'smithy');}
function smithyPalletSlot(r,k){const p=smithyPoint(r,'inputSurface'),keys=Object.keys(TOWN.scene?.production?.get('wk:smithy')?.plan.input||wkPlan(CVIL.id,'smithy')?.R||{ore:1,timber:1}),slot=Math.max(0,keys.indexOf(k));return {x:p.x-11+(slot%2)*11,y:p.y+3-Math.floor(slot/2)*5};}
// Individual equipment, keyed exactly like the items consumed by unit recruitment.
function smithyWeapon(g,k,x,y,scale=1,hot=false,headOnly=false,angle=0){g.save();g.translate(x,y);g.rotate(angle);g.scale(scale,scale);g.lineJoin='round';g.lineCap='round';
 const steel=hot?'#f3a147':'#bfc9c6',edge=hot?'#a84320':'#485450';g.strokeStyle=edge;g.lineWidth=.65;g.fillStyle=steel;
 if(k==='spear'){
  if(!headOnly){g.strokeStyle='#735133';g.lineWidth=1.5;g.beginPath();g.moveTo(0,0);g.lineTo(0,-28);g.stroke();g.strokeStyle=edge;}
  const base=headOnly?0:-27;g.beginPath();g.moveTo(0,base-9);g.lineTo(2.1,base-3);g.lineTo(.9,base);g.lineTo(-.9,base);g.lineTo(-2.1,base-3);g.closePath();g.fill();g.stroke();g.strokeStyle=hot?'#ffe4a2':'#edf1dd';g.lineWidth=.5;g.beginPath();g.moveTo(0,base-8);g.lineTo(0,base-1);g.stroke();
 }else if(k==='dao'){
  const base=headOnly?0:-5;g.beginPath();g.moveTo(-.8,base);g.lineTo(-.8,base-13);g.quadraticCurveTo(-.4,base-17,2.8,base-18);g.lineTo(1.7,base-14);g.lineTo(1.4,base);g.closePath();g.fill();g.stroke();
  if(!headOnly){g.strokeStyle='#825b36';g.lineWidth=2;g.beginPath();g.moveTo(0,0);g.lineTo(0,-5);g.stroke();g.strokeStyle='#514637';g.lineWidth=1;g.beginPath();g.moveTo(-3,-5);g.lineTo(3,-5);g.stroke();}
 }g.restore();}
function smithyCargo(g,k,x,y,carry=false){if(k==='spear'||k==='dao')smithyWeapon(g,k,x,y,carry?.72:.85,false,false,carry?.75:.07);else whDrawBlock(g,k,x,y,whDev(g));}
function smithyWorkpiece(g,k,x,y,hot=true){smithyWeapon(g,k,x-(k==='dao'?6.3:3.15),y,.70,hot,true,Math.PI/2);}
function smithyStrikePoint(r){const hit=SMITHY.meta.hands.man_forge0.contact;return {x:r.x+hit.x,y:r.y+SMITHY.meta.points.anvilSurface.y};}
function smithyFireOn(scene){const cycle=scene?.production?.get('wk:smithy');return !!cycle?.smithyLit&&['work','finished','output'].includes(cycle.state);}
function smithyFire(g,r,t,boost=false){const p=smithyPoint(r,'fire');smithyPiece(g,'embers',r);g.save();
 const glow=g.createRadialGradient(p.x,p.y,1,p.x,p.y,19);glow.addColorStop(0,'#ffad4b70');glow.addColorStop(1,'#ff681000');g.fillStyle=glow;g.fillRect(p.x-19,p.y-19,38,38);
 g.beginPath();g.rect(p.x-10.5,p.y-7.5,21,15);g.clip();
 for(let i=0;i<5;i++){const x=p.x-7+i*3.5,base=p.y+6,h=(boost?11:8)+Math.sin(t*10+i*1.7)*2,lean=Math.sin(t*8+i)*1.7;
  g.fillStyle=i%2?'#f79526':'#df4a12';g.beginPath();g.moveTo(x-2.8,base);g.bezierCurveTo(x-3,base-h*.45,x+lean-1,base-h*.75,x+lean,base-h);g.bezierCurveTo(x+lean+1,base-h*.6,x+3,base-h*.3,x+2.5,base);g.closePath();g.fill();
  g.fillStyle='#ffe594';g.beginPath();g.moveTo(x-1.2,base);g.quadraticCurveTo(x,base-h*.75,x+1.3,base);g.fill();
 }g.restore();}
function smithyPiece(g,name,r,alpha=1,offset=null){const p=SMITHY.meta.pieces[name];if(!p||alpha<=0)return;g.save();g.globalAlpha*=alpha;g.drawImage(SMITHY.im,...p.rect,r.x+p.offset[0]+(offset?.x||0),r.y+p.offset[1]+(offset?.y||0),...p.size);g.restore();}
function smithyStamp(g,layer,x,y,w,h,alpha=1){if(!smithyReady())return false;g.save();g.translate(x,y);g.scale(w/190,h/170);const r={x:0,y:0};
 const names=layer==='roof'?['roof']:layer==='base'?['floor','structure','furnace','anvil','input','output','tools','seat','bellows0','frontpost0','frontpost2']:[];
 for(const name of names)smithyPiece(g,name,r,alpha);g.restore();return true;}
function smithyDraw(add,g,r,s,t){
 const p=TOWN.scene?.staffAssignments?.get(r.k+':0'),a=p?._activity,active=!!p&&!p._busy&&p._work?.busy&&['stoke','bellows','heat','work'].includes(a?.stage),frame=active?Math.floor((a.smithy?.elapsed||0)*6)%6:0;
 for(const name of ['floor','structure','furnace','anvil','input','output','tools','seat','sign','frontpost0','frontpost1','frontpost2']){const piece=SMITHY.meta.pieces[name];if(piece)add(r.y+piece.depth,()=>{smithyPiece(g,name,r);if(name==='sign'&&SMITHY.meta.points.sign){const p=smithyPoint(r,'sign');g.save();g.textAlign='center';g.font='600 7px "Noto Serif SC",SimSun,serif';g.fillStyle='#e3d4af';g.fillText('鐵匠鋪',p.x,p.y+2,34);g.restore();}});}
 const bell=SMITHY.meta.pieces['bellows0'];add(r.y+bell.depth,()=>smithyPiece(g,'bellows'+(active&&a.stage==='bellows'?frame:0),r));
 const fire=smithyPoint(r,'fire'),scene=TOWN.scene,item=smithyItem(scene,r),furnaceDepth=r.y+SMITHY.meta.pieces.furnace.depth+.2;if(smithyFireOn(scene))add(furnaceDepth,()=>smithyFire(g,r,t,active&&a.stage==='bellows'));
 const buffers=scene?.workBuffers?.get(r.k);if(buffers&&Object.values(buffers.bench).some(n=>n>0)&&!a?.smithy?.workpieceHeld){const heating=(a?.smithy?.step||0)<3,point=heating?fire:smithyStrikePoint(r);if(!(active&&a.stage==='work'))add(heating?furnaceDepth+.1:r.y+SMITHY.meta.pieces.anvil.depth+.2,()=>smithyWorkpiece(g,item,point.x,point.y,smithyFireOn(scene)));}
 add(r.y+9,()=>{const alpha=SMITHY.meta&&p?Math.min(.16,songBuildingRoofAlpha()):songBuildingRoofAlpha();smithyPiece(g,'roof',r,alpha);});
 CVIL.hot.unshift({r:[r.x-80,r.y-155,r.x+80,r.y],t:Tz('鐵匠鋪','Smithy')});
}
function smithyBuffers(add,g,scene,r){const b=scene.workBuffers?.get(r.k);if(!b)return;
 const inputs=Object.entries(b.input).filter(([,n])=>n>0);if(inputs.length)add(r.y+SMITHY.meta.pieces.input.depth+.2,()=>inputs.forEach(([k])=>{const p=smithyPalletSlot(r,k);smithyCargo(g,k,p.x,p.y);}));
 const outputs=Object.entries(b.output).filter(([,n])=>n>0),surface=smithyPoint(r,'outputSurface');if(outputs.length)add(r.y+SMITHY.meta.pieces.output.depth+.2,()=>outputs.forEach(([k,n])=>{for(let i=0;i<Math.min(3,n);i++)smithyWeapon(g,k,surface.x-8+i*7,surface.y,.85);}));
 const person=scene.staffAssignments.get(r.k+':0');if(person?.resident.tool?.owner!==r.k){const point=smithyPoint(r,'tool');add(point.y-1,()=>townDrawTool(g,'hammer',point.x,point.y-12));}
}
function smithyFlow(scene,p,r,work,cycle){
 if(!cycle||cycle.state!=='work'||p._activity.cargo||Object.values(townWorkBuffers(scene,r).input).some(n=>n>0))return;
 const a=p._activity;if(!['work','walkToWork','stoke','bellows','heat','walkToStation'].includes(a.stage))return;
 const f=a.smithy||(a.smithy={step:0,elapsed:0}),steps=[['furnace','stoke',1.8],['bellows','bellows',2],['furnace','heat',1.5],['anvil','work',Infinity]],step=steps[f.step],point=smithyPoint(r,step[0]),at=Math.hypot(p.x-point.x,p.y-point.y)<1;
 work.x=point.x;work.y=point.y;work.busy=at;work.rest=false;work.dir=3;a.stage=at?step[1]:'walkToStation';a.smithyAction=step[1];
 f.workpieceHeld=f.step===3&&!at;
 if(at&&f.step===0)cycle.smithyLit=true;
 if(at){f.elapsed+=(scene.workDt||0);if(f.elapsed>=step[2]){f.step++;f.elapsed=0;}}
}
function smithyWorker(g,p,t){const a=p._activity;if(!p._work?.busy||!a?.smithy||!['stoke','bellows','heat','work'].includes(a.stage))return false;
 const action=a.stage==='work'?'forge':a.stage==='bellows'?'bellows':'heat',frame=Math.floor(a.smithy.elapsed*6)%6,role=p.spr==='vil_e'?'elder':p.spr==='vil_w'?'woman':'man',name=role+'_'+action+frame,piece=SMITHY.meta.pieces[name];if(!piece)return false;
 const offset={x:p.x-p._work.r.x-piece.foot.x,y:p.y-p._work.r.y-piece.foot.y};smithyPiece(g,name,p._work.r,1,offset);
 const hands=SMITHY.meta.hands[name],at=q=>({x:p._work.r.x+q.x+offset.x,y:p._work.r.y+q.y+offset.y});if(hands&&action!=='bellows'){const grip=at(hands.right),end=at(hands.contact);g.save();
 if(action==='forge'){
  const hit=smithyStrikePoint(p._work.r);smithyWorkpiece(g,smithyItem(TOWN.scene,p._work.r),hit.x,hit.y,true);
  const left=at(hands.left);g.strokeStyle='#59615d';g.lineWidth=1;g.beginPath();g.moveTo(left.x,left.y);g.lineTo(hit.x-3,hit.y);g.stroke();
 }
 g.strokeStyle=action==='forge'?'#775638':'#535b58';g.lineWidth=action==='forge'?1.6:1.1;g.lineCap='round';g.beginPath();g.moveTo(grip.x,grip.y);g.lineTo(end.x,end.y);g.stroke();
 if(action==='forge'){
  g.fillStyle='#6e7776';g.strokeStyle='#303936';g.lineWidth=.6;g.fillRect(end.x-2.6,end.y-1.5,5.2,2.5);g.strokeRect(end.x-2.6,end.y-1.5,5.2,2.5);
  if(frame===0){const hit=smithyStrikePoint(p._work.r);g.fillStyle='#ffd775';for(let i=0;i<5;i++)g.fillRect(hit.x+(i-2)*2.3,hit.y-2-Math.abs(i-2)*1.6,1,1);}
 }
 g.restore();}return true;
}
function smithyContains(r,p){const b=SMITHY.meta.floor,x=p.x-r.x,y=p.y-r.y;return x>=b[0]-2&&x<=b[2]+2&&y>=b[1]-2&&y<=b[3]+2||Math.abs(x)<18&&y>=b[3]-3&&y<=30;}
function smithyObstacles(r){return SMITHY.meta.fixtures.map(b=>[r.x+b[0]-2,r.y+b[1]-2,r.x+b[2]+2,r.y+b[3]+2]);}
function smithyBind(scene){const r=scene.byKey['dev:smithy'];if(!SMITHY.ready||!r?.built||!smithyIs(r))return;for(const p of scene.people){const resident=p.resident;if(resident.workplace!==r.k||resident.smithyLayout===1)continue;const hit=smithyObstacles(r).some(b=>p.x>=b[0]&&p.x<=b[2]&&p.y>=b[1]&&p.y<=b[3]);if(hit){const q=smithyPoint(r,'door');p.x=p.tx=q.x;p.y=p.ty=q.y;resident.position={...q};}resident.smithyLayout=1;}}
function smithyClear(a,b,rects){for(const r of rects){let lo=0,hi=1;const dx=b.x-a.x,dy=b.y-a.y;for(const [p,q]of [[-dx,a.x-r[0]],[dx,r[2]-a.x],[-dy,a.y-r[1]],[dy,r[3]-a.y]]){if(Math.abs(p)<1e-8){if(q<0){lo=2;break;}}else if(p<0)lo=Math.max(lo,q/p);else hi=Math.min(hi,q/p);}if(lo<=hi&&hi>=0&&lo<=1)return false;}return true;}
function smithyLocalRoute(r,from,to){const rects=smithyObstacles(r),points=[from,to];for(const b of rects)for(const [x,y]of [[b[0]-.5,b[1]-.5],[b[2]+.5,b[1]-.5],[b[2]+.5,b[3]+.5],[b[0]-.5,b[3]+.5]])if(smithyContains(r,{x,y})&&!rects.some(q=>x>q[0]&&x<q[2]&&y>q[1]&&y<q[3]))points.push({x,y});
 const dist=points.map(()=>Infinity),prev=points.map(()=>-1),used=new Set();dist[0]=0;for(let n=0;n<points.length;n++){let u=-1;for(let i=0;i<points.length;i++)if(!used.has(i)&&(u<0||dist[i]<dist[u]))u=i;if(u<0||!Number.isFinite(dist[u]))return null;if(u===1)break;used.add(u);for(let v=0;v<points.length;v++)if(!used.has(v)&&smithyClear(points[u],points[v],rects)){const d=dist[u]+Math.hypot(points[u].x-points[v].x,points[u].y-points[v].y);if(d<dist[v]){dist[v]=d;prev[v]=u;}}}
 if(!Number.isFinite(dist[1]))return null;const P=[];for(let i=1;i>=0;i=prev[i]){P.push([points[i].x,points[i].y]);if(i===0)break;}return P.reverse();}
{const old=villageRoute;villageRoute=function(from,to){const r=TOWN.scene?.byKey['dev:smithy'];if(!SMITHY.ready||!r?.built||!songBuildingAllowed())return old.apply(this,arguments);const insideA=smithyContains(r,from),insideB=smithyContains(r,to);if(!insideA&&!insideB)return old.apply(this,arguments);const entry={x:r.x,y:r.y+24};if(insideA&&insideB)return smithyLocalRoute(r,from,to);
 const local=smithyLocalRoute(r,insideA?from:entry,insideA?entry:to),outside=old(insideA?entry:from,insideA?to:entry);if(!local||!outside)return null;return insideA?[...local,...outside.slice(1)]:[...outside,...local.slice(1)];};}
{const old=walkTo8;walkTo8=function(p,speed,dt){if(!SMITHY.ready||!smithyIs(p._work?.r))return old.apply(this,arguments);const goal={x:p.tx,y:p.ty},key=goal.x+','+goal.y;if(p._smithyRoute?.key!==key)p._smithyRoute={key,P:villageRoute(p,goal),i:0};const route=p._smithyRoute;if(!route.P)return false;
 while(route.i<route.P.length-1&&Math.hypot(p.x-route.P[route.i][0],p.y-route.P[route.i][1])<.3)route.i++;const q=route.P[route.i],d=Math.hypot(q[0]-p.x,q[1]-p.y),step=Math.min(d,speed*dt);if(step>0){p.x+=(q[0]-p.x)*step/d;p.y+=(q[1]-p.y)*step/d;p.f=angLerp(p.f||0,Math.atan2(q[1]-p.y,q[0]-p.x),Math.min(1,dt*10));p.ph+=step/30;}return step>0;};}
setTimeout(smithyLoad,0);

// A workshop destination denotes the carrier's feet; handling targets the real surface.
{const old=townJob;townJob=function(scene,options){const job=old.apply(this,arguments),r=scene.byKey['dev:smithy'];if(!job||!SMITHY.ready||!r?.built||!smithyIs(r))return job;
 const input=smithyPoint(r,'input'),output=smithyPoint(r,'output');
 if(Math.hypot(options.to.x-input.x,options.to.y-input.y)<1){job.smithyTo=r.k;job.storageDrop=smithyPalletSlot(r,job.k);}
 if(Math.hypot(options.from.x-output.x,options.from.y-output.y)<1){job.smithyFrom=r.k;job.storagePickup=smithyPoint(r,'outputSurface');}
 return job;};}
{const old=setOrder;setOrder=function(id,k,item){const ok=old.apply(this,arguments);if(ok&&k==='smithy'&&TOWN.scene?.id===id)TOWN.scene.planClock=0;return ok;};}
