const {chromium}=require('playwright');const {startServer,browserOptions}=require('./server.cjs');
// v0.86 (t286/t287/t288) decorative village field patches removed from map icons; grain *resource nodes* kept;
// forest tiles with depleting timber; remote gold mines; Field Cultivation research unlocks extra grain fields.
(async()=>{const {server,url}=await startServer();let b;try{b=await chromium.launch(browserOptions());const p=await b.newPage({viewport:{width:1440,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.stack));await p.goto(url,{waitUntil:'load'});
 const checks=await p.evaluate(async()=>{const out=[],ok=(v,m)=>{if(!v)throw Error(m);out.push(m);};coachSave({off:1,seen:{}});LOGI.on=false;setLang('en');__sw.cstart();showCamp();campRefresh();
  const S=CG.tn,c={};for(const n of S.nodes)c[n.k]=(c[n.k]||0)+1;
  ok((c.grain||0)>20,'Grain field resource nodes remain on the map: '+(c.grain||0));
  ok(typeof TFS==='number'&&TL_T[TFS]&&TL_T[TFS].k==='forest','Forest is a map terrain type');
  const N=TL.W*TL.H;let woods=0,stumps=0;for(let t=0;t<N;t++)if(TL.ter[t]===TFS)woods++;
  ok(woods>80,'Forest stands in regions on the tile map: '+woods+' tiles');
  // clusters, not a salt-and-pepper scatter: a forest tile should usually have a forest neighbour
  let edge=0,core=0;for(let t=0;t<N;t++){if(TL.ter[t]!==TFS)continue;let n=0;const W=TL.W,x=t%W,y=(t-x)/W;for(const [dx,dy] of[[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=y+dy;if(a>=0&&b>=0&&a<W&&b<TL.H&&TL.ter[b*W+a]===TFS)n++;}if(n)core++;else edge++;}
  ok(core>edge*2,'Forests form clusters (core '+core+', isolated '+edge+')');
  const qh=TL.town[HOME];ok(TL.ter[qh]!==TFS,'Qinghe itself is not buried in forest');
  const plain=(()=>{for(let t=0;t<N;t++)if(TL.ter[t]===TPL&&tlPass(t))return t;})();
  ok(plain!=null&&tlMoveCost(plain)<tlMoveCost([...Array(N).keys()].find(t=>TL.ter[t]===TFS)),'Forest movement costs more than open plains');
  const tim=S.nodes.filter(n=>n.k==='timber');ok(tim.length>=8,'Logging camps stand on the map: '+tim.length);
  const onEdge=tim.filter(n=>__fs.fsNearbyWood(n.t)>0||TL.ter[n.t]===TFS);
  ok(onEdge.length>=6,'Timber camps sit on or beside forest ('+onEdge.length+'/'+tim.length+')');
  // depletion: a worked camp draws down neighbouring wood and can clear a tile to plains
  CAMP.res.silver=8000;Object.assign(CG.T[HOME].st,{timber:4000,stone:800,horse:60,ore:200});
  const camp=tim.find(n=>__fs.fsNearbyWood(n.t)>200)||tim[0];
  const nearTiles=[];(function(){const W=TL.W,x=camp.t%W,y=Math.floor(camp.t/W);for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const a=x+dx,b=y+dy;if(a>=0&&b>=0&&a<W&&b<TL.H){const t=b*W+a;if(TL.ter[t]===TFS)nearTiles.push(t);}}})();
  ok(nearTiles.length,'The test camp has forest in range');
  const w0=__fs.fsNearbyWood(camp.t),focus=nearTiles[0],fw0=__fs.fsWood(focus);
  camp.lv=1;
  const grow=__fs.FS.GROW,growC=__fs.FS.GROW_CLEAR;__fs.FS.GROW=0;__fs.FS.GROW_CLEAR=0;
  for(let i=0;i<80;i++){CG.tn.mo=undefined;tnMonth(true);}
  __fs.FS.GROW=grow;__fs.FS.GROW_CLEAR=growC;
  const w1=__fs.fsNearbyWood(camp.t);
  ok(w1<w0,'Cutting timber depletes neighbouring forest ('+w0+' → '+w1+')');
  // force a single tile down to stumps, then to plains
  const victim=nearTiles.find(t=>t!==camp.t)||nearTiles[0];
  __fs.fsState().wood[victim]=__fs.FS.STUMP-1;if(TL.ter[victim]!==TFS)__fs.fsSetTer(victim,TFS);
  ok(__fs.fsStage(victim)===1,'A nearly-cut stand reads as stumps');
  __fs.fsState().wood[victim]=8;if(TL.ter[victim]!==TFS)__fs.fsSetTer(victim,TFS);const took=__fs.fsHarvest(victim,20);
  ok(__fs.fsWood(victim)===0&&TL.ter[victim]===TPL,'A depleted forest tile becomes plains');
  const cleared=victim,clearedCost=tlMoveCost(cleared);
  ok(clearedCost===tlMoveCost(plain)||clearedCost<tlMoveCost([...Array(N).keys()].find(t=>TL.ter[t]===TFS)),'Cleared woodland uses plains movement cost');
  // hover/card text
  ok(typeof __fs.fsNote==='function'&&__fs.fsNote(nearTiles.find(t=>TL.ter[t]===TFS)||camp.t),'Remaining wood is reported on a forest tile');
  // slow regrowth: a cleared tile left alone for years returns as stumps
  const G=__fs.fsState();G.gone[cleared]=campaignMonth()-__fs.FS.YEAR*2;G.wood[cleared]=0;delete G.cut[cleared];G.mo=0;
  // year-boundary month so the yearly tick runs
  const _cm=campaignMonth;if(typeof CG!=='undefined'){CG.month=CG.month||0;}
  __fs.fsMonth(true);
  ok(__fs.fsWood(cleared)>0&&TL.ter[cleared]===TFS,'Cleared land slowly grows back into woodland if left alone');
  // gold mines
  const gold=S.nodes.filter(n=>n.k==='gold'),remote=gold.filter(n=>n.src==='goldmtn');
  ok(remote.length>=2,'Remote gold mines exist: '+gold.map(n=>(n.src||'')+':'+(n.en||n.zh)+'@'+tlDt(n.t,qh)).join('; '));
  ok(remote.every(n=>tlDt(n.t,qh)>18),'Gold mines stand far from Qinghe ('+remote.map(n=>tlDt(n.t,qh)).join(', ')+' tiles)');
  const g=remote[0];ok(__tn.tnCost(g).silver>=200&&__tn.tnCost(g).silver>__tn.TN.COST[1].silver,'A gold mine work camp is expensive');
  ok(!!tnCanWork(g),'Raising a gold mine needs a military presence (none at this distance)');
  const a=CG.armies[0];__tl.tlPlace(a,g.t);TN.psig='';ok(__tn.tnPresent(g)&&!tnCanWork(g),'A band in the field lets you raise the gold mine');
  ok(__tn.tnWork(g.id)&&g.lv===1,'The gold mine work camp can be built when a band is present');
  // cultivation research
  const T=LORE.tech.list.find(x=>x.id==='kuntian');ok(T&&T.req==='crop'&&T.c>=60,'Field Cultivation sits in the tech tree, after crop rotation');
  let empty=null;const W=TL.W,x0=qh%W,y0=Math.floor(qh/W);
  for(let r=3;r<=8&&empty==null;r++)for(let dy=-r;dy<=r&&empty==null;dy++)for(let dx=-r;dx<=r;dx++){const x=x0+dx,y=y0+dy;if(x<0||y<0||x>=W||y>=TL.H)continue;const t=y*W+x;if((TL.ter[t]===TPL||TL.ter[t]===TST)&&!TL.tt.has(t)&&!S.nodes.some(n=>n.t===t||tlDt(n.t,t)<3))empty=t;}
  ok(empty!=null,'There is an empty plains tile near Qinghe to cultivate');
  ok(__tn.tnCanCultivate(empty)&&__tn.tnCanCultivate(empty)[1].includes('Field Cultivation'),'Cultivation is locked before the research is done');
  CG.tech=CG.tech||{done:{},cur:null,prog:0};CG.tech.done.kuntian=1;CG.tech.done.crop=1;
  ok(!__tn.tnCanCultivate(empty),'With the research and a presence, an empty plains tile can be cultivated');
  const n0=S.nodes.length,g0=c.grain||0;const grown=__tn.tnCultivate(empty);
  ok(grown&&grown.k==='grain'&&grown.lv===1&&grown.src==='cultivated'&&S.nodes.length===n0+1,'Cultivation raises a worked grain field on the empty tile');
  // cleared forest (now grown back above) — use a fresh cleared plains tile
  const open=cleared;if(TL.ter[open]===TFS){__fs.fsState().wood[open]=0;__fs.fsSetTer(open,TPL);} 
  // may be too close to a node; pick any cleared-style plains without a nearby node, elsewhere
  let clearedEmpty=null;for(let t=0;t<N;t++){if(TL.ter[t]!==TPL||TL.tt.has(t))continue;if(S.nodes.some(n=>n.t===t||tlDt(n.t,t)<3))continue;if(!__tn.tnPresent({t}))continue;clearedEmpty=t;break;}
  if(clearedEmpty==null){// place presence by moving the band onto a free plains tile
    for(let t=0;t<N&&clearedEmpty==null;t++){if(TL.ter[t]!==TPL||TL.tt.has(t))continue;if(S.nodes.some(n=>n.t===t||tlDt(n.t,t)<3))continue;clearedEmpty=t;}}
  __tl.tlPlace(a,clearedEmpty);TN.psig='';
  // mark it as former forest
  const wasTer=TL.ter[clearedEmpty];__fs.fsState().gone[clearedEmpty]=1;__fs.fsState().wood[clearedEmpty]=0;if(wasTer===TFS)__fs.fsSetTer(clearedEmpty,TPL);
  ok(!__tn.tnCanCultivate(clearedEmpty),'A cleared (now plains) tile can be cultivated after the research');
  const grown2=__tn.tnCultivate(clearedEmpty);
  ok(grown2&&grown2.k==='grain'&&TL.ter[clearedEmpty]===TPL,'Cultivating a cleared forest tile plants a grain field on the new plains');
  return out;});
 if(errors.length)throw Error(errors.join('\n'));console.log(JSON.stringify({checks,errors},null,1));}finally{await b?.close();server.close();}})().catch(e=>{console.error(e);process.exit(1);});
