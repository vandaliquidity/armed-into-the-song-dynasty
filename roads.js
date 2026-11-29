'use strict';
// t278 official roads. Off-road travel uses the raised terrain costs in map-tiles.js; a finished road
// divides that cost by RD.MUL (3×). The player surveys a path, pays silver, timber and stone, and
// the stretch is built tile by tile over the seasons. Raiders can tear up a road; it can be repaired.
// Old CL.links (and any already-paved tiles in a later save) migrate as finished roads, so existing
// marches and carriage runs do not suddenly stall. Enemies use the same roads.
const RD={V:'t278',MUL:3,WORK:4,UP:10,mode:0,path:[],drag:0,hover:-1,mask:null,ver:0,
  COST:{
    plain:{silver:8,timber:6,stone:2,work:1},
    steppe:{silver:8,timber:6,stone:2,work:1},
    desert:{silver:12,timber:8,stone:4,work:1},
    hill:{silver:14,timber:8,stone:8,work:2},
    pass:{silver:16,timber:8,stone:10,work:2},
    ford:{silver:16,timber:6,stone:10,work:2},
    bridge:{silver:16,timber:8,stone:12,work:2},
    river:{silver:40,timber:20,stone:30,work:3},
    town:{silver:0,timber:0,stone:0,work:0}}};
function rdState(){if(!CG)return null;if(!CG.rd){CG.rd={v:1,b:{},jobs:[],nid:1};rdMigrate();}rdSync();return CG.rd;}
function rdSync(){if(!CG||!tlEnsure())return;const N=TL.W*TL.H;if(!RD.mask||RD.mask.length!==N)RD.mask=new Uint8Array(N);else RD.mask.fill(0);
  const S=CG.rd;if(!S)return;for(const [k,v] of Object.entries(S.b||{})){const t=+k;if(t>=0&&t<N)RD.mask[t]=v;}
  for(const j of S.jobs||[])for(const t of j.p)if(t>=0&&t<N&&!RD.mask[t])RD.mask[t]=2;}
function rdOpen(t){if(t==null||!tlEnsure())return false;if(TL.ter[t]===TTW)return true;return !!(RD.mask&&RD.mask[t]===1);}
function rdKind(t){if(!tlEnsure())return 'plain';const k=tlTer(t).k;if(k==='river')return 'river';return k in RD.COST?k:'plain';}
function rdBaseCost(t){const c=RD.COST[rdKind(t)]||RD.COST.plain;if(RD.mask&&RD.mask[t]===3)return {silver:Math.ceil(c.silver/2),timber:Math.ceil(c.timber/2),stone:Math.ceil(c.stone/2),work:Math.max(1,Math.ceil(c.work/2))};return {...c};}
function rdBusy(t){return !!(CG&&CG.rd&&CG.rd.jobs&&CG.rd.jobs.some(j=>j.p.includes(t)));}
function rdTileCost(t){if(rdOpen(t)||rdBusy(t))return {silver:0,timber:0,stone:0,work:0};return rdBaseCost(t);}
function rdNeed(t){return rdBaseCost(t).work||1;}
function rdCanTile(t){if(t==null||!tlEnsure())return false;const ty=TL.ter[t];return ty!==TMT;}
function rdSum(tiles){const o={silver:0,timber:0,stone:0,work:0,n:0};for(const t of tiles){const c=rdTileCost(t);if(!c.work&&!c.silver&&!c.timber&&!c.stone)continue;o.n++;for(const k of ['silver','timber','stone','work'])o[k]+=c[k];}return o;}
function rdWorkTiles(tiles){return tiles.filter(t=>{const c=rdTileCost(t);return c.work||c.silver||c.timber||c.stone;});}
// construction paths may cross a river (a new bridge) but never a mountain core or an enemy town
function rdPath(s,g){tlEnsure();if(s==null||g==null)return null;if(s===g)return Object.assign([],{cost:0});if(!rdCanTile(g))return null;
  const blk=typeof snEnemyTiles==='function'?snEnemyTiles():new Set();
  const W=TL.W,G=TL.g,F=TL.from,ST=TL.stamp,gen=++TL.gen,gi=g%W,gj=(g-gi)/W;
  const h=t=>{const di=Math.abs(t%W-gi),dj=Math.abs(Math.floor(t/W)-gj);return Math.max(di,dj)+(Math.SQRT2-1)*Math.min(di,dj);};
  const step=t=>{if(!rdCanTile(t))return Infinity;if(rdOpen(t)||TL.ter[t]===TTW)return .4;if(RD.mask&&RD.mask[t]===2)return .5;const c=rdTileCost(t);return 1+c.work+(TL.ter[t]===TRV?4:0);};
  const H=tlHeap();ST[s]=gen;G[s]=0;F[s]=-1;H.push(h(s),s);const CL0=TL.cl||(TL.cl=new Uint32Array(W*TL.H));let n=0;
  while(H.size){const t=H.pop();if(t===g)break;if(CL0[t]===gen)continue;CL0[t]=gen;if(++n>W*TL.H*2)return null;const gt=G[t];
    tlNb(t,(m,mul)=>{if(blk.has(m)&&m!==g)return;const sc=step(m);if(!(sc<Infinity))return;const c=gt+sc*mul;if(ST[m]!==gen||c<G[m]-1e-6){ST[m]=gen;G[m]=c;F[m]=t;H.push(c+h(m),m);}});}
  if(ST[g]!==gen)return null;const p=[];for(let t=g;t!==s;t=F[t])p.push(t);p.reverse();p.cost=G[g];return p;}
function rdJoin(path,t){if(t==null||!rdCanTile(t))return path;if(!path.length)return [t];const last=path[path.length-1];if(last===t)return path;
  const fill=rdPath(last,t);if(!fill||!fill.length)return path;const out=path.slice();for(const x of fill)if(out[out.length-1]!==x)out.push(x);return out;}
function rdInvalidate(){RD.ver++;rdSync();if(typeof MAPB!=='undefined'){MAPB.tiles.clear();MAPB.lo=null;}if(typeof SN!=='undefined'){SN.sig='';SN.field=null;SN.ver++;}if(typeof MP!=='undefined')MP.ver++;if(typeof TLC!=='undefined')TLC.k='';}
// movement: a finished, undamaged road (and every town tile) is MUL times faster
tlMoveCost=function(t){const c=TL.cost[t];if(!(c<Infinity))return c;if(rdOpen(t))return Math.max(1,c/RD.MUL);return c;};
if(window.__tl)__tl.tlMoveCost=tlMoveCost;
// ---------------------------------------------------------------- migration of the old town-to-town roads
function rdPaintLinks(into){if(!CL||!CL.links)return 0;let n=0;
  for(const [a,b] of CL.links){const p=tPos(a),q=tPos(b);if(!p||!q||Math.hypot(p.x-q.x,p.y-q.y)>900)continue;
    tlLine(p.x,p.y,q.x,q.y,t=>{if(!rdCanTile(t))return;if(into[t]!==1){into[t]=1;n++;}});}
  return n;}
function rdMigrate(){if(!CG||!tlEnsure())return;const S=CG.rd||(CG.rd={v:1,b:{},jobs:[],nid:1});if(S.mig){rdSync();return;}
  S.mig=1;if(!S.b)S.b={};const n=rdPaintLinks(S.b);S.placed=n;rdInvalidate();
  if(n&&CG.log)cgLog('🛤',Ts(`勘定官道：沿旧路铺设${n}里`,`Official roads surveyed: ${n} tiles along the old roads`));}
// ---------------------------------------------------------------- build / repair / tick
function rdWhy(tiles){if(!tiles||!tiles.length)return ['尚未选定路线','no path chosen'];
  if(tiles.some(t=>!rdCanTile(t)))return ['高山不可开道','cannot cut a road through the mountains'];
  const need=rdWorkTiles(tiles);if(!need.length)return ['此段已是官道','this stretch is already a road'];
  const c=rdSum(tiles);if(!canAfford({silver:c.silver,timber:c.timber,stone:c.stone}))return ['钱粮或材石不足','not enough silver, timber or stone'];
  return null;}
function rdConfirm(tiles){rdState();const why=rdWhy(tiles);if(why)return false;const S=CG.rd,need=rdWorkTiles(tiles);const c=rdSum(need);
  pay({silver:c.silver,timber:c.timber,stone:c.stone});
  S.jobs.push({id:S.nid++,p:need.slice(),pr:0});rdInvalidate();
  const mo=Math.max(1,Math.ceil(c.work/RD.WORK));
  cgLog('🛤',Ts(`开工修路${need.length}里，约${mo}季`,`Road works begun on ${need.length} tiles, about ${mo} season${mo>1?'s':''}`));
  sfx&&sfx('build');rdMode(0);if(typeof campRefresh==='function')campRefresh();return true;}
function rdRepair(t){rdState();if(!RD.mask||RD.mask[t]!==3)return false;return rdConfirm([t]);}
function rdFinishTile(t){const S=CG.rd;if(TL.ter[t]===TRV){TL.ter[t]=TBR;TL.cost[t]=TL_T[TBR].c;if(!TL.bridges.includes(t))TL.bridges.push(t);TL.bg=null;}
  S.b[t]=1;if(RD.mask)RD.mask[t]=1;}
function rdTick(lines){const S=rdState();if(!S)return;
  const n=Object.values(S.b).filter(v=>v===1).length,up=Math.floor(n/RD.UP);if(up){CAMP.res.silver=Math.max(0,(CAMP.res.silver||0)-up);if(lines)lines.push(['🛤',Ts(`官道用度：银${up}`,`Road upkeep: ${up} silver`)]); }
  let work=RD.WORK;while(work>0&&S.jobs.length){const j=S.jobs[0];if(!j.p.length){S.jobs.shift();continue;}const t=j.p[0],need=rdNeed(t)-j.pr;if(work<need){j.pr+=work;work=0;break;}
    work-=need;j.pr=0;j.p.shift();rdFinishTile(t);}
  while(S.jobs.length&&!S.jobs[0].p.length)S.jobs.shift();if(S.jobs.length||up)rdInvalidate();}
{const old=endTurn;endTurn=function(){const r=old.apply(this,arguments);try{if(CG)rdTick(CG.lastRep&&CG.lastRep.lines);}catch(e){console.error('rd tick',e);}return r;};}
{const old=campRefresh;campRefresh=function(){try{if(CG&&typeof tlEnsure==='function'&&tlEnsure()){if(!CG.rd)CG.rd={v:1,b:{},jobs:[],nid:1};rdMigrate();}}catch(e){console.error('rd',e);}return old.apply(this,arguments);};}
// raiders tear up roads they ride or strike
function rdDamage(t,lines){const S=rdState();if(!S||t==null)return 0;if(S.b[t]!==1&&!(RD.mask&&RD.mask[t]===1))return 0;if(TL.ter[t]===TTW)return 0;
  S.b[t]=3;if(RD.mask)RD.mask[t]=3;rdInvalidate();if(lines)lines.push(['🛤',Ts('官道被毁一里','A stretch of road is torn up')]);return 1;}
function rdRaidCut(at,lines,avoid){if(!tlEnsure()||at==null)return 0;let n=0;const seen=new Set(avoid||[]);
  const tryT=t=>{if(seen.has(t)||n>=3)return;seen.add(t);n+=rdDamage(t,n?null:lines);};
  tryT(at);tlNb(at,m=>tryT(m));return n;}
if(typeof rtArrive==='function'){const old=rtArrive;rtArrive=function(b,lines){const t=b&&b.t,k=b&&b.tg&&b.tg.kind,avoid=new Set(b&&b.trail||[]),r=old.apply(this,arguments);
  try{if(k==='post'||k==='conv'||k==='town'||k==='herd')rdRaidCut(t,lines,avoid);}catch(e){console.error('rd raid',e);}return r;};}
// ---------------------------------------------------------------- mode, input, preview
function rdMode(on,start){RD.mode=on?1:0;RD.drag=0;RD.path=on&&start!=null?[start]:[];RD.hover=-1;if(typeof MP!=='undefined')MP.ver++;rdBar();if(!on&&typeof campUI==='function')campUI();}
function rdPick(t){if(!rdCanTile(t))return false;RD.path=rdJoin(RD.path,t);rdBar();if(typeof MP!=='undefined')MP.ver++;return true;}
function rdBar(){let d=document.getElementById('rdBar');if(!RD.mode){if(d)d.remove();return;}
  if(!d){d=document.createElement('div');d.id='rdBar';d.className='panel';d.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:18px;z-index:8;padding:8px 12px;max-width:min(520px,94vw);text-align:center;pointer-events:auto';(document.getElementById('campUI')||document.body).appendChild(d);}
  const c=rdSum(RD.path),why=rdWhy(RD.path),mo=Math.max(1,Math.ceil(c.work/RD.WORK));
  d.innerHTML=`<div style="font-weight:700">${Ts('勘路修筑','Survey a road')}</div>
    <div class="tip">${Ts('点选或拖过地块选定路线，再开工。高山不可过，大河须架桥。','Click or drag tiles to pick a path, then begin the works. Mountains stay closed; a river needs a bridge.')}</div>
    <div style="margin:6px 0">${c.n?Ts(`新开${c.n}里 · 银${c.silver} · 木${c.timber} · 石${c.stone} · 约${mo}季`,`${c.n} new tiles · ${c.silver} silver · ${c.timber} timber · ${c.stone} stone · about ${mo} season${mo>1?'s':''}`):Ts('尚未选定须新开的路段','No new stretch chosen yet')}</div>`;
  const go=btn('开工','Begin works',()=>{if(rdConfirm(RD.path))d.remove();});go.id='rdGo';if(why){go.classList.add('dis');go.title=Ts(why[0],why[1]);d.insertAdjacentHTML('beforeend',`<div class="tip" style="color:#ffb090">✕ ${Ts(why[0],why[1])}</div>`);}
  const can=btn('取消','Cancel',()=>rdMode(0));can.id='rdCancel';const row=document.createElement('div');row.style.cssText='display:flex;gap:8px;justify-content:center;margin-top:6px';row.append(go,can);d.appendChild(row);}
function rdAt(sx,sy){const w=s2c(sx,sy);if(w.x<0||w.y<0||w.x>=CMW||w.y>=CMH)return null;return tlOf(w.x,w.y);}
addEventListener('mousedown',e=>{if(!RD.mode||MODE!=='camp'||!CG||e.button!==0||e.target!==cv)return;const t=rdAt(e.clientX,e.clientY);if(t==null)return;RD.drag=1;rdPick(t);if(typeof CDRAG!=='undefined'&&CDRAG)CDRAG.m=0;},true);
addEventListener('mousemove',e=>{if(!RD.mode||MODE!=='camp')return;const t=rdAt(e.clientX,e.clientY);if(t==null)return;
  if(RD.drag){if(typeof CDRAG!=='undefined'&&CDRAG){CC.x=CDRAG.cx;CC.y=CDRAG.cy;CDRAG.m=0;}if(t!==RD.path[RD.path.length-1])rdPick(t);}
  else if(t!==RD.hover){RD.hover=t;if(typeof MP!=='undefined')MP.ver++;}},true);
addEventListener('mouseup',e=>{if(RD.drag)RD.drag=0;},true);
{const _cc=campClick;campClick=function(sx,sy,b){if(RD.mode&&MODE==='camp'&&CG){if(b===2){if(RD.path.length>1){RD.path.pop();rdBar();if(typeof MP!=='undefined')MP.ver++;}else rdMode(0);return;}
    const t=rdAt(sx,sy);if(t!=null){rdPick(t);return;}return;}return _cc.apply(this,arguments);};}
{const old=campKey;campKey=function(k,e){if(RD.mode&&MODE==='camp'){if(k==='escape'){rdMode(0);return;}if(k==='enter'||k===' '){if(!rdWhy(RD.path))rdConfirm(RD.path);return;}}return old.apply(this,arguments);};}
// tile card + logistics button
function rdCardBtns(t){const w=rsEl('div','rd-btns');w.style.cssText='display:flex;flex-direction:column;gap:6px;margin-top:6px';
  const start=btn('🛤 从此修路','🛤 Build a road from here',()=>rdMode(1,t));start.id='rdFrom';start.style.cssText='display:block;text-align:left';w.appendChild(start);
  if(RD.mask&&RD.mask[t]===3){const c=rdTileCost(t),b=btn('修缮此路','Repair this stretch',()=>{rdRepair(t);campUI();});b.id='rdFix';b.style.cssText='display:block;text-align:left';
    b.insertAdjacentHTML('beforeend',`<br><small>${typeof snCostTxt==='function'?snCostTxt({silver:c.silver,timber:c.timber,stone:c.stone}):''}</small>`);w.appendChild(b);}
  return w;}
if(typeof tlTileCard==='function'){const old=tlTileCard;tlTileCard=function(t){const w=old.apply(this,arguments);try{if(tlEnsure()&&rdCanTile(t))w.appendChild(rdCardBtns(t));}catch(e){}return w;};}
{const old=topCommands;topCommands=function(){const r=old.apply(this,arguments);try{const body=document.querySelector('#topCommands details[data-menu="logistics"] .top-menu-body');if(body&&!document.getElementById('rdBtn')){const b=btn('🛤 官道','🛤 Roads',()=>rdMode(1));b.id='rdBtn';body.appendChild(b);}}catch(e){}return r;};}
// ---------------------------------------------------------------- drawing: packed earth in the cached base, preview on top
function rdPaint(q,x0,y0,w,h,k){if(!tlEnsure()||!RD.mask)return;const S=TL.S,i0=Math.max(0,Math.floor(x0/S)),j0=Math.max(0,Math.floor(y0/S)),i1=Math.min(TL.W-1,Math.floor((x0+w/k)/S)),j1=Math.min(TL.H-1,Math.floor((y0+h/k)/S));
  const st=t=>TL.ter[t]===TTW?1:(RD.mask[t]||0);const has=(i,j)=>{if(i<0||j<0||i>=TL.W||j>=TL.H)return 0;return st(tlIdx(i,j));};
  q.save();q.scale(k,k);q.translate(-x0,-y0);q.lineCap='round';q.lineJoin='round';
  const stroke=(i,j,ni,nj,col,wdt)=>{const a=has(i,j),b=has(ni,nj);if(!a||!b)return;if(a===1&&b===1&&(TL.ter[tlIdx(i,j)]===TTW)&&(TL.ter[tlIdx(ni,nj)]===TTW))return;
    const x=(i+.5)*S,y=(j+.5)*S,x2=(ni+.5)*S,y2=(nj+.5)*S;let x0=x,y0=y,x1=x2,y1=y2;
    // stop at the edge of a village tile so the path does not float over the settlement
    if(TL.ter[tlIdx(i,j)]===TTW){x0=(x+x2)/2;y0=(y+y2)/2;}if(TL.ter[tlIdx(ni,nj)]===TTW){x1=(x+x2)/2;y1=(y+y2)/2;}
    q.strokeStyle=col;q.lineWidth=wdt;q.beginPath();q.moveTo(x0,y0);q.lineTo(x1,y1);q.stroke();};
  const D=[[1,0],[0,1],[1,1],[1,-1]];
  for(let j=j0-1;j<=j1+1;j++)for(let i=i0-1;i<=i1+1;i++){if(i<0||j<0||i>=TL.W||j>=TL.H)continue;const a=has(i,j);if(!a)continue;
    const built=a===1,dmg=a===3,job=a===2,diag=S*.28,card=S*(built?.34:job?.26:.3);
    const edge=dmg?'rgba(70,36,20,.7)':job?'rgba(90,70,40,.45)':'rgba(70,46,22,.7)';
    const fill=dmg?'rgba(120,78,40,.85)':job?'rgba(210,190,140,.7)':'rgba(188,148,88,.92)';
    const mid=dmg?'rgba(92,58,32,.9)':job?'rgba(196,176,128,.55)':'rgba(214,176,112,.95)';
    for(const [di,dj] of D){const wdt=(di&&dj?diag:card);stroke(i,j,i+di,j+dj,edge,wdt+3.2);stroke(i,j,i+di,j+dj,fill,wdt+1.2);stroke(i,j,i+di,j+dj,mid,Math.max(2,wdt-1.4));}
    if(job||dmg){const x=i*S,y=j*S;q.strokeStyle=job?'rgba(80,60,30,.55)':'rgba(50,24,12,.7)';q.lineWidth=1.2;q.setLineDash(job?[3,4]:[5,4]);
      q.beginPath();if(job){q.moveTo(x+6,y+S-7);q.lineTo(x+6,y+10);q.moveTo(x+S-6,y+S-7);q.lineTo(x+S-6,y+10);}else{q.moveTo(x+5,y+S*.4);q.lineTo(x+S-5,y+S*.7);}q.stroke();q.setLineDash([]);}
    // a short stone kerb at junctions of finished roads
    if(built&&TL.ter[tlIdx(i,j)]!==TTW){let n=0;for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]])if(has(i+di,j+dj)===1)n++;
      if(n>=3){q.fillStyle='rgba(150,132,104,.8)';q.beginPath();q.arc((i+.5)*S,(j+.5)*S,S*.16,0,TAU);q.fill();}}
  }
  q.restore();}
if(typeof mapBaseLayers==='function'){const old=mapBaseLayers;mapBaseLayers=function(q,A,x0,y0,w,h,k){old.apply(this,arguments);try{rdPaint(q,x0,y0,w,h,k);}catch(e){console.error('rd base',e);}};if(typeof MAPB!=='undefined'){MAPB.tiles.clear();MAPB.lo=null;}}
function rdDrawPreview(g){if(!RD.mode||!TL.ready||MODE!=='camp')return;const sc=iconScale();
  let tiles=RD.path.slice();if(RD.hover>=0&&!RD.drag&&rdCanTile(RD.hover))tiles=rdJoin(tiles,RD.hover);
  if(tiles.length){const pts=tiles.map(t=>{const p=tlXY(t);return c2s(p.x,p.y);});if(typeof tlTrail==='function')tlTrail(g,pts,'rgba(255,214,120,.95)',3.2*sc,[8*sc,5*sc]);
    for(const t of tiles){const s=c2s(tlXY(t).x,tlXY(t).y),c=rdTileCost(t),on=rdOpen(t);g.fillStyle=on?'rgba(80,160,80,.85)':TL.ter[t]===TRV?'rgba(80,140,200,.9)':c.work?'rgba(220,160,60,.9)':'rgba(200,80,60,.9)';
      g.beginPath();g.arc(s.x,s.y,5*sc,0,TAU);g.fill();}}
  // jobs in progress: a small plaque on the tile being worked
  const S=CG&&CG.rd;if(S)for(const j of S.jobs){if(!j.p.length)continue;const t=j.p[0],p=c2s(tlXY(t).x,tlXY(t).y),need=rdNeed(t),k=(j.pr||0)/need;
    if(p.x<-20||p.x>VW+20||p.y<-20||p.y>VH+20)continue;g.fillStyle='rgba(30,18,8,.85)';g.fillRect(p.x-10*sc,p.y-18*sc,20*sc,5*sc);g.fillStyle='#e8c56a';g.fillRect(p.x-10*sc,p.y-18*sc,20*sc*k,5*sc);}}
{const old=drawMarch;drawMarch=function(g){const r=old.apply(this,arguments);try{rdDrawPreview(g);}catch(e){console.error('rd preview',e);}return r;};}
if(typeof mpKey==='function'){const old=mpKey;mpKey=function(){let k=old.apply(this,arguments);try{k+='|rd'+RD.ver+(RD.mode?'m'+RD.path.length+'h'+RD.hover:'');}catch(e){}return k;};}
(function(){if(document.getElementById('rdCss'))return;const st=document.createElement('style');st.id='rdCss';st.textContent='#rdBar{box-shadow:0 6px 24px rgba(20,10,0,.4)}';document.head.appendChild(st);})();
window.__rd={RD,rdState,rdOpen,rdMigrate,rdConfirm,rdPath,rdPick,rdMode,rdTick,rdDamage,rdRaidCut,rdTileCost,rdBaseCost,rdSum,rdWhy,rdWorkTiles,rdJoin,V:RD.V};
