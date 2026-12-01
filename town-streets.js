'use strict';
function townInside(point,polygon){let inside=false;for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){const a=polygon[i],b=polygon[j];if((a[1]>point[1])!==(b[1]>point[1])&&point[0]<(b[0]-a[0])*(point[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
// A south gate, paired street frontages and compact residential lanes.
const TOWN_ROWS=Array.from({length:9},(_,i)=>2270-i*240);
const TOWN_COLUMNS=[390,650,910,1170,1530,1790,2050,2310];
function townPlotPreference(k,extra,identity){
 const fixed={'dev:market':[1170,2030],'biz:restaurant':[1530,2030],'biz:brewery':[1170,1790],'biz:beauty':[1530,1790],'biz:weaver':[1170,1550],'biz:pottery':[1530,1550],'dev:smithy':[1170,1310],'dev:bowyer':[1530,1310],treasury:[1790,2030],hall:[1530,1070],memorial:[1530,830],hospital:[650,1070],yard:[2310,830],stable:[390,830],'dev:farm':[2310,1310],'store:0':[910,1790],'store:1':[1790,830],'store:2':[910,590],'dev:wall':[910,2270],'dev:tower':[1790,2270]};
 if(fixed[k])return fixed[k];
 if(extra.house){const i=+k.split(':')[1],n=Math.floor(i/2),side=n%2,band=Math.floor(n/6),col=[1170,1530,910,1790,650,2050][n%6];return [col+(i%2?70:-70),2270-band*240];}
 const n=battlefieldHash(k),west=(identity.seed>>>2)%2===0;return [(n%2===0)===west?910:1790,1310-Math.floor(n%3)*240];
}
function townPlotCandidates(house,pref){
 const list=[];for(const y of TOWN_ROWS)for(const x of TOWN_COLUMNS)for(const dx of house?[-70,70]:[0])list.push({x:x+dx,y});
 list.unshift({x:pref[0],y:pref[1]});return list.sort((a,b)=>(a.x-pref[0])**2+(a.y-pref[1])**2-((b.x-pref[0])**2+(b.y-pref[1])**2));
}
function townStreetLayout(width,height,gate,mirror){
 const left=210,right=width-210,top=200,bottom=gate.y,polygon=[[left,top],[right,top],[right,bottom],[left,bottom]];
 const lines=[{P:[[gate.x,top-50],[gate.x,bottom+180]],w:80,kind:'main',axis:true},...TOWN_ROWS.flatMap((y,i)=>i%2?[]:[{P:[[left,y+(i===0?36:30)],[right,y+(i===0?36:30)]],w:i===0?40:24,kind:i===0?'main':'street',row:y}])];
 const reserve=lines.map(l=>{const a=l.P[0],b=l.P[1],p=l.w/2+4;return [Math.min(a[0],b[0])-p,Math.min(a[1],b[1])-p,Math.max(a[0],b[0])+p,Math.max(a[1],b[1])+p];});
 reserve.push([gate.x-155,gate.y-145,gate.x+155,gate.y+30]);return {polygon,lines,reserve,left,right,top,bottom};
}
function townGateOpening(scene,x,y){const b=scene.streets;return Math.abs(y-b.top)<18&&Math.abs(x-scene.gate.x)<23||Math.abs(y-b.bottom)<18&&Math.abs(x-scene.gate.x)<30||(Math.abs(x-b.left)<18||Math.abs(x-b.right)<18)&&Math.abs(y-(TOWN_ROWS[0]+36))<29;}
function townBoundary(scene,mark){for(let i=0;i<scene.streets.polygon.length;i++){const a=scene.streets.polygon[i],b=scene.streets.polygon[(i+1)%scene.streets.polygon.length],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/8);for(let j=0;j<=n;j++){const x=a[0]+(b[0]-a[0])*j/n,y=a[1]+(b[1]-a[1])*j/n;if(!townGateOpening(scene,x,y))mark([x-7,y-7,x+7,y+7]);}}}
function townShortPath(nav,from,to){const a=villageNearest(nav,from[0],from[1]),b=villageNearest(nav,to[0],to[1]),prev=new Int32Array(nav.W*nav.H).fill(-1),q=new Int32Array(prev.length);let head=0,tail=0;q[tail++]=a;prev[a]=a;while(head<tail&&prev[b]<0){const at=q[head++],x=at%nav.W,y=Math.floor(at/nav.W);for(const next of [x?at-1:-1,x<nav.W-1?at+1:-1,y?at-nav.W:-1,y<nav.H-1?at+nav.W:-1])if(next>=0&&prev[next]<0&&!nav.blocked[next]&&(!nav.enclosure||townInside([(next%nav.W+.5)*nav.C,(Math.floor(next/nav.W)+.5)*nav.C],nav.enclosure))){prev[next]=at;q[tail++]=next;}}if(prev[b]<0)return null;const out=[];for(let at=b;;at=prev[at]){out.push([(at%nav.W+.5)*nav.C,(Math.floor(at/nav.W)+.5)*nav.C]);if(at===a)break;}out.reverse();const p=[];for(const xy of out){while(p.length>1){const s=p.at(-2),t=p.at(-1);if((t[0]-s[0])*(xy[1]-t[1])!==(t[1]-s[1])*(xy[0]-t[0]))break;p.pop();}p.push(xy);}return p;}
function townStreets(scene,nav){if(scene.roads)return scene.roads;const active=scene.records.filter(r=>r.built||r.construction),roads=scene.streets.lines.flatMap(l=>{if(l.axis){const north=Math.max(scene.streets.top+28,Math.min(...active.map(r=>r.y-r.h))-40);return [{...l,P:[[scene.gate.x,north],l.P[1]]}];}const fronts=active.filter(r=>Math.abs(r.y-l.row)<145);if(!fronts.length&&l.kind!=='main')return [];const xs=fronts.map(r=>r.x);return [{...l,P:[[Math.min(scene.gate.x-150,...xs)-80,l.P[0][1]],[Math.max(scene.gate.x+150,...xs)+80,l.P[1][1]]]}];});for(const r of scene.records.filter(r=>r.built||r.construction)){const door=[r.x,r.y+26];let goal=null,d=Infinity;for(const l of scene.streets.lines){const a=l.P[0],b=l.P[1];if(a[1]===b[1]&&a[1]<door[1]-5)continue;const x=clamp(door[0],Math.min(a[0],b[0]),Math.max(a[0],b[0])),y=clamp(door[1],Math.min(a[1],b[1]),Math.max(a[1],b[1])),dist=Math.hypot(x-door[0],y-door[1]);if(dist<d&&townInside([x,y],scene.streets.polygon)){d=dist;goal=[x,y];}}let P=null;if(goal){const n=Math.ceil(Math.hypot(goal[0]-door[0],goal[1]-door[1])/4);let clear=true;for(let i=0;i<=n;i++){const x=door[0]+(goal[0]-door[0])*i/Math.max(1,n),y=door[1]+(goal[1]-door[1])*i/Math.max(1,n);if(!villageFree(nav,x,y)||!townInside([x,y],scene.streets.polygon)){clear=false;break;}}P=clear?[door,goal]:townShortPath(nav,door,goal);}if(P?.length>1)roads.push({P,w:r.house?14:22,kind:'lane'});}
 const cost=new Uint8Array(nav.W*nav.H).fill(5);for(const road of roads)for(let i=1;i<road.P.length;i++){const a=road.P[i-1],b=road.P[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/8),radius=Math.ceil((road.w/2+3)/nav.C);for(let j=0;j<=n;j++){const x=Math.floor((a[0]+(b[0]-a[0])*j/n)/nav.C),y=Math.floor((a[1]+(b[1]-a[1])*j/n)/nav.C);for(let yy=Math.max(0,y-radius);yy<=Math.min(nav.H-1,y+radius);yy++)for(let xx=Math.max(0,x-radius);xx<=Math.min(nav.W-1,x+radius);xx++)cost[yy*nav.W+xx]=road.kind==='lane'?2:1;}}nav.streetCost=cost;nav.flows.clear();scene.roads=roads;return roads;
}
function townRoadPaint(g,road,layer=2,scene=null){const P=road.P;if(P.length<2)return;const path=()=>{g.beginPath();g.moveTo(...P[0]);for(let i=1;i<P.length-1;i++){const a=P[i-1],b=P[i],c=P[i+1],r=Math.min(12,Math.hypot(b[0]-a[0],b[1]-a[1])/2,Math.hypot(c[0]-b[0],c[1]-b[1])/2),u=Math.hypot(b[0]-a[0],b[1]-a[1])||1,v=Math.hypot(c[0]-b[0],c[1]-b[1])||1;g.lineTo(b[0]-(b[0]-a[0])*r/u,b[1]-(b[1]-a[1])*r/u);g.quadraticCurveTo(b[0],b[1],b[0]+(c[0]-b[0])*r/v,b[1]+(c[1]-b[1])*r/v);}g.lineTo(...P.at(-1));};g.lineJoin='round';g.lineCap='round';path();g.lineWidth=road.w+(layer===0?6:layer===1?2:0);g.strokeStyle=layer===0?'#74694d38':layer===1?'#b8a987':townRoadSurface(g,scene,road);g.stroke();}

{const old=villageFlow;villageFlow=function(nav,target){if(!nav.streetCost)return old(nav,target);if(nav.flows.has(target))return nav.flows.get(target);const d=new Int32Array(nav.W*nav.H).fill(-1),buckets=Array.from({length:8},()=>[]);d[target]=0;buckets[0].push(target);let pending=1,distance=0;while(pending){const q=buckets[distance%8];if(!q.length){distance++;continue;}const at=q.pop();pending--;if(d[at]!==distance)continue;const x=at%nav.W,y=Math.floor(at/nav.W);for(const next of [x?at-1:-1,x<nav.W-1?at+1:-1,y?at-nav.W:-1,y<nav.H-1?at+nav.W:-1])if(next>=0&&!nav.blocked[next]){const nd=distance+nav.streetCost[next];if(d[next]<0||nd<d[next]){d[next]=nd;buckets[nd%8].push(next);pending++;}}}nav.flows.set(target,d);if(nav.flows.size>48)nav.flows.delete(nav.flows.keys().next().value);return d;};}
function townWallPrism(g,a,b,h,quality){const dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,n=[-dy/L*7,dx/L*7],base=[[a[0]+n[0],a[1]+n[1]],[b[0]+n[0],b[1]+n[1]],[b[0]-n[0],b[1]-n[1]],[a[0]-n[0],a[1]-n[1]]];g.fillStyle='#27372c30';g.beginPath();base.forEach(([x,y],i)=>i?g.lineTo(x+12,y+9):g.moveTo(x+12,y+9));g.closePath();g.fill();for(let i=0;i<4;i++){const p=base[i],q=base[(i+1)%4];g.fillStyle=i%2?(quality?'#8c8d7c':'#8f7752'):(quality?'#aaa992':'#a08b61');g.beginPath();g.moveTo(...p);g.lineTo(...q);g.lineTo(q[0],q[1]-h);g.lineTo(p[0],p[1]-h);g.closePath();g.fill();}g.fillStyle=quality?'#ccc6ad':'#bca97f';g.strokeStyle='#6f725954';g.lineWidth=1;g.beginPath();base.forEach(([x,y],i)=>i?g.lineTo(x,y-h):g.moveTo(x,y-h));g.closePath();g.fill();g.stroke();if(quality>0){for(let at=5;at<L;at+=23){const x=a[0]+dx*at/L,y=a[1]+dy*at/L-h;g.fillStyle='#c8c1a7';g.fillRect(x-4,y-7,8,9);g.fillStyle='#9c9a83';g.fillRect(x+3,y-7,2,9);}}}
function townWalls(add,g,scene,s){const P=scene.streets.polygon,h=34+Math.min(3,s.bld.wall||0)*18,q=s.bld.wall||0;
 for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(L/12);let start=null;
  for(let j=0;j<=n;j++){const at=[a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n],gate=townGateOpening(scene,...at),visualGate=Math.abs(at[1]-scene.gate.y)<1&&Math.abs(at[0]-scene.gate.x)<105;
   if(gate||visualGate||j===n){if(start){const end=gate||visualGate?[a[0]+(b[0]-a[0])*Math.max(0,j-1)/n,a[1]+(b[1]-a[1])*Math.max(0,j-1)/n]:at,begin=start;add(Math.max(begin[1],end[1])+2,()=>townWallPrism(g,begin,end,h,q));start=null;}}
   else if(!start)start=at;
  }
 }
}
let TOWN_PAVING=null;
function townRoadSurface(g,scene,road){
 const s=scene&&CG.T[scene.id],stone=s&&(s.prosp>=45||(s.bld.wall||0)>=2);
 if(!stone)return GROUNDS.lane?g.createPattern(GROUNDS.lane,'repeat'):'#b4a283';
 if(!TOWN_PAVING){const c=mkCanvas(112,64),p=c.getContext('2d');p.fillStyle='#89887a';p.fillRect(0,0,112,64);const R=srand(1731);for(let row=0;row<8;row++)for(let col=-1;col<8;col++){const x=col*16+(row%2)*8,y=row*8;p.fillStyle=['#aaa799','#b6b09e','#a4a494','#b0ac9b'][Math.floor(R()*4)];p.fillRect(x+.6,y+.6,15,7);p.strokeStyle='#d1cebc40';p.lineWidth=.5;p.strokeRect(x+1,y+1,14,6);for(let n=0;n<5;n++){p.fillStyle=n%2?'#686c6015':'#e4dcc91c';p.fillRect(x+R()*15,y+R()*7,1,.6);}}TOWN_PAVING=c;}
 return g.createPattern(TOWN_PAVING,'repeat');
}
function townPaddock(r){return {x0:r.x-160,y0:r.y-100,x1:r.x+160,y1:r.y+40};}
function townHorseLife(add,g,scene,s,t,dt){const r=scene.byKey.stable,P=townPaddock(r),arriving=typeof SPX!=='undefined'&&SPX.cur?.id===scene.id?SPX.cur.target.horse||0:0,n=Math.min(7,Math.ceil(Math.max(0,(s.st.horse||0)-arriving)/10));scene.horses=scene.horses||[];const R=scene.horseRandom||(scene.horseRandom=srand(scene.identity.seed+913));while(scene.horses.length<n){const i=scene.horses.length;scene.horses.push({x:P.x0+35+i%4*70,y:P.y0+35+Math.floor(i/4)*45,tx:P.x0+40+R()*(P.x1-P.x0-80),ty:P.y0+25+R()*(P.y1-P.y0-50),f:0,phase:R(),v:0,wait:i*.3});}scene.horses.length=n;
 for(const h of scene.horses){let moved=0;if(h.wait>0)h.wait-=dt;else if(Math.hypot(h.tx-h.x,h.ty-h.y)<1){h.wait=1+R()*3;h.tx=P.x0+30+R()*(P.x1-P.x0-60);h.ty=P.y0+25+R()*(P.y1-P.y0-50);}else{const a=Math.atan2(h.ty-h.y,h.tx-h.x);moved=moveTo(h,h.tx,h.ty,19,35,dt);h.f=angLerp(h.f,a,easeK(5,dt));h.phase+=moved/30;}add(h.y,()=>songAnimal(g,'horse',h.x,h.y,h.f,moved>.01?1+Math.floor(h.phase*4)%4:0,31));}
 if(r.built){for(let x=P.x0+16;x<P.x1;x+=32){if(Math.abs(x-r.x)>30)add(P.y0,()=>sprProp('fence',x,P.y0,0,1));if(Math.abs(x-r.x)>30)add(P.y1+3,()=>sprProp('fence',x,P.y1+3,0,1));}for(let y=P.y0+16;y<P.y1;y+=32){add(y,()=>sprProp('fence',P.x0,y,1,1));add(y,()=>sprProp('fence',P.x1,y,1,1));}}
}

function townNearWall(streets,x,y,r=35){return streets.polygon.some((a,i)=>{const b=streets.polygon[(i+1)%streets.polygon.length],dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t)<r;});}

// The warehouse forecourt is reserved before homes and workshops are placed.
function townSquareGround(g,scene){const q=scene.square;if(!q)return;const [x0,y0,x1,y1]=q.rect,stone=CG.T[scene.id].prosp>=45;
 g.save();g.fillStyle='#6d695b';g.fillRect(x0-3,y0-3,q.w+6,q.h+6);g.fillStyle=stone?townRoadSurface(g,{...scene,id:scene.id},{}):'#b6a481';g.fillRect(x0,y0,q.w,q.h);
 g.strokeStyle=stone?'#d3cbb866':'#89775555';g.lineWidth=.7;for(let y=y0+10;y<y1;y+=stone?12:24){g.beginPath();g.moveTo(x0+5,y);g.lineTo(x1-5,y);g.stroke();if(stone)for(let x=x0+((Math.floor((y-y0)/12)%2)*14);x<x1;x+=28){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+12);g.stroke();}}
 g.strokeStyle='#d9c9a5';g.lineWidth=3;g.strokeRect(x0+4,y0+4,q.w-8,q.h-8);g.restore();
}
function townSquareStage(add,g,scene,s,t){const q=scene.square,p=q.stage,roof=s.prosp>=45||s.bld.store>=2;
 add(p.y-24,()=>{const x=p.x,y=p.y,w=p.w,h=p.h;g.save();g.fillStyle='#3e3020';g.fillRect(x-w/2-3,y-h+8,w+6,h);g.fillStyle='#8b6540';g.fillRect(x-w/2,y-h,w,h);g.fillStyle='#b18c59';g.fillRect(x-w/2,y-h,w,4);g.strokeStyle='#624b32';g.lineWidth=1;for(let xx=x-w/2+10;xx<x+w/2;xx+=11){g.beginPath();g.moveTo(xx,y-h+4);g.lineTo(xx,y);g.stroke();}for(let i=0;i<3;i++){g.fillStyle=['#9c8968','#b3a17c','#c5b58d'][i];g.fillRect(x-20-i*4,y+2+i*3,40+i*8,3);}
 for(const dx of [-w/2+4,w/2-4]){g.fillStyle='#654328';g.fillRect(x+dx-2,y-h-44,4,h+44);g.fillStyle='#c6a575';g.fillRect(x+dx-2,y-h-44,1,h+44);}
 if(roof){const top=y-h-45;g.fillStyle='#323c3c';g.beginPath();g.moveTo(x-w/2-12,top+9);g.quadraticCurveTo(x,top-12,x+w/2+12,top+9);g.lineTo(x+w/2+17,top+5);g.lineTo(x+w/2+10,top+15);g.lineTo(x-w/2-10,top+15);g.lineTo(x-w/2-17,top+5);g.closePath();g.fill();g.strokeStyle='#737e75';g.lineWidth=1;for(let i=-5;i<=5;i++){g.beginPath();g.moveTo(x+i*10,top);g.lineTo(x+i*11,top+10);g.stroke();}g.strokeStyle='#b2aa88';g.beginPath();g.moveTo(x-w/2-10,top+13);g.lineTo(x+w/2+10,top+13);g.stroke();}
 if(vwFestOn(scene.id))for(const dx of [-w/2+4,w/2-4]){g.fillStyle='#a93225';g.beginPath();g.ellipse(x+dx,y-h-18,5,8,0,0,TAU);g.fill();g.fillStyle='#d4ae5d';g.fillRect(x+dx-3,y-h-25,6,2);g.fillRect(x+dx-3,y-h-11,6,2);}
 g.restore();});
}

function townRanchHerds(add,g,scene,t,dt){const r=scene.byKey.stable;if(!r.built)return;const P=townPaddock(r),X=typeof SPX!=='undefined'?SPX.cur:null,herds=(CG.lv?.herds||[]).filter(h=>h.own==='qh'&&h.home===scene.id&&!h.with&&h.n>0);
 const key=herds.map(h=>h.id+':'+h.n).join('|');if(scene.ranchKey!==key){scene.ranchKey=key;scene.ranchAnimals=[];for(const h of herds)for(let i=0;i<Math.min(4,Math.ceil(h.n/8));i++)scene.ranchAnimals.push({kind:h.kind,coat:h.coat||0,x:r.x-95+i*50,y:r.y-65+(h.kind==='cow'?35:0),home:r.x-95+i*50,f:Math.PI/2,ph:i,wait:i});}
 const shown={};for(const a of scene.ranchAnimals){const total=herds.filter(h=>h.kind===a.kind).reduce((n,h)=>n+h.n,0),pending=X?.id===scene.id?X.target[a.kind]||0:0,limit=Math.ceil(Math.max(0,total-pending)/8);if((shown[a.kind]||0)>=limit)continue;shown[a.kind]=(shown[a.kind]||0)+1;a.wait-=dt;if(a.wait<=0){a.tx=clamp(a.home+Math.sin(t*.13+a.home)*20,P.x0+25,P.x1-25);a.ty=r.y-50+Math.sin(t*.1+a.home)*25;a.wait=2.5;}
  const dx=(a.tx??a.x)-a.x,dy=(a.ty??a.y)-a.y,d=Math.hypot(dx,dy),move=Math.min(d,8*dt);a.mv=move>.01;if(a.mv){a.f=angLerp(a.f,Math.atan2(dy,dx),Math.min(1,dt*3));a.x+=dx/d*move;a.y+=dy/d*move;a.ph+=move/18;}add(a.y,()=>spxHerdSprite(g,a));
 }
}
