'use strict';
// v0.74 (t271) tight battle formations + pre-battle deployment.
// Soldiers keep ranks and files with close, even spacing; each company has a
// shape (line, deep column, wedge, loose, staggered ranks) and a facing.
// Before a regular field battle the player drags companies inside the
// deployment zone, picks shapes, facings or an army preset, then starts.
// Formation effects are internal only (cohesion, flank exposure, stakes).
const FM={SH:['line','column','wedge','loose','stagger'],
  NM:{line:['横阵','Line'],column:['方阵','Deep column'],wedge:['锋矢阵','Wedge'],loose:['散阵','Loose'],stagger:['叠阵','Staggered ranks']},
  IC:{line:'▬',column:'■',wedge:'▲',loose:'⁘',stagger:'☰'},
  DEF:{militia:'line',spear:'column',shield:'line',archer:'stagger',xbow:'stagger',fire:'line',cav:'wedge',gun:'line'},
  SP:{militia:19,spear:20,shield:21,archer:19,xbow:19,fire:20,cav:27,gun:30},
  PRE:{wall:['枪墙弩后','Spear wall, crossbows behind'],crescent:['偃月阵','Crescent'],fort:['拒马坚阵','Fortified line behind stakes'],auto:['自动','Auto']},
  PS:{wall:['枪墙','Spear wall'],crescent:['偃月','Crescent'],fort:['拒马','Stakes'],auto:['自动','Auto']}};
let FMD=null;FORM_OF.archer=FORM_OF.archer||'stagger';FORM_OF.fire=FORM_OF.fire||'line';FORM_N.column=['方阵','Deep column'];FORM_N.stagger=['叠阵','Staggered ranks'];
function fmShape(g){const f=B&&B.fm&&B.fm[g];return(f&&FM.SH.includes(f))?f:FM.DEF[g]||'line';}
// Offsets [forward,lateral]; the front rank sits on the anchor, ranks go back.
function fmOffsets(shape,g,n){const sp=FM.SP[g]||20,out=[];if(n<=0)return out;
  if(shape==='wedge'){let row=0;while(out.length<n){const m=Math.min(row+1,n-out.length);for(let j=0;j<m;j++)out.push([-row*sp*.87,(j-row/2)*sp]);row++;}return out;}
  let ranks,s=sp,shift=false,depth=1,cols;
  if(shape==='column'){cols=Math.max(2,Math.min(n,Math.ceil(Math.sqrt(n))));ranks=Math.ceil(n/cols);}
  else if(shape==='stagger'){ranks=n<6?1:n<16?2:3;shift=true;depth=.87;}
  else if(shape==='loose'){cols=Math.ceil(Math.sqrt(n*2));ranks=Math.ceil(n/cols);s=sp*1.8;}
  else ranks=g==='gun'?1:n<=8?1:n<=40?2:3;
  cols=cols||Math.ceil(n/ranks);
  for(let i=0;i<n;i++){const r=(i/cols)|0,c=i%cols,inRow=Math.min(cols,n-r*cols);let lat=(c-(inRow-1)/2)*s,fw=-r*s*depth;
    if(shift&&r%2)lat+=s*.5*(inRow===cols?1:0);
    if(shape==='loose'){const h=Math.sin(i*12.9898+g.length*78.233)*43758.5453;lat+=(h-Math.floor(h)-.5)*s*.3;fw+=(Math.cos(i*7.1)*.5)*s*.25;}
    out.push([fw,lat]);}
  return out;}
slotOffsets=function(g,n){return fmOffsets(B&&B.form&&B.form[g]?fmShape(g):'loose',g,n);};
// Stable slot ownership: men keep their slot; when a man falls the rearmost
// soldier steps into the nearest gap instead of the whole block shuffling.
{const old=computeSlots;computeSlots=function(){old.apply(this,arguments);if(!B||!B.slots)return;
  for(const g of TROOP_ORDER){const sl=B.slots[g];if(!sl||!sl.length)continue;const us=groupUnits(g),n=sl.length,taken=new Array(n).fill(null),loose=[];
    for(const u of us){const k=u._fs;if(k!=null&&k<n&&!taken[k])taken[k]=u;else loose.push(u);}
    if(loose.length){const free=[];for(let i=0;i<n;i++)if(!taken[i])free.push(i);
      for(const u of loose){let bi=0,bd=1e18;for(let j=0;j<free.length;j++){const s=sl[free[j]],d=(s.x-u.x)**2+(s.y-u.y)**2+free[j]*.01;if(d<bd){bd=d;bi=j;}}const k=free.splice(bi,1)[0];if(k==null)continue;u._fs=k;taken[k]=u;}}
    for(const u of us)u.gi=u._fs;FORM_OF[g]=B.form[g]?fmShape(g):FORM_OF[g];
    const t=B.t||0;for(let i=0;i<n;i++){const s=sl[i];s.x+=Math.sin(t*.7+i*2.3)*.6;s.y+=Math.cos(t*.6+i*1.7)*.6;}}};}
// Keep men in their slots while fighting: hold-formation soldiers do not
// drift far from the line; per-unit move orders hand back to the block.
function fmResetMotion(u){u.fmPath=null;u.fmLast=null;u.fmStall=0;u.fmEnemy=null;u.fmSeek=0;u.fmContact=null;u.fmYieldAt=0;}
function fmEngage(u,dt){
  const order=u.ord;if(!order?.fm||!['move','hold'].includes(order.type)||u.def.range||u.kind!=='troop')return false;
  const rally=u.fmRally||{x:order.x,y:order.y,f:order.f};u.fmRally=rally;
  u.fmSeek=(u.fmSeek||0)-dt;let target=u.fmEnemy;
  if(!alive(target)||target.rout||u.fmContact&&Math.hypot(target.x-u.fmContact.x,target.y-u.fmContact.y)>240)target=null;
  if(u.fmSeek<=0){u.fmSeek=.3;let score=Infinity;query(u.x,u.y,160,e=>{if(e.team!==1||e.dead||e.rout)return;const load=B.units.filter(a=>a.team===0&&!a.dead&&a.fmEnemy===e).length,value=Math.hypot(e.x-u.x,e.y-u.y)+load*18;if(value<score){score=value;target=e;}});}
  if(target&&target!==u.fmEnemy)u.fmContact={x:u.x,y:u.y};u.fmEnemy=target;if(!target){u.fmPhase='reform';return false;}
  u.fmPhase='engage';u.tgt=target;u.braced=false;const speed=u.def.spd*(B.buff.cry>0?1.3:1);
  if(inReach(u,target)){u.face=angTo(u,target);moveUnit(u,0,0,dt);if(u.cd<=0){meleeHit(u,target);u.cd=u.def.cd*rnd(.9,1.1);}return true;}
  if(u.def.charge){cavCharge(u,target,dt,speed);return true;}
  const peers=B.units.filter(a=>a.team===0&&!a.dead&&a.fmEnemy===target).sort((a,b)=>a.id-b.id),i=peers.indexOf(u),radius=target.r+u.r+8,slots=Math.max(6,Math.floor(TAU*radius/22)),angle=Math.atan2(rally.y-target.y,rally.x-target.x)+(i%2?1:-1)*Math.ceil(i/2)*TAU/slots;
  const r=radius+Math.floor(i/slots)*20;goTo(u,target.x+Math.cos(angle)*r,target.y+Math.sin(angle)*r,speed,dt,4);return true;
}
// Find a short walking route around comrades already standing in their ranks.
function fmReformPath(u,goal){
 const step=8,pad=96,x0=Math.min(u.x,goal.x)-pad,y0=Math.min(u.y,goal.y)-pad,W=Math.ceil((Math.abs(u.x-goal.x)+pad*2)/step)+1,H=Math.ceil((Math.abs(u.y-goal.y)+pad*2)/step)+1;
 const fixed=B.units.filter(a=>a!==u&&a.team===0&&!a.dead&&!a.inVeh&&!a.cart&&(!a.ord||a.ord.type==='hold')&&Math.hypot(a.x-goal.x,a.y-goal.y)<240),pos=i=>i===end?{x:goal.x,y:goal.y}:({x:x0+i%W*step,y:y0+Math.floor(i/W)*step}),cell=(x,y)=>Math.round((y-y0)/step)*W+Math.round((x-x0)/step),free=i=>{if(i<0||i>=W*H)return false;const p=pos(i);return !blockedPx(p.x,p.y,u.r,0)&&!fixed.some(a=>Math.hypot(p.x-a.x,p.y-a.y)<u.r+a.r);};
 const start=cell(u.x,u.y),end=cell(goal.x,goal.y),open=[start],seen=new Set(),cost=new Map([[start,0]]),prev=new Map();
 if(!free(end))return null;let searched=0;while(open.length&&searched++<800){let best=0,score=Infinity;for(let j=0;j<open.length;j++){const p=pos(open[j]),v=cost.get(open[j])+Math.hypot(p.x-goal.x,p.y-goal.y);if(v<score){score=v;best=j;}}
  const at=open.splice(best,1)[0];if(at===end){const path=[];for(let i=at;i!==start;i=prev.get(i))path.unshift(pos(i));path.push({x:goal.x,y:goal.y});return path;}seen.add(at);
  for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const x=at%W+dx,y=Math.floor(at/W)+dy,to=y*W+x;if(x<0||x>=W||y<0||y>=H||seen.has(to)||!free(to)||dx&&dy&&(!free(at+dx)||!free(at+dy*W)))continue;const n=cost.get(at)+step*Math.hypot(dx,dy);if(n>=(cost.get(to)??Infinity))continue;cost.set(to,n);prev.set(to,at);if(!open.includes(to))open.push(to);}
 }return null;
}
function fmReformStep(u,dt){
 const o=u.ord;if(!o?.fm||o.type!=='move')return false;const distance=Math.hypot(o.x-u.x,o.y-u.y);if(distance>140){u.fmStall=0;u.fmLast={x:u.x,y:u.y};return false;}
 const moved=u.fmLast?Math.hypot(u.x-u.fmLast.x,u.y-u.fmLast.y):99;u.fmLast={x:u.x,y:u.y};u.fmStall=moved<dt*4?(u.fmStall||0)+dt:0;
 if(u.fmPath&&u.fmStall>.8){u.fmPath=null;u.fmStall=.7;}
 if(!u.fmPath&&u.fmStall>.6){u.fmPath=fmReformPath(u,o);u.fmStall=0;
  if(!u.fmPath&&B.t>(u.fmYieldAt||0)&&!B.units.some(a=>a.team===1&&!a.dead&&!a.rout&&Math.hypot(a.x-o.x,a.y-o.y)<160)){u.fmYieldAt=B.t+3;
   for(const a of B.units)if(a!==u&&a.team===0&&a.kind==='troop'&&!a.dead&&(!a.ord||a.ord.type==='hold')&&Math.hypot(a.x-o.x,a.y-o.y)<70){const d=Math.hypot(a.x-o.x,a.y-o.y)||1,x=a.x+(a.x-o.x)/d*24,y=a.y+(a.y-o.y)/d*24;if(!blockedPx(x,y,a.r,0))a.ord={type:'fmYield',x,y,until:B.t+3,resume:a.ord};}
  }
 }
 if(!u.fmPath?.length)return false;while(u.fmPath.length&&Math.hypot(u.x-u.fmPath[0].x,u.y-u.fmPath[0].y)<6)u.fmPath.shift();
 if(!u.fmPath.length){u.fmPath=null;return false;}const p=u.fmPath[0];goTo(u,p.x,p.y,u.def.spd,dt,3);return true;
}
{const old=troopOrder;troopOrder=function(u,dt){
  if(u.ord?.type==='fmYield'){const o=u.ord;if(B.t<o.until){u.braced=false;goTo(u,o.x,o.y,u.def.spd,dt,4);return true;}u.ord=o.resume;}
  if(u.fmReturn&&u.ord?.type==='attack'&&(!alive(u.ord.tgt)||u.ord.tgt.rout)){u.ord={type:'move',...u.fmReturn,fm:1};u.fmRally={...u.fmReturn};u.fmReturn=null;}
  const fm=u.ord?.fm,whole=u.ord?.fmWhole;if(fmEngage(u,dt)){u.fmPath=null;return true;}if(fmReformStep(u,dt))return true;
  const r=old.apply(this,arguments);if(fm&&u.kind==='troop'&&u.ord?.type==='hold'){u.ord=whole===false?{type:'hold',...u.fmRally}:null;u.fmEnemy=null;u.fmPhase='formed';}return r;
};}
{const old=updTroop;updTroop=function(u,dt){
  if(u.ord&&u.ord.fm&&u.ord.type==='tacticalAdvance'&&Math.hypot(u.ord.x-u.x,u.ord.y-u.y)<10)u.ord=null;
  old.apply(this,arguments);
  if(u.dead||u.ord||u.rout||u.charging>0)return;const o=B.orders[u.type];if(!o||o.type!=='hold'||!B.form[u.type]||u.type==='cav')return;
  const s=(B.slots[u.type]||[])[u.gi];if(!s)return;const d=Math.hypot(s.x-u.x,s.y-u.y),L=u.type==='militia'?24:u.def.range?12:16;
  if(d>L){const k=Math.min(1,dt*6)*(d-L)/d;const nx=u.x+(s.x-u.x)*k,ny=u.y+(s.y-u.y)*k;if(!blockedPx(nx,ny,6,0)){u.x=nx;u.y=ny;}}};}
// Internal formation effects (never shown as numbers).
function fmMod(t,src,o){const sl=(B.slots[t.type]||[])[t.gi];if(!sl)return 1;const shape=B.form[t.type]?fmShape(t.type):'loose',kind=o&&o.kind,missile=kind&&kind!=='melee';let m=1;
  if(Math.hypot(sl.x-t.x,sl.y-t.y)<14&&shape!=='loose')m*=.92;
  if(shape==='loose')m*=missile?.85:1.1;
  if(src&&!missile&&(shape==='line'||shape==='stagger')){const a=Math.atan2(src.y-t.y,src.x-t.x),df=Math.abs(angDiff(sl.f,a));if(df>Math.PI*.55)m*=1.1;}
  const st=B.fmStakes;if(st&&src&&src.def&&src.def.mounted&&Math.abs(t.x-(st.x0+st.x1)/2)<(st.x1-st.x0)/2+20&&t.y>st.y-6&&t.y<st.y+90)m*=.7;
  return m;}
{const old=damage;damage=function(t,amt,src,o){if(B&&t&&t.team===0&&t.kind==='troop'&&!t.dead&&B.form&&B.slots&&typeof amt==='number'&&amt>0)amt*=fmMod(t,src,o);return old.call(this,t,amt,src,o);};}
// Right-click / tactical moves keep each company in its own tight block.
function fmBlock(g,n,x,y,f){const cf=Math.cos(f),sf=Math.sin(f);return fmOffsets(fmShape(g),g,n).map(p=>({x:x+cf*p[0]-sf*p[1],y:y+sf*p[0]+cf*p[1]}));}
function fmWidth(g,n){const o=fmOffsets(fmShape(g),g,n);let a=0;for(const p of o)a=Math.max(a,Math.abs(p[1]));return a*2+(FM.SP[g]||20);}
function fmDepth(g,n){const o=fmOffsets(fmShape(g),g,n);let a=0;for(const p of o)a=Math.max(a,-p[0]);return a+(FM.SP[g]||20);}
function fmFree(x,y,used){const ok=(px,py)=>!blockedPx(px,py,9,0)&&!(used&&used.some(o=>Math.abs(o.x-px)<18&&Math.abs(o.y-py)<18&&Math.hypot(o.x-px,o.y-py)<18));let q=null;if(ok(x,y))q={x,y};else for(let r=6;r<160&&!q;r+=6)for(let a=0;a<6.28;a+=.45){const px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;if(ok(px,py)){q={x:px,y:py};break;}}q=q||{x,y};if(used)used.push(q);return q;}
{const old=cmdMove;cmdMove=function(units,x,y,quiet){if(!units||!units.length)return;const troops=units.filter(u=>u.kind==='troop'&&u.team===0&&TROOP_ORDER.includes(u.type));if(!troops.length)return old.apply(this,arguments);
  const others=units.filter(u=>!troops.includes(u));const cx=troops.reduce((n,u)=>n+u.x,0)/troops.length,cy=troops.reduce((n,u)=>n+u.y,0)/troops.length,f=Math.hypot(x-cx,y-cy)>20?Math.atan2(y-cy,x-cx):(troops[0].face??-Math.PI/2);
  const by={};for(const u of troops)(by[u.type]||(by[u.type]=[])).push(u);const rows=[['militia','spear','shield'],['fire','xbow','archer'],['gun']],cf=Math.cos(f),sf=Math.sin(f);let back=0;
  const place=(g,lat,bk)=>{const us=by[g].sort((a,b)=>(a._fs??a.id)-(b._fs??b.id)),ax=x-cf*bk-sf*lat,ay=y-sf*bk+cf*lat,whole=us.length===groupUnits(g).length,pts=fmBlock(g,us.length,ax,ay,f);
    if(whole){B.form[g]=true;B.orders[g]={type:'hold',x:ax,y:ay,f};}
    us.forEach((u,i)=>{fmResetMotion(u);if(whole){u._fs=i;u.gi=i;}const p=fmFree(pts[i].x,pts[i].y);u.ord={type:'move',x:p.x,y:p.y,f,rankOrder:true,fm:1,fmWhole:whole};u.fmRally={x:p.x,y:p.y,f};u.fmReturn=null;u.fmEnemy=null;u.fmPhase='march';u.tgt=null;});};
  for(const row of rows){const gs=row.filter(g=>by[g]);if(!gs.length)continue;const ws=gs.map(g=>fmWidth(g,by[g].length)+12);let off=-ws.reduce((a,b)=>a+b,0)/2;gs.forEach((g,i)=>{place(g,off+ws[i]/2,back);off+=ws[i];});back+=Math.max(...gs.map(g=>fmDepth(g,by[g].length)))+10;}
  if(by.cav){const w=Math.max(120,...['militia','spear','shield'].filter(g=>by[g]).map(g=>fmWidth(g,by[g].length)));place('cav',w*.5+fmWidth('cav',by.cav.length)*.5+30,0);}
  if(others.length)old.call(this,others,x-cf*(back+30),y-sf*(back+30),true);
  if(!quiet){B.clickFx.push({x,y,t:0,c:'#7dff9a'});sfx('order');}if(B.tut&&!B.tut.done)B.tut.moved=1;B.stats.cmds=(B.stats.cmds||0)+1;};}
{const old=cmdAttack;cmdAttack=function(units,...args){const rally=new Map(units.map(u=>[u,u.fmRally||{x:u.x,y:u.y,f:u.face}])),r=old(units,...args);for(const u of units)if(u.kind==='troop'&&u.ord?.type==='attack'){fmResetMotion(u);u.fmReturn={...rally.get(u)};}return r;};}
{const old=issueOrder;issueOrder=function(type,...args){const groups=args[3]||[...B.sel],r=old(type,...args);if(type==='charge'||type==='line'){
  for(const g of groups)if(B.orders[g])B.orders[g].type='hold';computeSlots();
  for(const g of groups)for(const u of groupUnits(g)){const s=B.slots[g]?.[u.gi];if(!s)continue;fmResetMotion(u);u.fmRally={x:s.x,y:s.y,f:s.f};u.fmReturn=null;u.fmEnemy=null;u.fmPhase='march';u.ord={type:'move',...u.fmRally,fm:1,fmWhole:true};}
 }return r;};}
{const old=cmdHalt;cmdHalt=function(units){for(const u of units){fmResetMotion(u);u.fmReturn=null;}return old(units);};}
// Skirmishes start with every company in formation.
{const old=beginSkirm;beginSkirm=function(){const r=old.apply(this,arguments);if(B&&B.form){B.fm=B.fm||{};for(const g of TROOP_ORDER)if(groupUnits(g).length)B.form[g]=true;}return r;};}
// ------------------------------------------------------------ deployment
function fmGroups(){return TROOP_ORDER.filter(g=>groupUnits(g).length);}
function fmKey(){const q=typeof SK_SNAP!=='undefined'&&SK_SNAP&&SK_SNAP.q||B.skirm&&B.skirm.q||{};return String(q.army??('terr:'+(q.terr||B.skirm?.terr||'x')));}
function fmLayout(preset){B.fm=B.fm||{};const gs=fmGroups(),L={},have=g=>gs.includes(g),N=g=>groupUnits(g).length,up=-Math.PI/2;FMD.stakes=null;
  const row=(list,dy,face=up)=>{const xs=list.filter(have);const ws=xs.map(g=>fmWidth(g,N(g))+16);let off=-ws.reduce((a,b)=>a+b,0)/2;xs.forEach((g,i)=>{L[g]={dx:off+ws[i]/2,dy,f:face};off+=ws[i];});return ws.reduce((a,b)=>a+b,0);};
  if(preset==='crescent'){B.fm.spear='column';B.fm.militia='line';B.fm.shield='line';B.fm.xbow='stagger';B.fm.archer='stagger';B.fm.fire='line';B.fm.cav='wedge';B.fm.gun='line';
    if(have('spear'))L.spear={dx:0,dy:-150,f:up};const cw=have('spear')?fmWidth('spear',N('spear'))/2:40;
    if(have('militia'))L.militia={dx:-(cw+40+fmWidth('militia',N('militia'))/2),dy:-205,f:up+.38};
    if(have('shield'))L.shield={dx:cw+40+fmWidth('shield',N('shield'))/2,dy:-205,f:up-.38};
    row(['fire','xbow','archer'],-150+(have('spear')?fmDepth('spear',N('spear')):0)+14);
    if(have('cav'))L.cav={dx:330,dy:-235,f:up-.55};if(have('gun'))L.gun={dx:0,dy:-20,f:up};}
  else if(preset==='fort'){for(const g of ['spear','shield','militia'])B.fm[g]='line';B.fm.xbow='stagger';B.fm.archer='stagger';B.fm.fire='line';B.fm.cav='wedge';B.fm.gun='line';
    const w=row(['militia','spear','shield'],-175);const fd=Math.max(0,...['militia','spear','shield'].filter(have).map(g=>fmDepth(g,N(g))));
    row(['fire','xbow','archer'],-175+fd+14);const md=Math.max(0,...['fire','xbow','archer'].filter(have).map(g=>fmDepth(g,N(g))));if(have('gun'))L.gun={dx:0,dy:-175+fd+14+(md?md+12:0),f:up};if(have('cav'))L.cav={dx:Math.max(160,w/2)+40,dy:-60,f:up};
    FMD.stakes={dx0:-Math.max(w,140)/2-10,dx1:Math.max(w,140)/2+10,dy:-175-24};}
  else{B.fm.spear='column';B.fm.militia='line';B.fm.shield='line';B.fm.xbow='stagger';B.fm.archer='stagger';B.fm.fire='line';B.fm.cav='wedge';B.fm.gun='line';
    const w=row(['militia','spear','shield'],-190);const fd=Math.max(0,...['militia','spear','shield'].filter(have).map(g=>fmDepth(g,N(g))));
    const rd=row(['fire','xbow','archer'],-190+fd+12);const md=Math.max(0,...['fire','xbow','archer'].filter(have).map(g=>fmDepth(g,N(g))));if(have('gun'))L.gun={dx:0,dy:-190+fd+12+(md?md+12:0),f:up};if(have('cav'))L.cav={dx:Math.max(150,w/2)+fmWidth('cav',N('cav'))/2+30,dy:-170,f:up};}
  for(const g of gs)if(!L[g])L[g]={dx:0,dy:-60,f:up};return L;}
function fmAutoPreset(){const foes=B.units.filter(u=>u.team===1&&!u.dead),cav=foes.filter(u=>u.def.mounted).length;return techOn('stakes')&&cav>=foes.length*.2?'fort':'wall';}
function fmClampZone(p){const z=FMD.zone;p.dx=clamp(p.dx,z.x0-FMD.base.x,z.x1-FMD.base.x);p.dy=clamp(p.dy,z.y0-FMD.base.y,z.y1-FMD.base.y);return p;}
function fmFit(g,p){const z=FMD.zone,b=FMD.base,pts=fmBlock(g,groupUnits(g).length,b.x+p.dx,b.y+p.dy,p.f),m=12;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const q of pts){x0=Math.min(x0,q.x);x1=Math.max(x1,q.x);y0=Math.min(y0,q.y);y1=Math.max(y1,q.y);}
  if(x0<z.x0+m)p.dx+=z.x0+m-x0;else if(x1>z.x1-m)p.dx-=x1-(z.x1-m);if(y0<z.y0+m)p.dy+=z.y0+m-y0;else if(y1>z.y1-m)p.dy-=y1-(z.y1-m);return p;}
function fmPlace(){if(!FMD)return;const b=FMD.base;for(const g of fmGroups()){const p=fmFit(g,fmClampZone(FMD.pos[g]||(FMD.pos[g]={dx:0,dy:-60,f:-Math.PI/2})));B.form[g]=true;B.orders[g]={type:'hold',x:b.x+p.dx,y:b.y+p.dy,f:p.f};for(const u of groupUnits(g)){u.ord=null;u.tgt=null;}}
  computeSlots();const used=B.units.filter(u=>u.team===0&&!u.dead&&u.kind!=='troop'&&selectable(u)).map(u=>({x:u.x,y:u.y}));for(const g of fmGroups()){const sl=B.slots[g]||[];for(const u of groupUnits(g)){const s=sl[u.gi];if(!s)continue;const q=fmFree(s.x,s.y,used);u.x=q.x;u.y=q.y;u.face=s.f;if(u.vx!=null){u.vx=0;u.vy=0;}}}
  B.fmStakes=FMD.stakes?{x0:b.x+FMD.stakes.dx0,x1:b.x+FMD.stakes.dx1,y:b.y+FMD.stakes.dy}:null;if(typeof rebuildHash==='function')rebuildHash();}
// Companies never stand inside each other: others step aside from the one just placed.
function fmResolve(fixed){if(!FMD)return;const b=FMD.base,gs=fmGroups().sort((a,c)=>(a===fixed?-1:c===fixed?1:0)),placed=[];
  for(const g of gs){const p=FMD.pos[g];if(!p)continue;const n=groupUnits(g).length,sp=FM.SP[g]||20;
    for(let it=0;it<80;it++){const pts=fmBlock(g,n,b.x+p.dx,b.y+p.dy,p.f);let cx=0,cy=0,k=0;for(const q of pts)for(const o of placed){if(Math.hypot(q.x-o.x,q.y-o.y)<(sp+o.sp)*.5+2){cx+=o.x;cy+=o.y;k++;}}
      if(!k){placed.push(...pts.map(q=>({x:q.x,y:q.y,sp})));break;}
      const ax=b.x+p.dx,ay=b.y+p.dy;let vx=ax-cx/k,vy=ay-cy/k;const L=Math.hypot(vx,vy)||1;if(L<2){vx=0;vy=1;}p.dx+=vx/L*10;p.dy+=vy/L*10;fmFit(g,fmClampZone(p));if(it===79)placed.push(...pts.map(q=>({x:q.x,y:q.y,sp})));}}}
function fmPreset(name){if(!FMD)return false;if(name==='fort'&&!techOn('stakes'))return false;const real=name==='auto'?fmAutoPreset():name;FMD.preset=name;FMD.pos=fmLayout(real);fmResolve();fmPlace();fmPaint();return true;}
function fmSetShape(g,shape){if(!FMD||!FM.SH.includes(shape))return false;B.fm[g]=shape;fmResolve(g);fmPlace();fmPaint();return true;}
function fmTurn(g,da){if(!FMD||!FMD.pos[g])return false;FMD.pos[g].f+=da;fmResolve(g);fmPlace();fmPaint();return true;}
function fmMoveGroup(g,x,y){if(!FMD||!FMD.pos[g])return false;FMD.pos[g].dx=x-FMD.base.x;FMD.pos[g].dy=y-FMD.base.y;fmPlace();return true;}
function fmSave(){if(!FMD||!CG)return;CG.fmDep=CG.fmDep||{};const p={},s={};for(const g of fmGroups()){const v=FMD.pos[g];if(v)p[g]=[Math.round(v.dx),Math.round(v.dy),+v.f.toFixed(3)];s[g]=fmShape(g);}CG.fmDep[FMD.key]={p,s,pr:FMD.preset||'',st:FMD.stakes?1:0,t:Date.now()};}
function fmStart(){if(!FMD)return false;fmSave();try{saveGame();}catch(e){}const ok=tacticalResume();fmEnd();if(ok){say('列阵迎敌！','Hold formation. Advance!',1.6);sfx('drum');}return ok;}
function fmEnd(){FMD=null;document.getElementById('fmDeploy')?.remove();document.body.classList.remove('fm-dep');}
function fmBegin(){const s=B.tactics;const base=B.skirm&&B.skirm.mode==='def'&&B.key?{x:B.key.x,y:B.key.y+100}:B.frontier&&B.frontier.extraction||{x:B.W*TS/2,y:B.H*TS-300};const Wp=B.W*TS,Hp=B.H*TS;
  FMD={base:{x:base.x,y:base.y},zone:{x0:Math.max(60,base.x-420),x1:Math.min(Wp-60,base.x+420),y0:Math.max(60,base.y-320),y1:Math.min(Hp-60,base.y+120)},key:fmKey(),B,pos:{},drag:null,sel:null,preset:'',stakes:null};B.fm=B.fm||{};
  const mem=CG&&CG.fmDep&&CG.fmDep[FMD.key];
  if(mem&&mem.p&&fmGroups().some(g=>mem.p[g])){FMD.pos=fmLayout(mem.pr&&mem.pr!=='auto'&&(mem.pr!=='fort'||techOn('stakes'))?mem.pr:'wall');for(const g of fmGroups()){if(mem.s&&FM.SH.includes(mem.s[g]))B.fm[g]=mem.s[g];const v=mem.p[g];if(v)FMD.pos[g]={dx:v[0],dy:v[1],f:v[2]};}FMD.preset=mem.pr||'';FMD.remembered=true;if(!(mem.st&&techOn('stakes')))FMD.stakes=null;fmPlace();}
  else fmPreset('auto');
  if(innerWidth<700){CAM.z=.55;camFocus(FMD.base.x,FMD.base.y-40,true);}else camFocus(FMD.base.x,FMD.base.y-110,true);
  fmPaint();}
{const old=tacticalInit;tacticalInit=function(q){const r=old.apply(this,arguments);fmEnd();if(B&&B.tactics&&B.tactics.regular&&B.tactics.deploying&&fmGroups().length)fmBegin();return r;};}
{const old=tacticalResume;tacticalResume=function(){const r=old.apply(this,arguments);if(r&&FMD){fmSave();fmEnd();}return r;};}
// Old plan buttons still work; they just reset the formation layout.
{const old=tacticalDeploy;tacticalDeploy=function(plan){const r=old.apply(this,arguments);if(r&&FMD&&FMD.B===B){const L={line:'wall',left:'crescent',right:'crescent'}[plan]||'wall';FMD.preset=L;FMD.pos=fmLayout(L);fmResolve();fmPlace();fmPaint();}return r;};}
// ------------------------------------------------------------ deploy panel
function fmPaint(){if(!FMD||MODE!=='battle'){document.getElementById('fmDeploy')?.remove();return;}let el=document.getElementById('fmDeploy');
  if(!el){el=document.createElement('aside');el.id='fmDeploy';el.className='sw-card';el.setAttribute('aria-label',Tz('布阵','Deploy your companies'));for(const ev of ['mousedown','mouseup','click','dblclick','contextmenu','wheel','pointerdown','touchstart'])el.addEventListener(ev,e=>e.stopPropagation());document.body.appendChild(el);document.body.classList.add('fm-dep');
    el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;sfx('click');
      if(d.pre)fmPreset(d.pre);else if(d.shape)fmSetShape(d.g,d.shape);else if(d.turn)fmTurn(d.g,+d.turn);else if(d.sel){FMD.sel=d.sel;fmPaint();}else if(b.id==='fmStart')fmStart();});}
  const stakes=techOn('stakes'),gs=fmGroups();
  let h='<div class="fm-head"><b>'+Tz('布阵','Deploy')+'</b><span>'+Tz('拖动部队旗帜到金框内，选阵形与朝向。','Drag a company inside the gold zone. Pick its formation and facing.')+(FMD.remembered?' <i>'+Tz('沿用上次布阵','Last deployment restored')+'</i>':'')+'</span></div>';
  h+='<div class="fm-pre">'+['wall','crescent','fort','auto'].map(k=>'<button type="button" class="tb-button'+(FMD.preset===k?' on':'')+'" data-pre="'+k+'"'+(k==='fort'&&!stakes?' disabled title="'+Tz('需研究拒马','Research Stakes first')+'"':'')+'>'+'<span class="fm-l">'+(k==='auto'?Tz('自动布阵','Auto-deploy'):Tz(FM.PRE[k][0],FM.PRE[k][1]))+'</span><span class="fm-s">'+Tz(...FM.PS[k])+'</span>'+'</button>').join('')+'</div><div class="fm-gs">';
  if(!FMD.sel||!gs.includes(FMD.sel))FMD.sel=gs[0];
  h+='<div class="fm-chips">'+gs.map(g=>'<button type="button" class="tb-button'+(FMD.sel===g?' on':'')+'" data-sel="'+g+'">'+Tz(UNITS[g].zh,UNITS[g].en)+' ×'+groupUnits(g).length+'</button>').join('')+'</div>';
  for(const g of gs){const sh=fmShape(g),n=groupUnits(g).length;h+='<div class="fm-g'+(FMD.sel===g?' on':'')+'" data-fmg="'+g+'"><button type="button" class="fm-gn" data-sel="'+g+'">'+Tz(UNITS[g].zh,UNITS[g].en)+' <small>×'+n+'</small></button><span class="fm-sh">'+FM.SH.map(k=>'<button type="button" class="tb-button'+(sh===k?' on':'')+'" data-g="'+g+'" data-shape="'+k+'" title="'+Tz(FM.NM[k][0],FM.NM[k][1])+'" aria-label="'+Tz(FM.NM[k][0],FM.NM[k][1])+'">'+FM.IC[k]+'</button>').join('')+'</span><span class="fm-tn"><button type="button" class="tb-button" data-g="'+g+'" data-turn="-0.3927" aria-label="'+Tz('左转','Turn left')+'">⟲</button><button type="button" class="tb-button" data-g="'+g+'" data-turn="0.3927" aria-label="'+Tz('右转','Turn right')+'">⟳</button></span><em>'+Tz(FM.NM[sh][0],FM.NM[sh][1])+'</em></div>';}
  h+='</div><button type="button" id="fmStart" class="tb-button fm-go">'+Tz('开战 ▶','Start battle ▶')+'</button>';el.innerHTML=h;}
// Drag companies on the battlefield (mouse and touch).
function fmHit(wx,wy){let best=null,bd=1e9;for(const g of fmGroups()){for(const s of B.slots[g]||[]){const d=Math.hypot(s.x-wx,s.y-wy);if(d<bd){bd=d;best=g;}}const o=B.orders[g];if(o){const d=Math.hypot(o.x-wx,o.y-wy-26);if(d<bd){bd=d;best=g;}}}return bd<(RTS&&RTS.touch?34:24)/Math.max(.5,CAM.z)*1.0+6?best:null;}
addEventListener('pointerdown',e=>{if(!FMD||MODE!=='battle'||e.target!==cv||(e.button||0)!==0)return;const w=s2w(e.clientX,e.clientY),g=fmHit(w.x,w.y);if(!g)return;const o=B.orders[g];FMD.drag={g,ox:o.x-w.x,oy:o.y-w.y,id:e.pointerId,moved:0,sx:e.clientX,sy:e.clientY};FMD.sel=g;FMD.block=performance.now()+400;e.preventDefault();e.stopImmediatePropagation();try{cv.setPointerCapture(e.pointerId);}catch(_){}},true);
addEventListener('pointermove',e=>{const d=FMD&&FMD.drag;if(!d||e.pointerId!==d.id)return;const w=s2w(e.clientX,e.clientY);if(Math.hypot(e.clientX-d.sx,e.clientY-d.sy)>4)d.moved=1;fmMoveGroup(d.g,w.x+d.ox,w.y+d.oy);e.preventDefault();e.stopImmediatePropagation();},true);
for(const ev of ['pointerup','pointercancel'])addEventListener(ev,e=>{const d=FMD&&FMD.drag;if(!d||e.pointerId!==d.id)return;FMD.drag=null;FMD.block=performance.now()+400;fmResolve(d.g);fmPlace();fmSave();fmPaint();if(d.moved)sfx('order');e.stopImmediatePropagation();},true);
for(const ev of ['mousedown','mouseup','touchstart','touchmove','touchend','click','contextmenu'])addEventListener(ev,e=>{if(FMD&&(FMD.drag||FMD.block>performance.now())&&e.target===cv){e.stopImmediatePropagation();if(ev!=='touchstart')e.preventDefault();}},{capture:true,passive:false});
// Draw the zone, company outlines, banners, facings and stakes.
function fmDrawStakes(){const st=B.fmStakes;if(!st)return;ctx.save();ctx.strokeStyle='#6b4a26';ctx.lineWidth=2.4;ctx.lineCap='round';for(let x=st.x0;x<=st.x1;x+=14){ctx.beginPath();ctx.moveTo(x-5,st.y+5);ctx.lineTo(x+4,st.y-7);ctx.moveTo(x+5,st.y+5);ctx.lineTo(x-4,st.y-7);ctx.stroke();}ctx.strokeStyle='#c9a46a';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(st.x0,st.y+3);ctx.lineTo(st.x1,st.y+3);ctx.stroke();ctx.restore();}
{const old=drawOrders;drawOrders=function(){if(B)fmDrawStakes();if(!FMD)return old.apply(this,arguments);const z=FMD.zone;ctx.save();
  ctx.fillStyle='rgba(255,214,110,.07)';ctx.fillRect(z.x0,z.y0,z.x1-z.x0,z.y1-z.y0);ctx.setLineDash([12,8]);ctx.lineDashOffset=-B.t*10-performance.now()/90;ctx.strokeStyle='rgba(255,214,110,.85)';ctx.lineWidth=2.5/Math.max(.5,CAM.z);ctx.strokeRect(z.x0,z.y0,z.x1-z.x0,z.y1-z.y0);ctx.setLineDash([]);
  ctx.font='bold 12px sans-serif';ctx.textAlign='left';ctx.fillStyle='#ffe2a0';ctx.strokeStyle='#000';ctx.lineWidth=3;const zl=Tz('布阵区','DEPLOYMENT ZONE');ctx.strokeText(zl,z.x0+8,z.y0+16);ctx.fillText(zl,z.x0+8,z.y0+16);
  for(const g of fmGroups()){const o=B.orders[g],sl=B.slots[g]||[];if(!o||!sl.length)continue;const on=FMD.sel===g||(FMD.drag&&FMD.drag.g===g),cf=Math.cos(o.f),sf=Math.sin(o.f);
    let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const s of sl){const dx=s.x-o.x,dy=s.y-o.y,fw=dx*cf+dy*sf,lt=-dx*sf+dy*cf;a0=Math.min(a0,fw);a1=Math.max(a1,fw);b0=Math.min(b0,lt);b1=Math.max(b1,lt);}
    const m=12;ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.f);ctx.fillStyle=on?'rgba(255,220,120,.18)':'rgba(120,200,255,.10)';ctx.strokeStyle=on?'rgba(255,230,140,.95)':'rgba(170,220,255,.7)';ctx.lineWidth=on?2.2:1.4;ctx.beginPath();ctx.rect(a0-m,b0-m,a1-a0+m*2,b1-b0+m*2);ctx.fill();ctx.stroke();
    ctx.fillStyle=on?'#ffe08a':'#bfe3ff';ctx.beginPath();ctx.moveTo(a1+m+16,0);ctx.lineTo(a1+m+4,-8);ctx.lineTo(a1+m+4,8);ctx.closePath();ctx.fill();ctx.restore();
    drawFlag(o.x+(-sf)*0,o.y-26,on?'#d6a12a':'#3f78b5',Tz(UNITS[g].zh[0],UNITS[g].en[0]),1);
    const lb=Tz(UNITS[g].zh,UNITS[g].en)+' · '+Tz(FM.NM[fmShape(g)][0],FM.NM[fmShape(g)][1]);ctx.textAlign='center';ctx.font='bold 11px sans-serif';ctx.strokeStyle='#000';ctx.lineWidth=3;ctx.strokeText(lb,o.x,o.y-40);ctx.fillStyle='#fff0c0';ctx.fillText(lb,o.x,o.y-40);}
  ctx.restore();};}
{const st=document.createElement('style');st.textContent=`
#fmDeploy{position:fixed;z-index:56;left:12px;top:168px;width:300px;max-height:calc(100vh - 330px);overflow:auto;box-sizing:border-box;padding:10px 12px;background:linear-gradient(145deg,rgba(25,45,38,.97),rgba(14,29,25,.97));border:1px solid #a18b56;border-radius:7px;box-shadow:0 8px 24px rgba(0,0,0,.45);gap:8px}
#fmDeploy .fm-head{display:flex;flex-direction:column;gap:3px}#fmDeploy .fm-head b{color:#e4cb90;font-size:13px;letter-spacing:1px}#fmDeploy .fm-head span{color:#cfdcc8;font-size:11.5px;line-height:1.35}#fmDeploy .fm-head i{color:#9fd39a;font-style:normal}
#fmDeploy .fm-pre{display:grid;grid-template-columns:1fr 1fr;gap:5px}#fmDeploy .fm-pre .tb-button{font-size:11px;padding:5px 6px;line-height:1.2}
#fmDeploy .tb-button.on{background:#8a713c;border-color:#e6cd8f;color:#fff6d7}#fmDeploy .tb-button[disabled]{opacity:.4;cursor:default}
#fmDeploy .fm-gs{display:flex;flex-direction:column;gap:5px}#fmDeploy .fm-g{display:grid;grid-template-columns:1fr auto;gap:3px 6px;align-items:center;padding:5px 6px;border:1px solid rgba(161,139,86,.35);border-radius:5px;background:rgba(0,0,0,.18)}
#fmDeploy .fm-g.on{border-color:#e6c46f;background:rgba(199,154,60,.16)}#fmDeploy .fm-gn{grid-column:1;background:none;border:0;color:#f0e2bd;font:bold 12px sans-serif;text-align:left;padding:2px 0;cursor:pointer}#fmDeploy .fm-gn small{color:#b6cfb2;font-weight:normal}
#fmDeploy .fm-g em{grid-column:2;grid-row:1;color:#c8b98e;font-size:10.5px;font-style:normal;text-align:right}#fmDeploy .fm-sh{grid-column:1;display:flex;gap:3px}#fmDeploy .fm-tn{grid-column:2;display:flex;gap:3px;justify-content:flex-end}
#fmDeploy .fm-sh .tb-button,#fmDeploy .fm-tn .tb-button{min-width:30px;height:28px;padding:0 4px;font-size:13px}
#fmDeploy .fm-chips,#fmDeploy .fm-s{display:none}
#fmDeploy .fm-go{font-size:14px;padding:9px;background:linear-gradient(#d9ad4a,#a87c26);color:#1d1406;font-weight:bold;border-color:#f3dc98}
@media(max-width:700px){#fmDeploy{left:0;right:0;top:auto;bottom:0;width:auto;max-height:40vh;border-radius:10px 10px 0 0;padding:7px 9px calc(7px + env(safe-area-inset-bottom));gap:6px}
 #fmDeploy .fm-head{flex-direction:row;gap:8px;align-items:baseline}#fmDeploy .fm-head span{font-size:10.5px;line-height:1.25}#fmDeploy .fm-head i{display:none}
 #fmDeploy .fm-pre{grid-template-columns:repeat(4,1fr)}#fmDeploy .fm-pre .tb-button{font-size:11px;padding:4px 3px;min-height:34px}#fmDeploy .fm-l{display:none}#fmDeploy .fm-s{display:inline}
 #fmDeploy .fm-chips{display:flex;gap:4px;overflow-x:auto}#fmDeploy .fm-chips .tb-button{flex:1 0 auto;min-height:32px;font-size:11px;white-space:nowrap}
 #fmDeploy .fm-g{display:none;padding:4px 6px}#fmDeploy .fm-g.on{display:grid}#fmDeploy .fm-g .fm-gn,#fmDeploy .fm-g em{display:none}#fmDeploy .fm-sh,#fmDeploy .fm-tn{grid-row:1}
 body.fm-dep #companionSkills{display:none!important}
 #fmDeploy .fm-sh .tb-button,#fmDeploy .fm-tn .tb-button{min-width:32px;height:32px}#fmDeploy .fm-go{position:sticky;bottom:0}
 body.fm-dep #tacticalUI{display:none!important}}`;document.head.appendChild(st);}
setInterval(()=>{if(FMD&&(MODE!=='battle'||!B||!B.tactics||!B.tactics.deploying||B.over))fmEnd();},400);
window.__fm={FM,offsets:fmOffsets,shape:fmShape,preset:fmPreset,setShape:fmSetShape,turn:fmTurn,move:fmMoveGroup,start:fmStart,hit:fmHit,get D(){return FMD;},paint:fmPaint};
