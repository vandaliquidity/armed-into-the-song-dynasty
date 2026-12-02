'use strict';
// t280: enclosed settlement walls, one gate, material by size, breaches and archery over the wall.
const SIEGE_MAT={
  wood:{wall:220,gate:520,inf:.35,fire:2.1,ram:3.0,siege:1.15,arrow:.8,gateInf:.7,gateRam:3.2,label:['木栅','Palisade']},
  mud:{wall:400,gate:860,inf:.18,fire:.65,ram:2.2,siege:1.35,arrow:.45,gateInf:.45,gateRam:2.5,label:['夯土','Rammed earth']},
  stone:{wall:980,gate:1580,inf:0,fire:0,ram:0,siege:1,arrow:0,gateInf:.22,gateRam:2.6,label:['石墙','Stone']}
};
if(typeof UNITS==='object'){
  if(UNITS.gun&&UNITS.gun.structMul==null)UNITS.gun.structMul=2.8;
  if(!UNITS.xram)UNITS.xram={zh:'攻城门车',en:'Battering ram',spr:'xia_foot',r:16,hp:220,dmg:28,cd:2.2,reach:20,spd:36,armor:.4,ram:1,heavy:1,structMul:3.2,loot:{timber:2,silver:2}};
}

function siegeMaterial(id){
  const s=CG.T[id]||{},t=CT[id]||{},wall=s.bld?.wall||0,kind=t.kind,prosp=s.prosp||0;
  if(kind==='fort'||kind==='pass'||kind==='city')return 'stone';
  if(wall>=2)return 'stone';
  if(kind==='town'&&wall>=1)return 'stone';
  if(wall>=1||kind==='town'||prosp>=45)return 'mud';
  return 'wood';
}
function siegeSkip(){
  const S=B?.skirm;return !S||B.storyBattle||B.journey||SK_SNAP?.q?.chronicle||S.profile?.type==='steppe';
}
function siegeBox(){
  const W=B.W,H=B.H,cx=Math.floor(W/2),S=B.skirm;
  let x0=10,x1=W-11,y0=7,y1=Math.min(43,H-16);
  if(B.encl){x0=B.encl.x0;x1=B.encl.x1;y0=B.encl.y0;y1=Math.min(B.encl.y1,H-16);}
  // Keep the southern deployment zone outside the wall (formations zone is extraction.y-320).
  if(S&&S.mode!=='def'){
    const extractY=B.frontier?.extraction?.y??(H-9)*TS;
    y1=Math.min(y1,Math.floor(Math.max(60,extractY-320)/TS)-1);
  }
  y1=Math.max(y0+10,y1);
  return{x0,x1,y0,y1,cx,gx:cx-1,gy:y1};
}
function siegeOnRing(box,tx,ty){
  return (ty===box.y0||ty===box.y1)&&(tx>=box.x0&&tx<=box.x1)||(tx===box.x0||tx===box.x1)&&(ty>box.y0&&ty<box.y1);
}
function siegeIsGateTile(box,tx,ty){return ty===box.gy&&tx>=box.gx&&tx<=box.gx+2;}
function siegeInside(x,y,box){
  box=box||B.siegeDistrict?.box;if(!box||x==null||y==null)return false;
  const px=x>(B.W||80)?Math.floor(x/TS):Math.floor(x),py=y>(B.H||60)?Math.floor(y/TS):Math.floor(y);
  return px>box.x0&&px<box.x1&&py>box.y0&&py<box.y1;
}
function siegeClearRing(box){
  const hit=(x,y)=>siegeOnRing(box,x,y);
  const drop=new Set();
  for(const p of B.props){
    const spr=p.spr,px=Math.floor(p.x/TS),py=Math.floor(p.y/TS);
    if(spr==='cwall'||spr==='palisade'||(spr==='gate'&&!p.songKeep)){drop.add(p);continue;}
    if(spr==='house'){const tx=px-1,ty=py-1;for(let y=ty;y<ty+2;y++)for(let x=tx;x<tx+3;x++)if(hit(x,y))drop.add(p);}
    else if(hit(px,py)||hit(px,py-1))drop.add(p);
  }
  if(drop.size)B.props=B.props.filter(p=>!drop.has(p));
  for(let x=box.x0;x<=box.x1;x++)for(const y of[box.y0,box.y1])siegeFreeTile(x,y);
  for(let y=box.y0+1;y<box.y1;y++)for(const x of[box.x0,box.x1])siegeFreeTile(x,y);
}
function siegeFreeTile(x,y){
  if(!inB(x,y))return;
  const s=structAt(x,y);
  if(s&&!s.songSiege&&s.type!=='tower'&&!s.key){
    for(let yy=s.ty;yy<s.ty+s.h;yy++)for(let xx=s.tx;xx<s.tx+s.w;xx++)if(inB(xx,yy)&&siegeOnRing(siegeBox(),xx,yy)){B.solid[tIdx(xx,yy)]=0;B.sgrid[tIdx(xx,yy)]=-1;}
  }
  if(!structAt(x,y)||(structAt(x,y).songSiege)){if(B.solid[tIdx(x,y)]===1)B.solid[tIdx(x,y)]=0;}
}

function songSiegeSetup(){
  if(siegeSkip())return;
  const S=B.skirm,owner=S.mode==='def'?0:1,s=CG.T[S.terr]||{},level=s.bld?.wall||0,mat=siegeMaterial(S.terr),box=siegeBox(),M=SIEGE_MAT[mat];
  siegeClearRing(box);
  const walls=[],hpW=Math.round(M.wall*(1+level*.12)),hpG=Math.round(M.gate*(1+level*.12));
  songLoad?.('gates');
  const placeWall=(x,y)=>{
    if(!inB(x,y)||siegeIsGateTile(box,x,y))return;
    const exist=structAt(x,y);if(exist&&!exist.dead&&(exist.songSiege||exist.type==='tower'||exist.key))return;
    if(exist&&!exist.songSiege){B.solid[tIdx(x,y)]=0;B.sgrid[tIdx(x,y)]=-1;}
    else if(B.solid[tIdx(x,y)]===1)B.solid[tIdx(x,y)]=0;
    const vertical=x===box.x0||x===box.x1;
    walls.push(addStruct('wall',x,y,{team:owner,hp:hpW,songSiege:true,material:mat,quality:mat==='stone'?2:mat==='mud'?1:0,village:S.terr,vertical,level}));
  };
  for(let x=box.x0;x<=box.x1;x++){placeWall(x,box.y0);placeWall(x,box.y1);}
  for(let y=box.y0+1;y<box.y1;y++){placeWall(box.x0,y);placeWall(box.x1,y);}
  battlefieldOpen(box.gx,box.gy,3,1);
  const gate=addStruct('gate',box.gx,box.gy,{team:owner,hp:hpG,songSiege:true,material:mat,quality:mat==='stone'?2:mat==='mud'?1:0,village:S.terr,level});
  walls.push(gate);
  const posts=[];
  const inward=(x,y)=>{const ix=x===box.x0?x+1:x===box.x1?x-1:x,iy=y===box.y0?y+1:y===box.y1?y-1:y;return{x:(ix+.5)*TS,y:(iy+.5)*TS,tx:ix,ty:iy,wallX:x,wallY:y};};
  for(let x=box.x0+1;x<box.x1;x+=2){if(!siegeIsGateTile(box,x,box.y1))posts.push({...inward(x,box.y1),role:'south'});posts.push({...inward(x,box.y0),role:'north'});}
  for(let y=box.y0+2;y<box.y1-1;y+=3){posts.push({...inward(box.x0,y),role:'west'});posts.push({...inward(box.x1,y),role:'east'});}
  posts.push({x:(box.gx+.5)*TS,y:(box.gy-1.5)*TS,role:'gateL'});
  posts.push({x:(box.gx+2.5)*TS,y:(box.gy-1.5)*TS,role:'gateR'});
  B.siegeDistrict={owner,material:mat,level,box,walls,frontGate:gate,gates:[gate],posts,hpW,hpG};
  B.encl={x0:box.x0,x1:box.x1,y0:box.y0,y1:box.y1};
  B.flowCache={};B.flowGen++;
  siegeArmAttackers();
  siegeHookPaint(box,mat);
}

function siegeAttackerIsJin(S){
  const q=SK_SNAP?.q||{},xid=q.xa||S.xa,xa=CG.xa?.find(x=>x.id===xid);
  const from=xa?.from;if(from&&CG.T[from]?.own==='jin')return true;
  if(from&&typeof EASTERN_SITES!=='undefined'&&EASTERN_SITES.some(t=>t.id===from))return true;
  return false;
}
function siegeArmAttackers(){
  const S=B.skirm,D=B.siegeDistrict;if(!S||S.mode!=='def'||!D||!B.waves?.length)return;
  const jin=siegeAttackerIsJin(S),mat=D.material,raid=!jin&&(S.mission==='raid'||(S.tier||0)<2);
  if(raid&&!jin)return;
  if(!jin&&mat!=='stone'&&(S.tier||0)<2)return;
  const nRam=jin?2:mat==='stone'?1:1,nCam=jin&&mat==='stone'?2:mat==='stone'||jin?1:0;
  const g=B.waves[0].g;if(!g)return;
  if(nRam)g.push(['xram',nRam,'S',{aggro:400,goal:{x:D.frontGate.x,y:D.frontGate.y+TS*2}}]);
  if(nCam)g.push(['xcamel',nCam,'S',{aggro:350,goal:{x:D.frontGate.x,y:D.frontGate.y+TS*4}}]);
}

function siegeKind(src){
  if(!src)return 'chip';
  if(src.kind==='ball'||src.def?.proj==='ball'||src.type==='gun')return 'cannon';
  if(src.kind==='stone'||src.def?.proj==='stone'||src.type==='xcamel')return 'siege';
  if(src.def?.ram||src.type==='xram'||src.type==='ram')return 'ram';
  if(src.type==='fire')return 'fire';
  if(src.def?.range||src.kind==='arrow'||src.kind==='bolt'||src.kind==='tbolt')return 'arrow';
  if(src.def?.splash||src.def?.structMul)return 'siege';
  return 'inf';
}
function siegeScaleDamage(s,amt,src){
  const M=SIEGE_MAT[s.material||'wood'];if(!M)return amt;
  const kind=siegeKind(src),gate=s.type==='gate';
  if(kind==='cannon'||kind==='siege')return amt*M.siege;
  if(kind==='ram')return amt*(gate?M.gateRam:(s.material==='stone'?0:M.ram));
  if(kind==='fire')return amt*(gate?Math.max(M.fire,.4):M.fire);
  if(kind==='arrow'||kind==='chip')return (gate?amt*Math.max(.2,M.arrow*.5):amt*M.arrow);
  const f=gate?M.gateInf:M.inf;return amt*f;
}

function siegeOrder(units,s){if(!units?.length||!s||s.dead||s.team===(units[0]&&units[0].team)||!s.songSiege)return false;units.forEach((u,i)=>{u.ord={type:'siege',structure:s,slot:i};u.tgt=null;});s.targeted=true;B.clickFx.push({x:s.x,y:s.y,t:0,c:'#da945c',atk:1});sfx('order');return true;}
function siegeStructAtPx(x,y){
  const s=structAt(Math.floor(x/TS),Math.floor(y/TS));if(s&&s.songSiege&&!s.dead)return s;
  let best=null,bd=48;if(B.siegeDistrict)for(const w of B.siegeDistrict.walls){if(w.dead)continue;const d=Math.hypot(w.x-x,w.y-y);if(d<bd){bd=d;best=w;}}return best;
}
{const old=rightClick;rightClick=function(sx,sy,...args){if(B?.siegeDistrict){const p=s2w(sx,sy),s=siegeStructAtPx(p.x,p.y);if(s&&s.team!==0&&siegeOrder(selList(),s))return;}return old(sx,sy,...args);};}

function siegeStep(u,dt){
  const o=u.ord,s=o?.structure;if(o?.type!=='siege')return false;
  if(!s||s.dead){u.ord=o.resume||{type:'hold',x:u.x,y:u.y,f:u.face};return false;}
  const nx=clamp(u.x,s.tx*TS,(s.tx+s.w)*TS),ny=clamp(u.y,s.ty*TS,(s.ty+s.h)*TS),dd=Math.hypot(u.x-nx,u.y-ny);
  const ranged=u.kind==='troop'&&u.def.range,reach=ranged?(u.type==='xbow'?xbowRange(u):u.def.range):(u.def.ram?36:32);
  if(dd>reach){goTo(u,nx+(u.x<nx?-22:22),ny+(u.y<ny?-22:22),u.def.spd||70,dt,6);return true;}
  u.face=Math.atan2(s.y-u.y,s.x-u.x);moveUnit(u,0,0,dt);u.siegeCd=(u.siegeCd||0)-dt;
  if(u.siegeCd<=0){
    if(ranged&&siegeKind(u)!=='cannon'&&siegeKind(u)!=='siege'&&s.material==='stone'&&s.type!=='gate'){part('spark',nx,ny-14,{life:.14,sz:3});}
    else if(ranged||u.def.proj==='ball'||u.def.proj==='stone'){shoot(u,u.def.proj||(u.type==='xbow'?'bolt':'arrow'),s.x,s.y,{dmg:u.def.dmg||10,splash:u.def.splash,struct:u.def.structMul||1});}
    else{const raw=Math.max(3,u.def.dmg||12);damageStruct(s,raw,u);part(s.material==='wood'?'dust':'spark',nx,ny-12,{life:.18,sz:4});if(u.type==='fire')s.burn=Math.max(s.burn||0,9);}
    u.siegeCd=u.def.cd||1.1;u.cd=Math.max(u.cd||0,u.siegeCd);
  }
  return true;
}
{const old=troopOrder;troopOrder=function(u,dt){return siegeStep(u,dt)||old(u,dt);};}
{const old=updSquad;updSquad=function(u,dt){if(siegeStep(u,dt))return;return old(u,dt);};}

function siegeNearestOpening(u){
  const D=B.siegeDistrict;if(!D)return null;
  const breaches=D.walls.filter(s=>s.dead),gate=D.frontGate;
  let best=null,bd=1e9;
  if(gate&&!gate.dead){const d=Math.hypot(u.x-gate.x,u.y-(gate.y+TS));if(d<bd){bd=d;best={x:gate.x,y:gate.y+TS*1.15,structure:gate,kind:'gate'};}}
  for(const s of breaches){const out=siegeOutsidePoint(s),d=Math.hypot(u.x-out.x,u.y-out.y);if(d<bd-8){bd=d;best={x:out.x,y:out.y,structure:null,kind:'breach',breach:s};}}
  if(D.material!=='stone'){
    for(const s of D.walls){if(s.dead||s.type==='gate')continue;const d=Math.hypot(u.x-s.x,u.y-s.y);if(d+80<bd){bd=d+80;best={x:s.x,y:s.y+(s.ty===D.box.y1?TS:s.ty===D.box.y0?-TS:0),structure:s,kind:'wall'};}}
  }
  return best;
}
function siegeOutsidePoint(s){
  const b=B.siegeDistrict.box,tx=s.tx,ty=s.ty;
  const ox=tx===b.x0?-1:tx===b.x1?1:0,oy=ty===b.y0?-1:ty===b.y1?1:0;
  return{x:(tx+.5+ox)*TS,y:(ty+.5+oy)*TS};
}
{const old=goTo;goTo=function(u,x,y,...rest){
  if(B?.siegeDistrict&&u&&u.team!==B.siegeDistrict.owner){
    const destIn=siegeInside(x,y),hereIn=siegeInside(u.x,u.y);
    if(destIn&&!hereIn){
      const t=siegeNearestOpening(u);
      if(t){
        const close=t.structure&&Math.hypot(u.x-t.structure.x,u.y-t.structure.y)<56;
        if(close&&u.team===0&&['move','tacticalAdvance'].includes(u.ord?.type)){u.ord={type:'siege',structure:t.structure,resume:{...u.ord}};return Math.hypot(x-u.x,y-u.y);}
        x=t.x;y=t.y;
      }
    }
  }
  return old(u,x,y,...rest);
};}

{const _flow=flowField;flowField=function(team,gx,gy,exact){
  if(!B?.siegeDistrict)return _flow(team,gx,gy,exact);
  let tx=clamp(Math.floor(gx/TS),0,B.W-1),ty=clamp(Math.floor(gy/TS),0,B.H-1);if(!exact){const q=2;tx=clamp(Math.floor(tx/q)*q+1,0,B.W-1);ty=clamp(Math.floor(ty/q)*q+1,0,B.H-1);}
  const key=team+':'+tx+','+ty;let f=B.flowCache[key];if(f&&f.gen===B.flowGen)return f;
  if(!exact){if((B.flowBudget|0)<=0)return null;B.flowBudget--;}
  if(Object.keys(B.flowCache).length>160){for(const k in B.flowCache)if(B.flowCache[k].gen!==B.flowGen||Math.random()<.3)delete B.flowCache[k];}
  B.flowN=(B.flowN||0)+1;const W=B.W,H=B.H,N=W*H,d=new Float64Array(N).fill(1e9);const heap=[];
  const push=(i,v)=>{heap.push([v,i]);let k=heap.length-1;while(k>0){const p=(k-1)>>1;if(heap[p][0]<=heap[k][0])break;[heap[p],heap[k]]=[heap[k],heap[p]];k=p;}};
  const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let k=0;for(;;){const l=k*2+1,r=l+1;let m=k;if(l<heap.length&&heap[l][0]<heap[m][0])m=l;if(r<heap.length&&heap[r][0]<heap[m][0])m=r;if(m===k)break;[heap[m],heap[k]]=[heap[k],heap[m]];k=m;}}return top;};
  const s0=tIdx(tx,ty);d[s0]=0;push(s0,0);
  const cost=i=>{const v=B.solid[i];if(v===0)return 1;if(v===1)return -1;const s=B.structs[B.sgrid[i]];if(!s||s.dead)return 1;
    if(s.songSiege){if(s.type==='gate'&&(team===s.team||team===2))return 1;const own=team===s.team;if(own)return -1;if(s.type==='gate')return 2+s.hp/90;if(s.material==='stone')return -1;return 7+s.hp/40;}
    if(team===0)return s.def.pass0?1:-1;return 2+s.hp/45;};
  while(heap.length){const[v,i]=pop();if(v>d[i])continue;const x=i%W,y=(i/W)|0;
    for(let k=0;k<8;k++){const nx=x+DX8[k],ny=y+DY8[k];if(nx<0||ny<0||nx>=W||ny>=H)continue;const j=ny*W+nx;const c=cost(j);if(c<0)continue;
      if(k>=4){if(cost(y*W+nx)<0||cost(ny*W+x)<0)continue;}
      const nv=v+c*(k>=4?1.414:1);if(nv<d[j]){d[j]=nv;push(j,nv);}}}
  f={gen:B.flowGen,d};B.flowCache[key]=f;return f;
};}

function siegeOnWall(u){
  const D=B?.siegeDistrict;if(!D||!u||u.dead)return null;
  const tx=Math.floor(u.x/TS),ty=Math.floor(u.y/TS);
  for(const [dx,dy] of [[0,0],[0,1],[0,-1],[1,0],[-1,0]]){
    const s=structAt(tx+dx,ty+dy);if(s&&s.songSiege&&!s.dead&&s.team===u.team&&Math.hypot(u.x-s.x,u.y-s.y)<40)return s;
  }
  return null;
}
function siegeCrossesWall(x0,y0,x1,y1){
  const D=B?.siegeDistrict;if(!D)return false;
  const n=Math.ceil(Math.hypot(x1-x0,y1-y0)/16);
  for(let i=1;i<n;i++){const t=i/n,s=structAt(Math.floor((x0+(x1-x0)*t)/TS),Math.floor((y0+(y1-y0)*t)/TS));if(s&&s.songSiege&&!s.dead)return s;}
  return false;
}
function siegeCover(u,src){
  if(!src||!u)return 1;
  const on=siegeOnWall(u);
  if(on)return .62;
  if(siegeCrossesWall(src.x,src.y,u.x,u.y))return .72;
  return 1;
}

{const old=damage;damage=function(u,amt,src,o={}){
  if(B?.siegeDistrict&&u&&src&&amt>0){
    const cov=siegeCover(u,src);if(cov<1)amt*=cov;
    if(siegeOnWall(u)&&o.kind==='melee')amt*=.7;
  }
  return old(u,amt,src,o);
};}
{const old=damageStruct;damageStruct=function(s,amt,src){
  if(s&&s.songSiege&&!s.dead){
    if(!(src)&&amt>=s.hp){/* scripted or test demolition */}
    else{
      amt=siegeScaleDamage(s,amt,src);
      if(!(amt>0)){if(Math.random()<.2)part('spark',s.x+rnd(-6,6),s.y-10,{life:.12,sz:3});return;}
      if(siegeKind(src)==='fire'&&s.material==='wood')s.burn=Math.max(s.burn||0,9);
    }
  }
  return old(s,amt,src);
};}
{const old=shoot;shoot=function(src,kind,tx,ty,o={}){
  const r=old(src,kind,tx,ty,o),p=B.proj[B.proj.length-1];
  if(p&&src&&(kind==='arrow'||kind==='bolt'||kind==='tbolt')&&siegeCrossesWall(src.x,src.y,tx,ty))p.arc=Math.max(p.arc||8,40+Math.hypot(tx-src.x,ty-src.y)*.22);
  return r;
};}

function siegeAttackThink(u){
  if(u.tgt&&!u.tgt.dead&&Math.hypot(u.x-u.tgt.x,u.y-u.tgt.y)<(u.def.range||40))return;
  if(u.siege&&!u.siege.dead)return;
  const t=siegeNearestOpening(u);if(!t)return;
  if((u.def.ram||u.def.structMul||u.def.proj==='ball'||u.def.proj==='stone')&&B.siegeDistrict.frontGate&&!B.siegeDistrict.frontGate.dead){u.siege=B.siegeDistrict.frontGate;u.stgt=u.siege;return;}
  if(t.structure)u.siege=t.structure;
}
function siegeDefend(u,dt){
  const D=B.siegeDistrict;if(!D.posts?.length)return false;
  if(u.retgt<=0||!u.wallPost){
    const ranged=!!u.def.range,prefer=ranged?D.posts:D.posts.filter(p=>p.role==='gateL'||p.role==='gateR'||p.role==='south');
    const list=prefer.length?prefer:D.posts;
    let best=null,bd=1e9;for(const p of list){const used=B.units.some(o=>o!==u&&!o.dead&&o.wallPost===p&&Math.hypot(o.x-p.x,o.y-p.y)<18);if(used)continue;const d=Math.hypot(u.x-p.x,u.y-p.y);if(d<bd){bd=d;best=p;}}
    u.wallPost=best||list[u.id%list.length];
  }
  const p=u.wallPost;if(p)u.goal={x:p.x,y:p.y};
  return false;
}
{const old=updEnemy;updEnemy=function(u,dt){
  if(B?.siegeDistrict&&!u.dead){
    if(u.team===B.siegeDistrict.owner)siegeDefend(u,dt);
    else siegeAttackThink(u);
  }
  return old(u,dt);
};}

{const old=updateBattle;updateBattle=function(dt){
  const r=old(dt);
  const D=B?.siegeDistrict;if(!D||B.paused||B.over)return r;
  for(const s of D.walls){
    if(s.dead)continue;
    if(s.burn>0){s.burn-=dt;if(s.material==='wood'){s._burnAcc=(s._burnAcc||0)+dt;if(s._burnAcc>=.5){s._burnAcc=0;const hp=s.hp;s.hp-=10;s.flash=.08;if(s.hp<=0)destroyStruct(s);}}
      if(Math.random()<dt*8)part('fire',s.x+rnd(-10,10),s.y-rnd(6,22),{vx:rnd(-8,8),vy:rnd(-28,-8),life:rnd(.3,.6),sz:rnd(3,6)});
      if(Math.random()<dt*5)part('smoke',s.x+rnd(-8,8),s.y-rnd(16,28),{vx:rnd(-10,10),vy:rnd(-20,-6),life:rnd(.6,1.2),sz:rnd(6,11)});
    }
  }
  return r;
};}

function siegeHookPaint(box,mat){
  const prev=B.paintExtra;
  B.paintExtra=(g,road,field)=>{
    if(prev)prev(g,road,field);
    const T=TS,t=B.t||0;
    g.fillStyle=mat==='stone'?'rgba(50,52,48,.16)':mat==='mud'?'rgba(90,70,40,.14)':'rgba(60,45,25,.12)';
    g.fillRect(box.x0*T-6,box.y0*T-4,(box.x1-box.x0+1)*T+12,10);
    g.fillRect(box.x0*T-6,box.y1*T+T-4,(box.x1-box.x0+1)*T+12,10);
    const flutter=.5+Math.sin(t*2.2)*.5;
    if(B.siegeDistrict?.frontGate&&!B.siegeDistrict.frontGate.dead){
      const gt=B.siegeDistrict.frontGate;g.save();g.translate(gt.x+18,gt.y-46);g.rotate(Math.sin(t*2.4)*.12);
      g.fillStyle=gt.team===0?'#8b2a2a':'#3a4a38';g.fillRect(0,0,16,10+flutter);g.fillStyle='#e8d08a';g.fillRect(0,0,16,2);g.restore();
    }
  };
}

function siegeBar(g,s,y,always){
  if(s.dead)return;if(!always&&s.hp>=s.maxhp&&!s.targeted)return;
  const w=s.type==='gate'?72:40,h=s.type==='gate'?6:3,x=s.x-w/2;
  g.fillStyle='rgba(12,14,10,.82)';g.fillRect(x-1.5,y-1.5,w+3,h+3);
  const k=Math.max(0,s.hp/s.maxhp);g.fillStyle=k>.55?(s.team?'#d07a58':'#8fbe86'):k>.28?'#e0b34a':'#d0563a';
  g.fillRect(x,y,w*k,h);
  if(s.type==='gate'){g.font='700 10px "Noto Serif SC",serif';g.textAlign='center';g.strokeStyle='rgba(20,16,8,.85)';g.lineWidth=3;const lab=Tz('寨门','Gate')+' '+Math.max(0,Math.round(k*100))+'%';g.strokeText(lab,s.x,y-4);g.fillStyle='#f3e6c0';g.fillText(lab,s.x,y-4);}
}

function drawSiegeRubble(g,s){
  const bottom=s.y+TS*.5,mat=s.material||'wood',t=B.t||0;
  g.save();g.translate(s.x,bottom);
  g.fillStyle='rgba(20,16,10,.28)';g.beginPath();g.ellipse(0,4,18,6,0,0,TAU);g.fill();
  if(mat==='wood'){g.fillStyle='#5a4030';for(let i=0;i<5;i++){g.save();g.rotate((i-2)*.4);g.fillRect(-3,-4-i,6,10+i%3);g.restore();}g.fillStyle='#3a2a1c88';g.beginPath();g.ellipse(0,4,16,6,0,0,TAU);g.fill();}
  else if(mat==='mud'){g.fillStyle='#6e4528';g.beginPath();g.ellipse(0,2,18,8,0,0,TAU);g.fill();g.fillStyle='#4a2e18';g.fillRect(-10,-4,8,7);g.fillRect(2,-6,9,8);g.fillStyle='#a33d2c';g.fillRect(-8,-2,6,4);}
  else{g.fillStyle='#6a6b66';g.beginPath();g.moveTo(-16,4);g.lineTo(-10,-6);g.lineTo(-2,-2);g.lineTo(6,-8);g.lineTo(16,4);g.closePath();g.fill();g.fillStyle='#8a8b84';g.fillRect(-7,-5,6,6);g.fillRect(3,-3,7,5);}
  if(s.burn>0){g.fillStyle=`rgba(255,${140+((t*40)|0)%80},40,.8)`;g.beginPath();g.arc(Math.sin(t*7)*4,-8,3+Math.sin(t*9),0,TAU);g.fill();}
  g.restore();
}
function drawSiegeWall(g,s){
  const bottom=s.y+TS*.5,mat=s.material||'wood',vert=s.vertical||structAt(s.tx,s.ty+1)?.songSiege||structAt(s.tx,s.ty-1)?.songSiege;
  const w=vert?22:36,h=mat==='stone'?48:mat==='mud'?42:38,top=bottom-h,k=s.hp/s.maxhp,t=B.t||0;
  if(mat==='wood'){
    g.fillStyle='rgba(40,24,12,.3)';g.beginPath();g.ellipse(s.x,bottom+3,w/2+5,5,0,0,TAU);g.fill();
    const logs=vert?3:5;for(let i=0;i<logs;i++){
      const x=s.x-w/2+2+i*(w-2)/logs,lw=(w-2)/logs-1.1;
      const grd=g.createLinearGradient(x,top,x+lw,bottom);grd.addColorStop(0,'#e2c08a');grd.addColorStop(.35,'#a56a38');grd.addColorStop(1,'#4a2a16');
      g.fillStyle=grd;g.beginPath();g.moveTo(x,bottom);g.lineTo(x,top+6);g.quadraticCurveTo(x+lw/2,top-2,x+lw,top+6);g.lineTo(x+lw,bottom);g.closePath();g.fill();
      g.fillStyle='#f0d8a8';g.beginPath();g.ellipse(x+lw/2,top+5,lw/2-0.4,3.4,0,0,TAU);g.fill();
      g.fillStyle='#3a201088';g.fillRect(x+lw*.4,top+7,1.2,h-12);
    }
    g.strokeStyle='#5a3820';g.lineWidth=1.8;g.beginPath();g.moveTo(s.x-w/2,top+14);g.lineTo(s.x+w/2,top+14);g.moveTo(s.x-w/2,bottom-8);g.lineTo(s.x+w/2,bottom-8);g.stroke();
    if(k<.6){g.strokeStyle='#1a1008';g.lineWidth=1.5;g.beginPath();g.moveTo(s.x-5,top+8);g.lineTo(s.x+4,top+18);g.lineTo(s.x-3,bottom-2);g.stroke();}
    if(s.burn>0||k<.35){g.fillStyle=`rgba(255,${150+(Math.sin(t*9)*40|0)},30,.85)`;for(let i=0;i<3;i++){g.beginPath();g.arc(s.x-6+i*6,top+8+Math.sin(t*8+i)*3,2.4,0,TAU);g.fill();}}
  }else if(mat==='mud'){
    g.fillStyle='rgba(40,28,14,.28)';g.beginPath();g.ellipse(s.x,bottom+3,w/2+6,6,0,0,TAU);g.fill();
    const grd=g.createLinearGradient(s.x-w/2,top,s.x+w/2,bottom);grd.addColorStop(0,'#c9a06a');grd.addColorStop(.2,'#8f5e36');grd.addColorStop(.55,'#6e4528');grd.addColorStop(1,'#4a2e18');
    g.fillStyle=grd;g.fillRect(s.x-w/2,top,w,h);
    g.fillStyle='rgba(90,55,28,.55)';for(let y=top+7;y<bottom-3;y+=6)g.fillRect(s.x-w/2,y,w,2.2);
    g.fillStyle='rgba(210,170,110,.25)';for(let y=top+10;y<bottom-3;y+=6)g.fillRect(s.x-w/2,y+2,w,1);
    g.fillStyle='#5a2218';g.fillRect(s.x-w/2-2,top-3,w+4,5);
    for(let x=s.x-w/2-1;x<s.x+w/2-3;x+=8){g.fillStyle='#a33d2c';g.fillRect(x,top-9,7,8);g.strokeStyle='#5a1c14';g.lineWidth=.8;g.strokeRect(x,top-9,7,8);g.fillStyle='#c75a42';g.fillRect(x+1,top-8,5,2);}
    if(k<.6){g.strokeStyle='#2a160c';g.lineWidth=1.6;g.beginPath();g.moveTo(s.x-6,top+4);g.lineTo(s.x+3,top+16);g.lineTo(s.x-4,bottom-3);g.stroke();g.fillStyle='rgba(30,16,8,.35)';g.fillRect(s.x-7,top+12,6,h/3);}
  }else{
    g.fillStyle='rgba(20,20,16,.28)';g.beginPath();g.ellipse(s.x,bottom+3,w/2+6,6,0,0,TAU);g.fill();
    const grd=g.createLinearGradient(0,top,0,bottom);grd.addColorStop(0,'#c5c3b6');grd.addColorStop(.5,'#8b8d84');grd.addColorStop(1,'#5d6158');
    g.fillStyle=grd;g.fillRect(s.x-w/2,top,w,h);
    g.strokeStyle='#4a4e46';g.lineWidth=.7;
    for(let y=top+6;y<bottom;y+=7){g.beginPath();g.moveTo(s.x-w/2,y);g.lineTo(s.x+w/2,y);g.stroke();
      for(let x=s.x-w/2+((Math.floor(y/7)%2)*6);x<s.x+w/2;x+=12){g.beginPath();g.moveTo(x,y-7);g.lineTo(x,y);g.stroke();}}
    g.fillStyle='#d0cec2';for(let x=s.x-w/2;x<s.x+w/2-3;x+=9)g.fillRect(x,top-8,6,9);
    g.fillStyle='#9a9c93';for(let x=s.x-w/2+6;x<s.x+w/2-3;x+=9)g.fillRect(x,top-8,3,4);
    if(k<.7){g.strokeStyle='#2f322c';g.lineWidth=1.5;g.beginPath();g.moveTo(s.x-3,top+2);g.lineTo(s.x+4,top+13);g.lineTo(s.x-5,bottom-2);g.stroke();}
    if(k<.4){g.fillStyle='rgba(30,30,28,.35)';g.fillRect(s.x-w/4,top+8,w/3,h/2);}
  }
  if(s.flash>0){g.fillStyle=`rgba(255,242,208,${Math.min(.45,s.flash*3)})`;g.fillRect(s.x-w/2,top-8,w,h+8);}
  siegeBar(g,s,top-12,false);
}
function drawSiegeGate(g,s){
  const bottom=s.y+TS*.5,mat=s.material||'wood',t=B.t||0,k=s.hp/s.maxhp;
  const key=['gate_hamlet','gate_village','gate_town'][s.quality||0];
  const drawn=typeof songSprite==='function'&&songSprite(g,key,s.x,bottom+12,150,142);
  if(!drawn){
    const w=92,h=mat==='stone'?62:mat==='mud'?52:46,top=bottom-h;
    if(mat==='stone'){g.fillStyle='#8a8c83';g.fillRect(s.x-w/2,top+8,w,h-8);g.fillStyle='#c4c2b6';g.fillRect(s.x-w/2-6,top,22,h);g.fillRect(s.x+w/2-16,top,22,h);g.fillStyle='#d0cec2';g.fillRect(s.x-w/2-8,top-10,w+16,12);}
    else if(mat==='mud'){g.fillStyle='#b08958';g.fillRect(s.x-w/2,top+10,w,h-10);g.fillStyle='#8b3a2a';g.fillRect(s.x-w/2,top,w,12);}
    else{g.fillStyle='#8a5a32';g.fillRect(s.x-w/2,top+8,w,h-8);for(let i=0;i<8;i++){g.fillStyle=i%2?'#c4a074':'#6a4428';g.fillRect(s.x-w/2+4+i*10,top,8,h);}}
    const open=1-k;g.fillStyle='#3a2418';g.fillRect(s.x-18-open*10,top+16,16,h-20);g.fillRect(s.x+2+open*10,top+16,16,h-20);
    g.strokeStyle='#c9b07a';g.lineWidth=1;g.strokeRect(s.x-18,top+16,36,h-20);
  }
  if(CT[s.village]){g.font='600 9px "Noto Serif SC",serif';g.textAlign='center';g.fillStyle='#ead7aa';g.fillText(CT[s.village].zh,s.x,bottom-48,62);}
  if(k<.55){g.strokeStyle='#2a1a10';g.lineWidth=1.6;g.beginPath();g.moveTo(s.x-10,bottom-40);g.lineTo(s.x+6,bottom-24);g.lineTo(s.x-8,bottom-6);g.stroke();}
  if(s.burn>0){g.fillStyle=`rgba(255,160,40,.85)`;g.beginPath();g.arc(s.x+Math.sin(t*6)*6,bottom-30,4,0,TAU);g.fill();}
  siegeBar(g,s,bottom-86,true);
}

{const old=drawStruct;drawStruct=function(s){
  if(!s.songSiege)return old(s);
  const g=ctx;if(s.dead){drawSiegeRubble(g,s);return;}
  if(s.type==='gate')drawSiegeGate(g,s);else drawSiegeWall(g,s);
};}
{const old=drawBars;drawBars=function(){
  const saved=[];if(B?.structs)for(const s of B.structs)if(s.songSiege&&!s.dead){saved.push([s,s.hp]);s.hp=s.maxhp;}
  old();for(const[s,hp]of saved)s.hp=hp;
};}
{const old=drawUnit;drawUnit=function(u){
  old(u);
  if(!u||u.dead||!(u.def?.ram||u.type==='xram'))return;
  const g=ctx,a=u.face||0,c=Math.cos(a),s=Math.sin(a);
  g.save();g.translate(u.x,u.y);g.rotate(a);
  g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.ellipse(6,6,18,8,0,0,TAU);g.fill();
  g.fillStyle='#5a4030';g.fillRect(-6,-10,28,16);g.fillStyle='#c4a074';g.fillRect(-4,-8,24,4);
  g.fillStyle='#2a1a10';g.beginPath();g.moveTo(22,-4);g.lineTo(34,0);g.lineTo(22,4);g.closePath();g.fill();
  g.fillStyle='#3a2a1c';g.beginPath();g.arc(-2,8,5,0,TAU);g.fill();g.beginPath();g.arc(16,8,5,0,TAU);g.fill();
  g.restore();
};}

{const _pass=passable;passable=function(team,tx,ty){
  if(B?.siegeDistrict&&inB(tx,ty)){
    const s=structAt(tx,ty);
    if(s&&s.songSiege&&!s.dead&&s.type==='gate'&&s.def.pass0)return team===s.team||team===2;
  }
  return _pass(team,tx,ty);
};}
{const old=SETUP.skirm;SETUP.skirm=function(){const r=old();songSiegeSetup();return r;};}

function siegeSealed(box){
  box=box||B.siegeDistrict?.box;if(!box)return false;
  const ok=(x,y)=>{const s=structAt(x,y);return !!(s&&!s.dead&&(s.songSiege||s.type==='tower'||!s.def?.pass0));};
  for(let x=box.x0;x<=box.x1;x++){if(siegeIsGateTile(box,x,box.y1)){const s=structAt(x,box.y1);if(!(s&&s.type==='gate'&&!s.dead))return false;continue;}if(!ok(x,box.y0)||!ok(x,box.y1))return false;}
  for(let y=box.y0+1;y<box.y1;y++)if(!ok(box.x0,y)||!ok(box.x1,y))return false;
  return true;
}
function siegeGates(){return B.siegeDistrict?B.siegeDistrict.walls.filter(s=>!s.dead&&s.type==='gate'):[];}

window.__songSiege={setup:songSiegeSetup,order:siegeOrder,step:siegeStep,material:siegeMaterial,mat:SIEGE_MAT,box:siegeBox,sealed:siegeSealed,scale:siegeScaleDamage,kind:siegeKind,cover:siegeCover,onWall:siegeOnWall,inside:siegeInside,opening:siegeNearestOpening,crosses:siegeCrossesWall,gates:siegeGates};
