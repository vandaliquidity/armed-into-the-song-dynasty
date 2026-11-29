'use strict';
// t285 trail-like roads. Off-road travel uses the raised terrain costs in map-tiles.js.
// Finished roads divide that cost by a tier multiplier (trail 2×, broad 3×, paved 4×).
// The player surveys a path; a stretch built beside an existing road upgrades and merges
// into it instead of drawing a second line. Old official roads migrate as broad (tier 2)
// so existing marches keep their 3× pace. Raiders can tear a road up; it can be repaired.
const RD={V:'t285',MUL:[0,2,3,4],WORK:4,UP:10,mode:0,path:[],drag:0,hover:-1,mask:null,ver:0,net:null,
  COST:{
    plain:{silver:8,timber:6,stone:2,work:1},
    steppe:{silver:8,timber:6,stone:2,work:1},
    desert:{silver:12,timber:8,stone:4,work:1},
    hill:{silver:14,timber:8,stone:8,work:2},
    forest:{silver:12,timber:12,stone:4,work:2},
    pass:{silver:16,timber:8,stone:10,work:2},
    ford:{silver:16,timber:6,stone:10,work:2},
    bridge:{silver:16,timber:8,stone:12,work:2},
    river:{silver:40,timber:20,stone:30,work:3},
    town:{silver:0,timber:0,stone:0,work:0}},
  UP1:{silver:4,timber:2,stone:4,work:1},
  UP2:{silver:8,timber:2,stone:14,work:2}};
function rdState(){if(!CG)return null;if(!CG.rd){CG.rd={v:1,b:{},jobs:[],nid:1,tier:{},tv:0};rdMigrate();}rdEnsureTiers();rdEnsureBundle();rdSync();return CG.rd;}
function rdSync(){if(!CG||!tlEnsure())return;const N=TL.W*TL.H;if(!RD.mask||RD.mask.length!==N)RD.mask=new Uint8Array(N);else RD.mask.fill(0);
  const S=CG.rd;if(!S)return;for(const [k,v] of Object.entries(S.b||{})){const t=+k;if(t>=0&&t<N)RD.mask[t]=v;}
  for(const j of S.jobs||[])for(const t of j.p)if(t>=0&&t<N&&!RD.mask[t])RD.mask[t]=2;}
function rdEnsureTiers(){const S=CG&&CG.rd;if(!S)return;if(!S.tier)S.tier={};
  if(S.tv>=2)return;for(const [k,v] of Object.entries(S.b||{}))if((v===1||v===3)&&!S.tier[k])S.tier[k]=2;S.tv=2;}
function rdOpen(t){if(t==null||!tlEnsure())return false;if(TL.ter[t]===TTW)return true;return !!(RD.mask&&RD.mask[t]===1);}
function rdTier(t){if(t==null||!tlEnsure())return 0;if(TL.ter[t]===TTW)return 2;if(!rdOpen(t)&&!(CG&&CG.rd&&CG.rd.b&&CG.rd.b[t]===3))return 0;const tr=CG&&CG.rd&&CG.rd.tier&&CG.rd.tier[t];return Math.max(1,Math.min(3,tr||2));}
function rdMul(t){if(t==null||!tlEnsure())return 1;if(TL.ter[t]===TTW)return 3;if(!rdOpen(t))return 1;return RD.MUL[rdTier(t)]||2;}
function rdKind(t){if(!tlEnsure())return 'plain';const k=tlTer(t).k;if(k==='river')return 'river';return k in RD.COST?k:'plain';}
function rdBaseCost(t){const c=RD.COST[rdKind(t)]||RD.COST.plain;if(RD.mask&&RD.mask[t]===3)return {silver:Math.ceil(c.silver/2),timber:Math.ceil(c.timber/2),stone:Math.ceil(c.stone/2),work:Math.max(1,Math.ceil(c.work/2))};return {...c};}
function rdUpCost(from){return {...(from>=2?RD.UP2:RD.UP1)};}
function rdBusy(t){return !!(CG&&CG.rd&&CG.rd.jobs&&CG.rd.jobs.some(j=>j.p.includes(t)));}
function rdTileCost(t){if(rdOpen(t)||rdBusy(t))return {silver:0,timber:0,stone:0,work:0};return rdBaseCost(t);}
function rdNeed(t){return rdBaseCost(t).work||1;}
function rdCanTile(t){if(t==null||!tlEnsure())return false;const ty=TL.ter[t];return ty!==TMT;}
function rdAddCost(o,c){if(!c)return o;for(const k of ['silver','timber','stone','work'])o[k]=(o[k]||0)+(c[k]||0);return o;}
function rdDirAt(t){if(!tlEnsure())return null;const W=TL.W,i=t%W,j=(t-i)/W;let sx=0,sy=0,n=0;
  for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const ni=i+di,nj=j+dj;if(ni<0||nj<0||ni>=W||nj>=TL.H)continue;const m=tlIdx(ni,nj);if(!(rdOpen(m)||(RD.mask&&RD.mask[m]===3)))continue;
    if(!n){sx=di;sy=dj;}else if(di*sx+dj*sy<0){sx-=di;sy-=dj;}else{sx+=di;sy+=dj;}n++;}
  if(!n)return null;const l=Math.hypot(sx,sy)||1;return {x:sx/l,y:sy/l};}
function rdMergeAt(t,prev,next,maxD){if(!tlEnsure()||t==null)return null;const W=TL.W,i=t%W,j=(t-i)/W,D=maxD==null?2:maxD;
  let dx=0,dy=0;if(prev!=null){dx+=i-(prev%W);dy+=j-Math.floor(prev/W);}if(next!=null){dx+=(next%W)-i;dy+=Math.floor(next/W)-j;}
  const len=Math.hypot(dx,dy);if(len){dx/=len;dy/=len;}let best=null,bd=99;
  for(let oj=-D;oj<=D;oj++)for(let oi=-D;oi<=D;oi++){if(!oi&&!oj)continue;const ni=i+oi,nj=j+oj;if(ni<0||nj<0||ni>=W||nj>=TL.H)continue;
    const r=tlIdx(ni,nj);if(TL.ter[r]===TTW)continue;if(!(rdOpen(r)||(CG&&CG.rd&&CG.rd.b&&CG.rd.b[r]===3)))continue;
    if(len&&Math.abs(oi*dx+oj*dy)>0.55*Math.hypot(oi,oj))continue;
    const rd=rdDirAt(r);if(len&&rd&&Math.abs(rd.x*dx+rd.y*dy)<0.55)continue;
    const d=Math.hypot(oi,oj);if(d<bd){bd=d;best=r;}}
  return best;}
function rdPlan(tiles){const build=[],up=[],fix=[],seen=new Set();const path=tiles||[];
  for(let i=0;i<path.length;i++){const t=path[i];if(!rdCanTile(t)||TL.ter[t]===TTW||rdBusy(t)||seen.has(t))continue;
    if(CG&&CG.rd&&CG.rd.b&&CG.rd.b[t]===3){fix.push(t);seen.add(t);continue;}
    if(rdOpen(t)){const tr=rdTier(t);if(tr<3){const along=path.length===1||(i>0&&rdOpen(path[i-1]))||(i<path.length-1&&rdOpen(path[i+1]));if(along){up.push({t,from:tr,to:tr+1});seen.add(t);}}continue;}
    const m=rdMergeAt(t,path[i-1],path[i+1]);
    if(m!=null){if(CG&&CG.rd&&CG.rd.b&&CG.rd.b[m]===3){if(!seen.has(m)){fix.push(m);seen.add(m);}}else if(rdOpen(m)){const tr=rdTier(m);if(tr<3&&!seen.has(m)){up.push({t:m,from:tr,to:tr+1});seen.add(m);}}continue;}
    build.push(t);seen.add(t);}
  const cost={silver:0,timber:0,stone:0,work:0,n:build.length+up.length+fix.length};
  for(const t of build)rdAddCost(cost,rdBaseCost(t));
  for(const u of up)rdAddCost(cost,rdUpCost(u.from));
  for(const t of fix)rdAddCost(cost,rdBaseCost(t));
  return {build,up,fix,cost};}
function rdSum(tiles){return rdPlan(tiles).cost;}
function rdWorkTiles(tiles){const p=rdPlan(tiles);return p.build.concat(p.up.map(u=>u.t),p.fix);}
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
function rdInvalidate(){RD.ver++;RD.net=null;rdSync();if(typeof MAPB!=='undefined'){MAPB.tiles.clear();MAPB.lo=null;}if(typeof SN!=='undefined'){SN.sig='';SN.field=null;SN.ver++;}if(typeof MP!=='undefined')MP.ver++;if(typeof TLC!=='undefined')TLC.k='';}
tlMoveCost=function(t){const c=TL.cost[t];if(!(c<Infinity))return c;if(rdOpen(t))return Math.max(.5,c/rdMul(t));return c;};
if(window.__tl)__tl.tlMoveCost=tlMoveCost;
function rdPaintLinks(into){if(!CL||!CL.links)return 0;let n=0;
  for(const [a,b] of CL.links){const p=tPos(a),q=tPos(b);if(!p||!q||Math.hypot(p.x-q.x,p.y-q.y)>900)continue;
    tlLine(p.x,p.y,q.x,q.y,t=>{if(!rdCanTile(t))return;if(into[t]!==1){into[t]=1;n++;}});}
  return n;}
function rdMigrate(){if(!CG||!tlEnsure())return;const S=CG.rd||(CG.rd={v:1,b:{},jobs:[],nid:1,tier:{},tv:0});if(S.mig){rdEnsureTiers();rdEnsureBundle();rdSync();return;}
  S.mig=1;if(!S.b)S.b={};if(!S.tier)S.tier={};const n=rdPaintLinks(S.b);for(const [k,v] of Object.entries(S.b))if(v===1||v===3)S.tier[k]=S.tier[k]||2;S.tv=2;S.placed=n;rdInvalidate();
  if(n&&CG.log)cgLog('🛤',Ts(`勘定官道：沿旧路铺设${n}里`,`Official roads surveyed: ${n} tiles along the old roads`));}
function rdWhy(tiles){if(!tiles||!tiles.length)return ['尚未选定路线','no path chosen'];
  if(tiles.some(t=>!rdCanTile(t)))return ['高山不可开道','cannot cut a road through the mountains'];
  const p=rdPlan(tiles);if(!p.cost.n)return ['此段已是官道，无需加宽或铺装','this stretch is already a paved official road'];
  if(!canAfford({silver:p.cost.silver,timber:p.cost.timber,stone:p.cost.stone}))return ['钱粮或材石不足','not enough silver, timber or stone'];
  return null;}
function rdConfirm(tiles){rdState();const why=rdWhy(tiles);if(why)return false;const S=CG.rd,plan=rdPlan(tiles),c=plan.cost;
  pay({silver:c.silver,timber:c.timber,stone:c.stone});
  if(plan.build.length)S.jobs.push({id:S.nid++,p:plan.build.slice(),pr:0,k:'new'});
  if(plan.up.length)S.jobs.push({id:S.nid++,p:plan.up.map(u=>u.t),pr:0,k:'up'});
  if(plan.fix.length)S.jobs.push({id:S.nid++,p:plan.fix.slice(),pr:0,k:'fix'});
  rdInvalidate();
  const mo=Math.max(1,Math.ceil(c.work/RD.WORK));
  const zh=[],en=[];if(plan.build.length){zh.push(`新开小径${plan.build.length}里`);en.push(`a ${plan.build.length}-tile trail`);}if(plan.up.length){zh.push(`加宽或铺装${plan.up.length}里`);en.push(`upgrade ${plan.up.length} tiles`);}if(plan.fix.length){zh.push(`修缮${plan.fix.length}里`);en.push(`repair ${plan.fix.length} tiles`);}
  cgLog('🛤',Ts(`开工修路：${zh.join('，')}，约${mo}季`,`Road works begun: ${en.join(', ')}, about ${mo} season${mo>1?'s':''}`));
  sfx&&sfx('build');rdMode(0);if(typeof campRefresh==='function')campRefresh();return true;}
function rdRepair(t){rdState();if(!RD.mask||RD.mask[t]!==3)return false;return rdConfirm([t]);}
function rdFinishTile(t,want){const S=CG.rd,wasRiv=TL.ter[t]===TRV;if(wasRiv){TL.ter[t]=TBR;TL.cost[t]=TL_T[TBR].c;if(!TL.bridges.includes(t))TL.bridges.push(t);TL.bg=null;}
  S.b[t]=1;if(RD.mask)RD.mask[t]=1;if(!S.tier)S.tier={};let tr=want||1;
  if(wasRiv||TL.ter[t]===TBR){tlNb(t,m=>{if(rdOpen(m)&&TL.ter[m]!==TTW)tr=Math.max(tr,rdTier(m));});}
  S.tier[t]=Math.max(1,Math.min(3,tr));}
function rdUpgradeTile(t){const S=CG.rd;if(!S)return;if(!S.tier)S.tier={};S.tier[t]=Math.min(3,(S.tier[t]||1)+1);if(S.b[t]!==1){S.b[t]=1;if(RD.mask)RD.mask[t]=1;}}
function rdNeedJob(j){const t=j.p[0];if(j.k==='up')return rdUpCost(rdTier(t)).work||1;return rdNeed(t);}
function rdTick(lines){const S=rdState();if(!S)return;
  const n=Object.values(S.b).filter(v=>v===1).length,up=Math.floor(n/RD.UP);if(up){CAMP.res.silver=Math.max(0,(CAMP.res.silver||0)-up);if(lines)lines.push(['🛤',Ts(`官道用度：银${up}`,`Road upkeep: ${up} silver`)]); }
  let work=RD.WORK;while(work>0&&S.jobs.length){const j=S.jobs[0];if(!j.p.length){S.jobs.shift();continue;}const t=j.p[0],need=rdNeedJob(j)-j.pr;if(work<need){j.pr+=work;work=0;break;}
    work-=need;j.pr=0;j.p.shift();if(j.k==='up')rdUpgradeTile(t);else rdFinishTile(t,j.k==='fix'?rdTier(t):1);}
  while(S.jobs.length&&!S.jobs[0].p.length)S.jobs.shift();if(S.jobs.length||up)rdInvalidate();}
{const old=endTurn;endTurn=function(){const r=old.apply(this,arguments);try{if(CG)rdTick(CG.lastRep&&CG.lastRep.lines);}catch(e){console.error('rd tick',e);}return r;};}
{const old=campRefresh;campRefresh=function(){try{if(CG&&typeof tlEnsure==='function'&&tlEnsure()){if(!CG.rd)CG.rd={v:1,b:{},jobs:[],nid:1,tier:{},tv:0};rdMigrate();}}catch(e){console.error('rd',e);}return old.apply(this,arguments);};}
function rdDamage(t,lines){const S=rdState();if(!S||t==null)return 0;if(S.b[t]!==1&&!(RD.mask&&RD.mask[t]===1))return 0;if(TL.ter[t]===TTW)return 0;
  S.b[t]=3;if(RD.mask)RD.mask[t]=3;rdInvalidate();if(lines)lines.push(['🛤',Ts('官道被毁一里','A stretch of road is torn up')]);return 1;}
function rdRaidCut(at,lines,avoid){if(!tlEnsure()||at==null)return 0;let n=0;const seen=new Set(avoid||[]);
  const tryT=t=>{if(seen.has(t)||n>=3)return;seen.add(t);n+=rdDamage(t,n?null:lines);};
  tryT(at);tlNb(at,m=>tryT(m));return n;}
if(typeof rtArrive==='function'){const old=rtArrive;rtArrive=function(b,lines){const t=b&&b.t,k=b&&b.tg&&b.tg.kind,avoid=new Set(b&&b.trail||[]),r=old.apply(this,arguments);
  try{if(k==='post'||k==='conv'||k==='town'||k==='herd')rdRaidCut(t,lines,avoid);}catch(e){console.error('rd raid',e);}return r;};}
function rdMode(on,start){RD.mode=on?1:0;RD.drag=0;RD.path=on&&start!=null?[start]:[];RD.hover=-1;if(typeof MP!=='undefined')MP.ver++;rdBar();if(!on&&typeof campUI==='function')campUI();}
function rdPick(t){if(!rdCanTile(t))return false;RD.path=rdJoin(RD.path,t);rdBar();if(typeof MP!=='undefined')MP.ver++;return true;}
function rdBar(){let d=document.getElementById('rdBar');if(!RD.mode){if(d)d.remove();return;}
  if(!d){d=document.createElement('div');d.id='rdBar';d.className='panel';d.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:18px;z-index:8;padding:8px 12px;max-width:min(520px,94vw);text-align:center;pointer-events:auto';(document.getElementById('campUI')||document.body).appendChild(d);}
  const plan=rdPlan(RD.path),c=plan.cost,why=rdWhy(RD.path),mo=Math.max(1,Math.ceil(c.work/RD.WORK));
  const zh=[],en=[];if(plan.build.length){zh.push(`新开小径${plan.build.length}里`);en.push(`new trail ${plan.build.length}`);}if(plan.up.length){zh.push(`加宽/铺装${plan.up.length}里`);en.push(`upgrade ${plan.up.length}`);}if(plan.fix.length){zh.push(`修缮${plan.fix.length}里`);en.push(`repair ${plan.fix.length}`);}
  d.innerHTML=`<div style="font-weight:700">${Ts('勘路修筑','Survey a road')}</div>
    <div class="tip">${Ts('点选或拖过地块选定路线。紧贴已有道路会并入并加宽或铺装，而不会画出第二条线。高山不可过，大河须架桥。','Click or drag tiles to pick a path. A stretch built beside an existing road merges into it and widens or paves it, rather than adding a second line. Mountains stay closed; a river needs a bridge.')}</div>
    <div style="margin:6px 0">${c.n?Ts(`${zh.join(' · ')} · 银${c.silver} · 木${c.timber} · 石${c.stone} · 约${mo}季`,`${en.join(' · ')} · ${c.silver} silver · ${c.timber} timber · ${c.stone} stone · about ${mo} season${mo>1?'s':''}`):Ts('尚未选定须新开或加宽的路段','No new stretch or upgrade chosen yet')}</div>`;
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
function rdTierName(tr){return tr>=3?['官道','paved official road']:tr>=2?['驿路','broad road']:['小径','trail'];}
function rdCardBtns(t){const w=rsEl('div','rd-btns');w.style.cssText='display:flex;flex-direction:column;gap:6px;margin-top:6px';
  const start=btn('🛤 从此修路','🛤 Build a road from here',()=>rdMode(1,t));start.id='rdFrom';start.style.cssText='display:block;text-align:left';w.appendChild(start);
  if(rdOpen(t)&&TL.ter[t]!==TTW){const tr=rdTier(t),nm=rdTierName(tr);
    w.insertAdjacentHTML('beforeend',`<div class="tip">${Ts('现为'+nm[0]+'（行军 '+rdMul(t)+' 倍）','Now a '+nm[1]+' ('+rdMul(t)+'× march)')}</div>`);
    if(tr<3){const c=rdUpCost(tr),lab=tr===1?['加宽为驿路','Widen to a broad road']:['铺装为官道','Pave as an official road'];
      const b=btn(lab[0],lab[1],()=>{rdConfirm([t]);campUI();});b.id='rdUp';b.style.cssText='display:block;text-align:left';
      b.insertAdjacentHTML('beforeend',`<br><small>${typeof snCostTxt==='function'?snCostTxt({silver:c.silver,timber:c.timber,stone:c.stone}):(c.silver+' / '+c.timber+' / '+c.stone)}</small>`);w.appendChild(b);}}
  if(RD.mask&&RD.mask[t]===3){const c=rdTileCost(t),b=btn('修缮此路','Repair this stretch',()=>{rdRepair(t);campUI();});b.id='rdFix';b.style.cssText='display:block;text-align:left';
    b.insertAdjacentHTML('beforeend',`<br><small>${typeof snCostTxt==='function'?snCostTxt({silver:c.silver,timber:c.timber,stone:c.stone}):''}</small>`);w.appendChild(b);}
  return w;}
if(typeof tlTileCard==='function'){const old=tlTileCard;tlTileCard=function(t){const w=old.apply(this,arguments);try{if(tlEnsure()&&rdCanTile(t))w.appendChild(rdCardBtns(t));}catch(e){}return w;};}
{const old=topCommands;topCommands=function(){const r=old.apply(this,arguments);try{const body=document.querySelector('#topCommands details[data-menu="logistics"] .top-menu-body');if(body&&!document.getElementById('rdBtn')){const b=btn('🛤 官道','🛤 Roads',()=>rdMode(1));b.id='rdBtn';body.appendChild(b);}}catch(e){}return r;};}

// ---------------------------------------------------------------- t289: bundle the migrated mesh into a trunk-and-branch skeleton
function rdProtect(t){if(!tlEnsure()||t==null)return false;const ty=TL.ter[t];if(ty===TTW||ty===TBR||ty===TFO||ty===TPA)return true;if(typeof snPostAt==='function'&&snPostAt(t))return true;return false;}
function rdMaskRoads(){const N=TL.W*TL.H,m=new Uint8Array(N);for(let t=0;t<N;t++){if(TL.ter[t]===TTW||(CG.rd&&CG.rd.b&&(CG.rd.b[t]===1||CG.rd.b[t]===3)))m[t]=1;}return m;}
function rdDilate(src){const W=TL.W,H=TL.H,out=src.slice();for(let j=0;j<H;j++)for(let i=0;i<W;i++){if(!src[j*W+i])continue;for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const ni=i+di,nj=j+dj;if(ni<0||nj<0||ni>=W||nj>=H)continue;out[nj*W+ni]=1;}}return out;}
function rdErode(src){const W=TL.W,H=TL.H,out=new Uint8Array(src.length);
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){if(!src[j*W+i])continue;let ok=1;for(let dj=-1;dj<=1&&ok;dj++)for(let di=-1;di<=1;di++){const ni=i+di,nj=j+dj;if(ni<0||nj<0||ni>=W||nj>=H||!src[nj*W+ni]){ok=0;break;}}if(ok)out[j*W+i]=1;}
  return out;}
function rdClose(src){return rdErode(rdDilate(src));}
function rdN8(mask,i,j){const W=TL.W,H=TL.H,g=(di,dj)=>{const ni=i+di,nj=j+dj;return ni<0||nj<0||ni>=W||nj>=H?0:mask[nj*W+ni];};
  // P2..P9: N,NE,E,SE,S,SW,W,NW
  return [g(0,-1),g(1,-1),g(1,0),g(1,1),g(0,1),g(-1,1),g(-1,0),g(-1,-1)];}
function rdThin(mask,protect){const W=TL.W,H=TL.H;let changed=1,guard=0;
  while(changed&&guard++<64){changed=0;for(const sub of [0,1]){const del=[];
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){const t=j*W+i;if(!mask[t]||protect[t])continue;
      const p=rdN8(mask,i,j),B=p[0]+p[1]+p[2]+p[3]+p[4]+p[5]+p[6]+p[7];if(B<2||B>6)continue;
      let A=0,prev=p[7];for(let k=0;k<8;k++){if(prev===0&&p[k]===1)A++;prev=p[k];}if(A!==1)continue;
      if(sub===0&&(p[0]*p[2]*p[4]!==0||p[2]*p[4]*p[6]!==0))continue;
      if(sub===1&&(p[0]*p[2]*p[6]!==0||p[0]*p[4]*p[6]!==0))continue;
      del.push(t);}
    for(const t of del){mask[t]=0;changed=1;}}
    // break leftover 2×2 blocks
    for(let j=0;j<H-1;j++)for(let i=0;i<W-1;i++){const a=j*W+i,b=a+1,c=a+W,d=c+1;
      if(mask[a]&&mask[b]&&mask[c]&&mask[d]){const cand=[a,b,c,d].find(t=>!protect[t]);if(cand!=null){mask[cand]=0;changed=1;}}}}
  return mask;}
function rdSetOf(mask){const s=new Set();for(let t=0;t<mask.length;t++)if(mask[t])s.add(t);return s;}
function rdDeg(mask,t){const W=TL.W,i=t%W,j=(t-i)/W,set=null;let n=0;
  for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const ni=i+di,nj=j+dj;if(ni<0||nj<0||ni>=W||nj>=TL.H)continue;if(!mask[nj*W+ni])continue;
    if(di&&dj&&mask[j*W+(i+di)]&&mask[(j+dj)*W+i])continue;n++;}
  return n;}
function rdPruneBarbs(mask,protect,maxLen){const W=TL.W,H=TL.H,cap=maxLen==null?3:maxLen;let changed=1,guard=0;
  while(changed&&guard++<8){changed=0;
    for(let t=0;t<W*H;t++){if(!mask[t]||protect[t]||rdDeg(mask,t)!==1)continue;
      const chain=[t];let a=t,prev=-1;
      for(let s=0;s<cap+2;s++){const i=a%W,j=(a-i)/W;let nxt=-1;
        for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const ni=i+di,nj=j+dj;if(ni<0||nj<0||ni>=W||nj>=H)continue;const m=nj*W+ni;if(!mask[m]||m===prev)continue;if(di&&dj&&mask[j*W+(i+di)]&&mask[(j+dj)*W+i])continue;nxt=m;break;}
        if(nxt<0)break;if(protect[nxt]||rdDeg(mask,nxt)>2){chain.length=0;break;}
        prev=a;a=nxt;chain.push(a);if(rdDeg(mask,a)===1)break;}
      if(chain.length&&chain.length<=cap&&chain.every(x=>!protect[x])){for(const x of chain)mask[x]=0;changed=1;}}}
  return mask;}
function rdStepLen(a,b){const W=TL.W;return ((a%W!==b%W)&&(Math.floor(a/W)!==Math.floor(b/W)))?Math.SQRT2:1;}
function rdPathOn(mask,s,g,block){const W=TL.W,H=TL.H,N=W*H;if(s===g)return Object.assign([],{cost:0});if(!mask[s]||!mask[g])return null;
  const G=new Float64Array(N),ST=new Int32Array(N),F=new Int32Array(N),seen=new Uint8Array(N),gen=1;ST.fill(0);
  const Hpq=tlHeap();ST[s]=gen;G[s]=0;F[s]=-1;Hpq.push(0,s);let n=0;
  const gi=g%W,gj=(g-gi)/W;
  while(Hpq.size){const t=Hpq.pop();if(t===g)break;if(seen[t])continue;seen[t]=1;if(++n>N*2)return null;const i=t%W,j=(t-i)/W,gt=G[t];
    for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const ni=i+di,nj=j+dj;if(ni<0||nj<0||ni>=W||nj>=H)continue;const m=nj*W+ni;if(!mask[m]||(block&&block.has(m)&&m!==g))continue;
      if(di&&dj&&mask[j*W+(i+di)]&&mask[(j+dj)*W+i])continue;
      const c=gt+rdStepLen(t,m);if(ST[m]!==gen||c<G[m]-1e-6){ST[m]=gen;G[m]=c;F[m]=t;const hi=Math.abs(ni-gi),hj=Math.abs(nj-gj);Hpq.push(c+Math.max(hi,hj)+(Math.SQRT2-1)*Math.min(hi,hj),m);}}}
  if(ST[g]!==gen)return null;const p=[];for(let t=g;t!==s;t=F[t])p.push(t);p.reverse();p.cost=G[g];return p;}
function rdPruneChords(mask,ratio){const set=rdSetOf(mask),edges=rdSkeleton(set).slice(),lim=ratio||1.3;
  edges.sort((a,b)=>rdStepLen(b[0],b[1])-rdStepLen(a[0],a[1]));
  // also prefer pruning longer chains later; first drop single-step chords that have a short alternate
  let dropped=0;
  for(const [a,b] of edges){if(!mask[a]||!mask[b])continue;
    // temporarily break this one edge by a visiting block at... we can't block a vertex. Instead, run path forbidding the direct edge by a custom check.
    // mark a fake: remove a from mask briefly? that would break all edges at a. Use a closed-edge set.
    const L=rdStepLen(a,b);
    const p=rdPathOn(mask,a,b,null);
    // first find any path; then we need path without the direct edge. Walk: if the first step is b, it's the direct edge.
    // Re-run with a special: remove b from neighbors of a by clearing a mid-dummy... easiest: temporarily clear a thinner trick: set mask at a 'cut' by removing one of them from adjacency only.
    // Implement inline BFS that skips edge a-b.
  }
  // redo properly
  dropped=0;
  for(const [a,b] of edges){if(!mask[a]||!mask[b])continue;if(rdProtect(a)&&rdProtect(b)&&rdDeg(mask,a)<=2&&rdDeg(mask,b)<=2)continue;
    const L=rdStepLen(a,b);
    const p=rdPathAvoid(mask,a,b);
    if(p&&p.cost<=L*lim+1e-6){// only drop the direct adjacency by carving a 'kink' — actually we need to remove tiles that exist only to serve this chord
      // For a 1-step edge, we cannot delete a or b without breaking other connections. The edge exists because both tiles are 8-adjacent.
      // To remove the edge when they are diagonal and cardinals also exist, that's already dropped in rdSkeleton.
      // To remove a redundant *path*, we delete tiles unique to that edge — for a 1-step edge that's impossible unless the two tiles are only connected to each other.
      // The useful case is a longer alternate: two tiles stay, but we shouldn't have an extra *tile chain* forming a second corridor.
      // Handle this by deleting tiles that lie on this edge's exclusive chain... For 1-step graph edges, pruning means we accept the edge stays if tiles stay.
      // So chord pruning should target tiles that form a nearly-parallel corridor, already handled by close+thin.
      // For leftover long loops, delete intermediate tiles of the more expensive of two paths between the same junctions.
      continue;}}
  return mask;}
function rdPathAvoid(mask,a,b){// shortest path a->b that does not use the direct a-b edge
  const W=TL.W,H=TL.H,N=W*H,G=new Float64Array(N),ST=new Int32Array(N),F=new Int32Array(N),seen=new Uint8Array(N),gen=1;
  const Hpq=tlHeap();ST[a]=gen;G[a]=0;F[a]=-1;Hpq.push(0,a);const gi=b%W,gj=(b-a%W?Math.floor(b/W):(b-a)/W);
  const gj2=Math.floor(b/W);
  while(Hpq.size){const t=Hpq.pop();if(t===b)break;if(seen[t])continue;seen[t]=1;const i=t%W,j=(t-i)/W,gt=G[t];
    for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const ni=i+di,nj=j+dj;if(ni<0||nj<0||ni>=W||nj>=H)continue;const m=nj*W+ni;if(!mask[m])continue;
      if((t===a&&m===b)||(t===b&&m===a))continue;
      if(di&&dj&&mask[j*W+(i+di)]&&mask[(j+dj)*W+i])continue;
      const c=gt+rdStepLen(t,m);if(ST[m]!==gen||c<G[m]-1e-6){ST[m]=gen;G[m]=c;F[m]=t;const hi=Math.abs(ni-(b%W)),hj=Math.abs(nj-gj2);Hpq.push(c+Math.max(hi,hj)+(Math.SQRT2-1)*Math.min(hi,hj),m);}}}
  if(ST[b]!==gen)return null;const p=[];for(let t=b;t!==a;t=F[t])p.push(t);p.reverse();p.cost=G[b];return p;}
function rdPruneLoops(mask,ratio){const set=rdSetOf(mask),edges=rdSkeleton(set),lim=ratio||1.3;
  // group degree!=2 as junctions; a direct edge between two junctions (or along a degree-2 chain) is a corridor
  const adj=new Map();for(const [a,b] of edges){(adj.get(a)||adj.set(a,[]).get(a)).push(b);(adj.get(b)||adj.set(b,[]).get(b)).push(a);}
  const deg=t=>(adj.get(t)||[]).length;
  const corridors=[];const used=new Set();
  const walk=(s,n0)=>{const pts=[s];let a=s,b=n0;used.add(rdKey(a,b));let len=rdStepLen(a,b);
    while(b!=null&&deg(b)===2){const nbs=adj.get(b).filter(x=>x!==a);if(nbs.length!==1)break;const c=nbs[0];if(used.has(rdKey(b,c)))break;used.add(rdKey(b,c));len+=rdStepLen(b,c);a=b;b=c;pts.push(a===s?b:b);}
    // rewrite walk more clearly
    return null;};
  // clearer walk
  for(const t of adj.keys())if(deg(t)!==2){
    for(const n of adj.get(t)||[]){if(used.has(rdKey(t,n)))continue;
      const pts=[t];let a=t,b=n,len=0;used.add(rdKey(a,b));len+=rdStepLen(a,b);pts.push(b);
      while(deg(b)===2){const nbs=adj.get(b).filter(x=>x!==a);if(nbs.length!==1)break;const c=nbs[0];if(used.has(rdKey(b,c)))break;used.add(rdKey(b,c));len+=rdStepLen(b,c);a=b;b=c;pts.push(b);}
      corridors.push({a:pts[0],b:pts[pts.length-1],pts,len,mid:pts.slice(1,-1)});}}
  // leftover cycles (all deg 2)
  for(const t of adj.keys())for(const n of adj.get(t)||[])if(!used.has(rdKey(t,n))){
    const pts=[t];let a=t,b=n,len=0;used.add(rdKey(a,b));len+=rdStepLen(a,b);pts.push(b);
    while(b!==t){const nbs=(adj.get(b)||[]).filter(x=>x!==a);if(!nbs.length)break;const c=nbs[0];if(used.has(rdKey(b,c))&&c!==t)break;used.add(rdKey(b,c));len+=rdStepLen(b,c);a=b;b=c;pts.push(b);if(pts.length>4000)break;}
    corridors.push({a:pts[0],b:pts[pts.length-1],pts,len,mid:pts.slice(1,-1),cycle:1});}
  const flow=rdTraffic(mask).flow;
  const score=C=>{let s=0;for(const t of C.pts)s+=flow[t]||0;return s/Math.max(1,C.pts.length);};
  corridors.sort((a,b)=>score(a)-score(b)||b.len-a.len);
  for(const C of corridors){if(C.cycle){if(C.pts.some(t=>rdProtect(t)))continue;for(const t of C.mid)if(!rdProtect(t))mask[t]=0;continue;}
    if(!C.mid.length)continue;
    if(C.mid.some(t=>!mask[t]))continue;
    const p=rdPathAvoidCorridor(mask,C);if(!p)continue;
    const traf=score(C),loose=p.cost<=C.len*2.35+1e-6,tight=p.cost<=C.len*1.35+1e-6;
    // drop a cheap mesh side whenever an alternate exists and is not enormous; always drop a near-duplicate
    if(tight||(loose&&traf<18)){for(const t of C.mid)if(!rdProtect(t))mask[t]=0;}}
  return mask;}
function rdPathAvoidCorridor(mask,C){const block=new Set(C.mid);return rdPathOn(mask,C.a,C.b,block);}
function rdNbsOn(mask,t){const W=TL.W,i=t%W,j=(t-i)/W,o=[];
  for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const ni=i+di,nj=j+dj;if(ni<0||nj<0||ni>=W||nj>=TL.H)continue;const m=nj*W+ni;if(!mask[m])continue;if(di&&dj&&mask[j*W+(i+di)]&&mask[(j+dj)*W+i])continue;o.push(m);}
  return o;}
function rdPruneMeshTiles(mask,protect){
  const W=TL.W,H=TL.H,flow=(rdTraffic(mask).flow)||{};
  const cand=[];for(let t=0;t<W*H;t++){if(!mask[t]||protect[t])continue;if(rdDeg(mask,t)<3)continue;cand.push(t);}
  cand.sort((a,b)=>(flow[a]||0)-(flow[b]||0));
  let dropped=0;
  for(const t of cand){if(!mask[t])continue;const nbs=rdNbsOn(mask,t);if(nbs.length<3)continue;
    const block=new Set([t]);let ok=1;
    for(let i=0;i<nbs.length&&ok;i++)for(let j=i+1;j<nbs.length;j++){const p=rdPathOn(mask,nbs[i],nbs[j],block);
      if(!p||p.cost>10){ok=0;break;}}
    if(ok){mask[t]=0;dropped++;}}
  return dropped;}
function rdCollapseParallel(mask,protect){const W=TL.W,set=rdSetOf(mask),edges=rdSkeleton(set),flow=rdTraffic(mask).flow;
  const uv=t=>({x:t%W,y:Math.floor(t/W)});
  const pairs=[];
  for(let i=0;i<edges.length;i++)for(let j=i+1;j<edges.length;j++){const [a,b]=edges[i],[c,d]=edges[j];
    if(a===c||a===d||b===c||b===d)continue;
    const A=uv(a),B=uv(b),C=uv(c),D=uv(d),vx=B.x-A.x,vy=B.y-A.y,wx=D.x-C.x,wy=D.y-C.y,vl=Math.hypot(vx,vy)||1,wl=Math.hypot(wx,wy)||1;
    if(Math.abs((vx*wx+vy*wy)/(vl*wl))<0.92)continue;
    const mx=(A.x+B.x)/2,my=(A.y+B.y)/2,nx=(C.x+D.x)/2,ny=(C.y+D.y)/2,dist=Math.hypot(mx-nx,my-ny);
    const t1=((C.x-A.x)*vx+(C.y-A.y)*vy)/(vl*vl),t2=((D.x-A.x)*vx+(D.y-A.y)*vy)/(vl*vl);
    const o=Math.max(0,Math.min(1,Math.max(t1,t2))-Math.max(0,Math.min(t1,t2)));
    if(dist>0.4&&dist<=1.5&&o>0.3)pairs.push({a,b,c,d,dist,fa:(flow[a]||0)+(flow[b]||0),fb:(flow[c]||0)+(flow[d]||0)});}
  pairs.sort((p,q)=>p.dist-q.dist);
  let n=0;
  for(const P of pairs){
    const drop=P.fa<=P.fb?[P.a,P.b]:[P.c,P.d];
    const keep=P.fa<=P.fb?[P.c,P.d]:[P.a,P.b];
    for(const t of drop){if(!mask[t]||protect[t]||rdDeg(mask,t)>2)continue;
      const nbs=rdNbsOn(mask,t);if(nbs.length!==2)continue;
      const block=new Set([t]);const p=rdPathOn(mask,nbs[0],nbs[1],block);
      if(p&&p.cost<=8){mask[t]=0;n++;}}}
  return n;}
function rdStraighten(mask,protect){const set=rdSetOf(mask),built=rdPolylines(set,()=>2),W=TL.W;
  const used=new Map();for(const L of built.lines)for(const t of L.tiles)used.set(t,(used.get(t)||0)+1);
  for(const L of built.lines){if(L.tiles.length<5)continue;
    const pts=L.tiles.map(t=>({t,x:t%W,y:Math.floor(t/W)}));
    const keep=rdDP(pts,0.85);
    if(keep.length<2||keep.length>=pts.length-1)continue;
    const neu=new Set();let ok=1;
    for(let i=0;i<keep.length-1&&ok;i++){const a=keep[i],b=keep[i+1],p0=tlXY(a.t),p1=tlXY(b.t);
      tlLine(p0.x,p0.y,p1.x,p1.y,t=>{if(!rdCanTile(t)&&TL.ter[t]!==TTW){ok=0;return;}neu.add(t);});}
    if(!ok||!neu.size)continue;
    for(const t of L.tiles){if(protect[t]||neu.has(t))continue;if((used.get(t)||0)>1)continue;mask[t]=0;used.set(t,(used.get(t)||1)-1);}
    for(const t of neu){if(TL.ter[t]===TTW)continue;if(!rdCanTile(t))continue;mask[t]=1;}}
  return mask;}
function rdDP(pts,eps){if(pts.length<=2)return pts.slice();
  let iMax=-1,dMax=0;const a=pts[0],b=pts[pts.length-1],dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy)||1;
  for(let i=1;i<pts.length-1;i++){const d=Math.abs(dy*(pts[i].x-a.x)-dx*(pts[i].y-a.y))/L;if(d>dMax){dMax=d;iMax=i;}}
  if(dMax<=eps)return [a,b];
  const L1=rdDP(pts.slice(0,iMax+1),eps),L2=rdDP(pts.slice(iMax),eps);
  return L1.slice(0,-1).concat(L2);}
function rdTraffic(mask){const W=TL.W,towns=[];for(const id in (TL.town||{})){const t=TL.town[id];if(t!=null&&mask[t])towns.push(t);}
  const flow=Object.create(null);let max=0;
  const N=W*TL.H,G=new Float64Array(N),F=new Int32Array(N),ST=new Int32Array(N),seen=new Uint8Array(N);
  for(let s=0;s<towns.length;s++){const src=towns[s];ST.fill(0);seen.fill(0);const gen=1,Hpq=tlHeap();ST[src]=gen;G[src]=0;F[src]=-1;Hpq.push(0,src);
    while(Hpq.size){const t=Hpq.pop();if(seen[t])continue;seen[t]=1;const i=t%W,j=(t-i)/W,gt=G[t];
      for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const ni=i+di,nj=j+dj;if(ni<0||nj<0||ni>=W||nj>=TL.H)continue;const m=nj*W+ni;if(!mask[m])continue;
        if(di&&dj&&mask[j*W+(i+di)]&&mask[(j+dj)*W+i])continue;
        const c=gt+rdStepLen(t,m);if(ST[m]!==gen||c<G[m]-1e-6){ST[m]=gen;G[m]=c;F[m]=t;Hpq.push(c,m);}}}
    for(let k=s+1;k<towns.length;k++){const g=towns[k];if(ST[g]!==gen)continue;for(let t=g;t!==src;t=F[t]){flow[t]=(flow[t]||0)+1;if(flow[t]>max)max=flow[t];if(t===F[t])break;}}}
  return {flow,max};}
function rdBundle(){if(!CG||!tlEnsure())return null;const S=CG.rd||rdState();if(!S||S.bun)return S;
  const n0=Object.values(S.b||{}).filter(v=>v===1).length;
  const protect=new Uint8Array(TL.W*TL.H);for(let t=0;t<protect.length;t++)if(rdProtect(t))protect[t]=1;
  let mask=rdMaskRoads();
  // snapshot edges before
  const e0=rdSkeleton(rdSetOf(mask)).length;
  mask=rdClose(rdClose(mask));
  for(let t=0;t<mask.length;t++)if(protect[t])mask[t]=1;
  rdThin(mask,protect);
  for(let t=0;t<mask.length;t++)if(protect[t])mask[t]=1;
  rdPruneBarbs(mask,protect,8);
  rdPruneLoops(mask,1.35);
  for(let t=0;t<mask.length;t++)if(protect[t])mask[t]=1;
  rdPruneMeshTiles(mask,protect);
  for(let t=0;t<mask.length;t++)if(protect[t])mask[t]=1;
  rdThin(mask,protect);
  rdPruneBarbs(mask,protect,8);
  rdPruneLoops(mask,1.5);
  for(let t=0;t<mask.length;t++)if(protect[t])mask[t]=1;
  rdCollapseParallel(mask,protect);
  for(let t=0;t<mask.length;t++)if(protect[t])mask[t]=1;
  rdThin(mask,protect);
  rdPruneBarbs(mask,protect,6);
  rdStraighten(mask,protect);
  for(let t=0;t<mask.length;t++)if(protect[t])mask[t]=1;
  const traf=rdTraffic(mask);
  // write back: drop finished tiles that are no longer on the skeleton (keep damaged if still present)
  if(!S.tier)S.tier={};if(!S.b)S.b={};
  for(const k of Object.keys(S.b)){const t=+k;if(S.b[t]===1&&!mask[t]&&!protect[t]){delete S.b[t];delete S.tier[t];}}
  for(let t=0;t<mask.length;t++){if(!mask[t]||TL.ter[t]===TTW)continue;if(S.b[t]===3)continue;if(S.b[t]!==1){S.b[t]=1;S.tier[t]=S.tier[t]||2;}}
  S.flow=traf.flow;S.bun=1;S.n0=n0;S.e0=e0;S.n1=Object.values(S.b).filter(v=>v===1).length;RD.maxFlow=traf.max||1;
  rdInvalidate();
  return S;}
function rdEnsureBundle(){const S=CG&&CG.rd;if(!S)return;if(S.bun){if(S.flow)RD.maxFlow=Math.max(RD.maxFlow||1,...Object.values(S.flow),1);return;}rdBundle();}
function rdBoost(t){const f=(CG&&CG.rd&&CG.rd.flow&&CG.rd.flow[t])||0,m=RD.maxFlow||1;return 1+1.2*Math.log(1+f)/Math.log(1+m);}
function rdLineBoost(L){let s=0,n=0;for(const t of L.tiles){if(TL.ter[t]===TTW)continue;s+=rdBoost(t);n++;}return n?s/n:1;}
function rdMesh(){const n=rdNet(),W=TL.W,S=TL.S,lines=n.lines,edges=n.edges||[];
  const xy=t=>({t,x:(t%W+.5)*S,y:(Math.floor(t/W)+.5)*S});
  function inter(a,b,c,d){const den=(d.y-c.y)*(b.x-a.x)-(d.x-c.x)*(b.y-a.y);if(Math.abs(den)<1e-6)return null;
    const u=((d.x-c.x)*(a.y-c.y)-(d.y-c.y)*(a.x-c.x))/den,v=((b.x-a.x)*(a.y-c.y)-(b.y-a.x)*(a.x-c.x))/den;
    if(u>0.08&&u<0.92&&v>0.08&&v<0.92)return 1;return null;}
  let xings=0;const P=lines.map(L=>L.tiles.map(xy));
  for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const A=P[i],B=P[j];
    for(let a=0;a<A.length-1;a++)for(let b=0;b<B.length-1;b++){
      if(A[a].t===B[b].t||A[a].t===B[b+1].t||A[a+1].t===B[b].t||A[a+1].t===B[b+1].t)continue;
      if(inter(A[a],A[a+1],B[b],B[b+1]))xings++;}}
  let par=0;
  const uv=t=>({x:t%W,y:Math.floor(t/W)});
  const cors=lines.filter(L=>L.kind==='ok'&&L.tiles.length>=4).map(L=>{
    const a=uv(L.tiles[0]),b=uv(L.tiles[L.tiles.length-1]),set=new Set(L.tiles);
    return {a,b,set,len:L.tiles.length,tiles:L.tiles};});
  for(let i=0;i<cors.length;i++)for(let j=i+1;j<cors.length;j++){const A=cors[i],B=cors[j];
    if([...A.set].some(t=>B.set.has(t)))continue; // share a vertex / junction
    const vx=A.b.x-A.a.x,vy=A.b.y-A.a.y,wx=B.b.x-B.a.x,wy=B.b.y-B.a.y,vl=Math.hypot(vx,vy)||1,wl=Math.hypot(wx,wy)||1;
    if(Math.abs((vx*wx+vy*wy)/(vl*wl))<0.92)continue;
    // min distance between tile centers
    let dist=99,ol=0;
    for(const t of A.tiles){const p=uv(t);for(const u of B.tiles){const q=uv(u),d=Math.hypot(p.x-q.x,p.y-q.y);if(d<dist)dist=d;if(d<=1.5)ol++;}}
    if(dist>0.4&&dist<=1.5&&ol>=3)par++;}
  return {nEdge:n.nEdge||edges.length,nLines:lines.length,xings,par,n:Object.values((CG.rd&&CG.rd.b)||{}).filter(v=>v===1).length,n0:CG.rd&&CG.rd.n0,e0:CG.rd&&CG.rd.e0,bun:CG.rd&&CG.rd.bun};}

// ---------------------------------------------------------------- network graph: unique edges, no diagonal shortcuts, merged polylines
function rdKey(a,b){return a<b?a+','+b:b+','+a;}
function rdSkeleton(set){const W=TL.W,H=TL.H,edges=[],seen=new Set();
  const has=(i,j)=>i>=0&&j>=0&&i<W&&j<H&&set.has(tlIdx(i,j));
  for(const t of set){const i=t%W,j=(t-i)/W;
    for(const [di,dj] of [[1,0],[0,1],[1,1],[1,-1]]){const ni=i+di,nj=j+dj;if(!has(ni,nj))continue;
      if(di&&dj&&has(i+di,j)&&has(i,j+dj))continue;
      const m=tlIdx(ni,nj),k=rdKey(t,m);if(seen.has(k))continue;seen.add(k);edges.push([t,m]);}}
  return edges;}
function rdPolylines(set,tierOf){const edges=rdSkeleton(set),adj=new Map();
  for(const [a,b] of edges){(adj.get(a)||adj.set(a,[]).get(a)).push(b);(adj.get(b)||adj.set(b,[]).get(b)).push(a);}
  const used=new Set(),lines=[];
  const deg=t=>(adj.get(t)||[]).length;
  const walk=(start,next)=>{const pts=[start];let a=start,b=next;used.add(rdKey(a,b));
    while(b!=null){pts.push(b);if(deg(b)!==2)break;const nbs=adj.get(b).filter(x=>x!==a);if(nbs.length!==1)break;const c=nbs[0];if(used.has(rdKey(b,c)))break;used.add(rdKey(b,c));a=b;b=c;}
    return pts;};
  const starts=[];for(const t of adj.keys())if(deg(t)!==2)starts.push(t);
  for(const s of starts)for(const n of adj.get(s)||[])if(!used.has(rdKey(s,n)))lines.push(walk(s,n));
  for(const t of adj.keys())for(const n of adj.get(t)||[])if(!used.has(rdKey(t,n)))lines.push(walk(t,n));
  const out=[];
  for(const pts of lines){let buf=[],tr0=-1,st0='';
    const flush=()=>{if(buf.length>=2)out.push({tiles:buf.slice(),tier:tr0,kind:st0});buf=[];tr0=-1;st0='';};
    for(const t of pts){
      if(TL.ter[t]===TTW){buf.push(t);continue;}
      const st=(CG&&CG.rd&&CG.rd.b&&CG.rd.b[t]===3)?'dmg':(RD.mask&&RD.mask[t]===2)?'job':'ok';
      const tr=st==='job'?1:rdTier(t);
      if(buf.length&&tr0>=0&&(tr!==tr0||st!==st0)){buf.push(t);flush();buf=[t];tr0=tr;st0=st;}
      else{buf.push(t);tr0=tr;st0=st;}}
    flush();}
  return {edges,lines:out};}
function rdXY(t,prev,next,wiggle){const p=tlXY(t);let x=p.x,y=p.y;
  if(TL.ter[t]===TTW){const o=prev!=null?tlXY(prev):next!=null?tlXY(next):null;if(o){x=(x+o.x)/2;y=(y+o.y)/2;}}
  if(wiggle&&prev!=null&&next!=null&&TL.ter[t]!==TTW){const tx=tlXY(next).x-tlXY(prev).x,ty=tlXY(next).y-tlXY(prev).y,l=Math.hypot(tx,ty)||1;
    const u=Math.sin(t*12.9898)*43758.5453;const n=((u-Math.floor(u))-0.5)*2.0;
    x-=ty/l*n;y+=tx/l*n;}
  return {x,y};}
function rdPts(tiles,wiggle){return tiles.map((t,i)=>rdXY(t,tiles[i-1],tiles[i+1],wiggle));}
function rdCurve(q,pts){if(pts.length<2)return;q.beginPath();q.moveTo(pts[0].x,pts[0].y);
  if(pts.length===2){q.lineTo(pts[1].x,pts[1].y);return;}
  for(let i=0;i<pts.length-1;i++){const p0=pts[Math.max(0,i-1)],p1=pts[i],p2=pts[i+1],p3=pts[Math.min(pts.length-1,i+2)];
    for(let s=1;s<=6;s++){const t=s/6,t2=t*t,t3=t2*t;
      q.lineTo(.5*((2*p1.x)+(-p0.x+p2.x)*t+(2*p0.x-5*p1.x+4*p2.x-p3.x)*t2+(-p0.x+3*p1.x-3*p2.x+p3.x)*t3),
               .5*((2*p1.y)+(-p0.y+p2.y)*t+(2*p0.y-5*p1.y+4*p2.y-p3.y)*t2+(-p0.y+3*p1.y-3*p2.y+p3.y)*t3));}}}
function rdNet(){if(!tlEnsure()||!RD.mask)return {edges:[],lines:[],jobs:[],nEdge:0,nStroke:0,ver:RD.ver};
  if(RD.net&&RD.net.ver===RD.ver&&RD.net.W===TL.W)return RD.net;
  const fin=new Set(),job=new Set(),N=TL.W*TL.H;
  for(let t=0;t<N;t++){const st=TL.ter[t]===TTW?1:(RD.mask[t]||0);if(st===1||st===3)fin.add(t);else if(st===2)job.add(t);}
  for(const t of [...job]){const i=t%TL.W,j=(t-i)/TL.W;for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const ni=i+di,nj=j+dj;if(ni<0||nj<0||ni>=TL.W||nj>=TL.H)continue;const m=tlIdx(ni,nj);if(fin.has(m))job.add(m);}}
  const built=rdPolylines(fin,rdTier),pending=job.size?rdPolylines(job,()=>1):{edges:[],lines:[]};
  const nEdge=built.edges.length,nStroke=built.lines.length;
  RD.net={ver:RD.ver,W:TL.W,edges:built.edges,lines:built.lines,jobs:pending.lines.filter(L=>L.kind==='job'||L.tiles.some(t=>RD.mask[t]===2)),nEdge,nStroke};
  return RD.net;}
function rdGraph(){const n=rdNet(),seen=new Set();let dup=0;
  for(const L of n.lines){if(L.tiles.every(t=>TL.ter[t]===TTW))continue;for(let i=0;i<L.tiles.length-1;i++){const a=L.tiles[i],b=L.tiles[i+1];if(TL.ter[a]===TTW&&TL.ter[b]===TTW)continue;const k=rdKey(a,b);if(seen.has(k))dup++;else seen.add(k);}}
  let diagSkip=0,diagKept=0;const fin=new Set(n.edges.flat());
  const has=t=>fin.has(t);const W=TL.W;
  for(const t of fin){const i=t%W,j=(t-i)/W;
    for(const [di,dj] of [[1,1],[1,-1]]){const ni=i+di,nj=j+dj;if(ni<0||nj<0||ni>=W||nj>=TL.H)continue;const m=tlIdx(ni,nj);if(!has(m))continue;
      const c1=has(tlIdx(i+di,j)),c2=has(tlIdx(i,j+dj));if(c1&&c2){diagSkip++;if(seen.has(rdKey(t,m)))diagKept++;}}}
  const skel=n.edges.filter(([a,b])=>!(TL.ter[a]===TTW&&TL.ter[b]===TTW));
  return {nEdge:skel.length,nDrawn:seen.size,nLines:n.lines.length,dup,diagSkip,diagKept,once:dup===0&&seen.size===skel.length&&diagKept===0};}
function rdLW(w,k){return Math.max(w,1.15/(k||1));}

function rdStroke(q,pts,col,w,dash){if(pts.length<2)return;q.strokeStyle=col;q.lineWidth=w;q.setLineDash(dash||[]);rdCurve(q,pts);q.stroke();q.setLineDash([]);}
function rdPaintLine(q,L,k){const wig=L.tier===1&&L.kind==='ok',pts=rdPts(L.tiles,wig);if(pts.length<2)return;
  const bo=rdLineBoost(L),px=w=>rdLW(w*bo,k);
  if(L.kind==='job'){rdStroke(q,pts,'rgba(70,52,30,.22)',px(3.2));rdStroke(q,pts,'rgba(168,138,90,.55)',px(1.8),[5,5]);return;}
  if(L.kind==='dmg'){rdStroke(q,pts,'rgba(60,32,16,.45)',px(4.0),[6,7]);rdStroke(q,pts,'rgba(110,70,40,.7)',px(2.2),[4,8]);return;}
  if(L.tiles.every(t=>TL.ter[t]===TTW))return;
  if(L.tier>=3){
    rdStroke(q,pts,'rgba(70,60,44,.32)',px(12));
    rdStroke(q,pts,'rgba(74,72,66,.9)',px(9.0));
    rdStroke(q,pts,'rgba(148,146,138,.96)',px(7.0));
    rdStroke(q,pts,'rgba(200,198,190,.75)',px(3.4));
    // flagstone seams
    q.save();q.strokeStyle='rgba(70,68,62,.4)';q.lineWidth=px(.7);
    for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l,pxn=-uy,pyn=ux;
      for(let s=8;s<l;s+=10){const x=a.x+ux*s,y=a.y+uy*s,hw=3.1;q.beginPath();q.moveTo(x-pxn*hw,y-pyn*hw);q.lineTo(x+pxn*hw,y+pyn*hw);q.stroke();}}
    q.restore();
  }else if(L.tier>=2){
    rdStroke(q,pts,'rgba(80,58,32,.28)',px(9.5));
    rdStroke(q,pts,'rgba(120,88,52,.55)',px(7.2));
    rdStroke(q,pts,'rgba(168,128,78,.88)',px(5.6));
    rdStroke(q,pts,'rgba(198,160,104,.45)',px(2.2));
    rdStroke(q,pts,'rgba(90,64,38,.35)',px(1.15));
  }else{
    rdStroke(q,pts,'rgba(90,68,40,.22)',px(5.0));
    rdStroke(q,pts,'rgba(126,94,58,.55)',px(2.7));
    rdStroke(q,pts,'rgba(150,114,72,.45)',px(1.3));
    // faint wheel ruts
    rdStroke(q,pts,'rgba(70,50,30,.28)',px(.7));
  }
  // bridges sit on top of the road they belong to
  for(let i=0;i<L.tiles.length;i++){const t=L.tiles[i];if(TL.ter[t]!==TBR)continue;
    const a=rdXY(t,L.tiles[i-1],L.tiles[i+1],false);const b=i?rdXY(L.tiles[i-1],L.tiles[i-2],t,false):L.tiles[i+1]?rdXY(L.tiles[i+1],t,L.tiles[i+2],false):a;
    const dx=a.x-b.x,dy=a.y-b.y,l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l,pxn=-uy,pyn=ux;
    const hw=L.tier>=3?6.5:L.tier>=2?5.4:3.6,len=14;
    q.save();q.translate(a.x,a.y);q.transform(ux,uy,pxn,pyn,0,0);
    if(L.tier>=3){q.fillStyle='rgba(130,128,122,.95)';q.fillRect(-len,-hw,len*2,hw*2);q.strokeStyle='rgba(70,68,64,.8)';q.lineWidth=1;q.strokeRect(-len,-hw,len*2,hw*2);}
    else{q.fillStyle=L.tier>=2?'rgba(132,96,58,.95)':'rgba(120,88,52,.85)';q.fillRect(-len,-hw,len*2,hw*2);
      q.strokeStyle='rgba(60,40,22,.65)';q.lineWidth=.8;for(let s=-len+3;s<len;s+=3.2){q.beginPath();q.moveTo(s,-hw);q.lineTo(s,hw);q.stroke();}}
    q.restore();}}
function rdPaint(q,x0,y0,w,h,k){if(!tlEnsure()||!RD.mask)return;const net=rdNet();
  q.save();q.scale(k,k);q.translate(-x0,-y0);q.lineCap='round';q.lineJoin='round';
  // draw lower tiers first so a paved artery sits cleanly on a trail join
  const order=L=>L.kind==='job'?-1:L.kind==='dmg'?0:rdLineBoost(L);
  const lines=net.lines.slice().sort((a,b)=>order(a)-order(b));
  for(const L of lines)rdPaintLine(q,L,k);
  for(const L of net.jobs||[])rdPaintLine(q,L,k);
  q.restore();}
if(typeof mapBaseLayers==='function'){const old=mapBaseLayers;mapBaseLayers=function(q,A,x0,y0,w,h,k){old.apply(this,arguments);try{rdPaint(q,x0,y0,w,h,k);}catch(e){console.error('rd base',e);}};if(typeof MAPB!=='undefined'){MAPB.tiles.clear();MAPB.lo=null;}}
function rdDrawPreview(g){if(!RD.mode||!TL.ready||MODE!=='camp')return;const sc=iconScale();
  let tiles=RD.path.slice();if(RD.hover>=0&&!RD.drag&&rdCanTile(RD.hover))tiles=rdJoin(tiles,RD.hover);
  const plan=tiles.length?rdPlan(tiles):null;
  if(tiles.length){const built=tiles.filter(t=>rdOpen(t)||(plan&&plan.up.some(u=>u.t===t))),fresh=plan?plan.build:tiles.filter(t=>!rdOpen(t));
    if(built.length){const pts=rdPts(built,false);rdStroke(g,pts.map(p=>c2s(p.x,p.y)),'rgba(255,230,150,.95)',6.5*sc,[0,0]);rdStroke(g,pts.map(p=>c2s(p.x,p.y)),'rgba(230,200,120,.9)',4*sc);}
    if(fresh.length){const pts=fresh.map(t=>{const p=tlXY(t);return c2s(p.x,p.y);});if(typeof tlTrail==='function')tlTrail(g,pts,'rgba(255,214,120,.85)',2.2*sc,[7*sc,5*sc]);else rdStroke(g,pts,'rgba(255,214,120,.85)',2.2*sc,[7*sc,5*sc]);}
    for(const t of tiles){const s=c2s(tlXY(t).x,tlXY(t).y);const up=plan&&plan.up.some(u=>u.t===t),on=rdOpen(t),fix=plan&&plan.fix.includes(t),nw=plan&&plan.build.includes(t);
      g.fillStyle=up?'rgba(200,170,70,.95)':fix?'rgba(80,140,200,.9)':on?'rgba(80,160,80,.7)':nw?'rgba(220,160,60,.9)':'rgba(200,80,60,.9)';
      g.beginPath();g.arc(s.x,s.y,(up?6:4)*sc,0,TAU);g.fill();}}
  const S=CG&&CG.rd;if(S)for(const j of S.jobs){if(!j.p.length)continue;const t=j.p[0],p=c2s(tlXY(t).x,tlXY(t).y),need=rdNeedJob(j),kk=(j.pr||0)/need;
    if(p.x<-20||p.x>VW+20||p.y<-20||p.y>VH+20)continue;g.fillStyle='rgba(30,18,8,.85)';g.fillRect(p.x-10*sc,p.y-18*sc,20*sc,5*sc);g.fillStyle='#e8c56a';g.fillRect(p.x-10*sc,p.y-18*sc,20*sc*kk,5*sc);}}
{const old=drawMarch;drawMarch=function(g){const r=old.apply(this,arguments);try{rdDrawPreview(g);}catch(e){console.error('rd preview',e);}return r;};}
if(typeof mpKey==='function'){const old=mpKey;mpKey=function(){let k=old.apply(this,arguments);try{k+='|rd'+RD.ver+(RD.mode?'m'+RD.path.length+'h'+RD.hover:'');}catch(e){}return k;};}
(function(){if(document.getElementById('rdCss'))return;const st=document.createElement('style');st.id='rdCss';st.textContent='#rdBar{box-shadow:0 6px 24px rgba(20,10,0,.4)}';document.head.appendChild(st);})();
window.__rd={RD,rdState,rdOpen,rdTier,rdMul,rdPlan,rdGraph,rdMesh,rdSkeleton,rdMigrate,rdBundle,rdConfirm,rdPath,rdPick,rdMode,rdTick,rdDamage,rdRaidCut,rdTileCost,rdBaseCost,rdUpCost,rdSum,rdWhy,rdWorkTiles,rdJoin,rdMergeAt,V:RD.V};
