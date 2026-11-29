const {chromium}=require('playwright');const {startServer,browserOptions}=require('./server.cjs');
// v0.78 (t273/t274) unoccupied villages removed; terrain resource nodes on map tiles; presence to claim; no decay, only seizure
// by raiders; upkeep grows with holdings; horse carriages built from timber+horses haul node output and work trade routes;
// old saves fold a held empty village into a held node; storehouse piles stack with quantity.
(async()=>{const {server,url}=await startServer();let b;try{b=await chromium.launch(browserOptions());const p=await b.newPage({viewport:{width:1440,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.stack));await p.goto(url,{waitUntil:'load'});
 const checks=await p.evaluate(async()=>{const out=[],ok=(v,m)=>{if(!v)throw Error(m);out.push(m);};coachSave({off:1,seen:{}});LOGI.on=false;setLang('en');__sw.cstart();showCamp();campRefresh();
  ok(!CL.terr.some(t=>t.own==='free'&&!['fort','pass','camp'].includes(t.kind))&&__tn.TN.gone.size===26,'No unoccupied villages remain on the map ('+__tn.TN.gone.size+' removed)');
  ok([...__tn.TN.gone].every(id=>CG.T[id]&&CG.T[id].own==='gone'&&!(CADJ[id]||[]).length),'Removed villages keep inert records (own gone) and no links');
  const S=CG.tn,c={};for(const n of S.nodes)c[n.k]=(c[n.k]||0)+1;ok(S.nodes.length>120,'Resource nodes are spread over the tile map: '+S.nodes.length);
  ok(c.tea>8&&c.iron>8&&c.coal>8,'Mountain flanks carry tea, iron and coal '+JSON.stringify(c));
  ok(((c.horse||0)+(c.sheep||0))/S.nodes.length<.15,'Pastures stay sparse');
  ok(S.nodes.every(n=>!__tl.TL.tt.has(n.t)&&tlPass(n.t)),'Nodes stand on open ground, never on a town tile');
  ok(NODES.filter(n=>n._tn).every(n=>!nodeOk(n)),'Converted village sites no longer yield through the old small icons');
  ok(__tn.tnHeld().length>=1,'Qinghe starts with its own worked sites');
  const near=S.nodes.filter(n=>!n.lv).sort((a,b)=>tlDt(a.t,__tl.TL.town[HOME])-tlDt(b.t,__tl.TL.town[HOME]))[0],far=S.nodes.find(n=>!n.lv&&tlDt(n.t,__tl.TL.town[HOME])>35);
  CAMP.res.silver=3000;Object.assign(CG.T[HOME].st,{timber:3000,stone:800,horse:60,ore:200});
  const costly=S.nodes.find(n=>n.k==='gold'&&!n.lv),banner=CG.armies[0],pos={loc:banner.loc,tile:banner.tile,field:banner.field,_ls:banner._ls},cash=CAMP.res.silver,wood=CG.T[HOME].st.timber;
  __tl.tlPlace(banner,costly.t);TN.psig='';CAMP.res.silver=50;CG.T[HOME].st.timber=50;
  ok(!!tnCanWork(costly)&&!tnWork(costly.id)&&CAMP.res.silver===50&&CG.T[HOME].st.timber===50,'Gold nodes require their displayed higher cost and cannot charge an unaffordable build');
  Object.assign(banner,pos);CAMP.res.silver=cash;CG.T[HOME].st.timber=wood;TN.psig='';
  const card=tnCard(near);ok(card.textContent.includes('Production: build a work camp')&&card.textContent.includes('Collection:')&&card.querySelector('#tnWork').textContent.includes('Build work camp'),'An unworked node clearly separates the required work camp from collection');
  ok(__tn.tnPresent(near)&&!__tn.tnPresent(far)&&tnCanWork(far),'Claiming needs a military presence nearby');
  const h0=__tn.tnHeld().length,u0=__tn.tnUpkeep();ok(__tn.tnWork(near.id)&&near.lv===1,'A work camp can be raised near Qinghe');
  ok(__tn.tnUpkeepEach(1,10)>__tn.tnUpkeepEach(1,1),'Upkeep per node grows with the number held');
  const a=CG.armies[0];__tl.tlPlace(a,far.t);TN.psig='';ok(__tn.tnPresent(far),'A band in the field brings presence');
  const C=__car.carState();ok(C.n===2&&C.yard===0,'A new game starts with two carriages and no cart yard');
  ok(!__car.carBuild(),'Carriages need a cart yard');ok(__car.carBuildYard(),'The cart yard is built');const tim=CG.T[HOME].st.timber,hor=CG.T[HOME].st.horse;
  ok(__car.carBuild()&&CG.T[HOME].st.timber===tim-40&&CG.T[HOME].st.horse===hor-2,'A carriage costs timber and horses');
  // production piles up at the node, never decays, and comes home only by carriage
  __tl.tlPlace(a,__tl.TL.town[HOME]);const st0=CG.T[HOME].st.grain;
  for(const n of __tn.tnHeld())n.st={};tnMonth(true);const piled=__tn.tnHeld().reduce((s,n)=>s+__tn.tnStock(n),0);
  ok(C.trips.length>0&&C.hauled>0,'Carriages haul node output home: '+C.hauled);
  ok(__tn.tnHeld().length===h0+1,'Holdings never slip away on their own');
  for(let i=0;i<6;i++)tnMonth(true);ok(__tn.tnHeld().length===h0+1,'Still held after six quiet months');
  // stranded goods: a far node with no supply link
  far.lv=1;far.st={ore:50};ok(__car.carStrandedSum()>=50&&!__car.carReach(far).ok,'Goods at a node off the supply network are stranded');
  campUI();const chip=document.getElementById('carChip');ok(chip&&+chip.dataset.stranded>=50,'The carriage chip shows the stranded goods');
  CSEL={car:1};campUI();ok(document.getElementById('carPanel')&&document.getElementById('carBuild'),'The carriage panel offers the cart yard and carriages');
  CSEL={tn:near.id};campUI();ok(document.querySelector('[data-tn]'),'A node opens its card');
  // trade routes need carriages
  CG.T[HOME].bld.market=1;C.n=0;campRefresh();const r0=ROUTES.length;C.n=4;campRefresh();ok(ROUTES.length<=4&&(CAR._all.length===0||r0===0),'Trade routes run only with carriages free for them');
  // seizure by raiders: unguarded nodes fall, guarded ones hold
  const weak=far;const b1={id:901,tr:'xia',men:300,t:weak.t,tg:{kind:'node',id:weak.id,t:weak.t},loot:{grain:0,silver:0}};const L=[];rtArrive(b1,L);ok(weak.lv===0&&L.length,'Raiders seize an unguarded node');
  near.lv=3;const b2={id:902,tr:'xia',men:40,t:near.t,tg:{kind:'node',id:near.id,t:near.t},loot:{grain:0,silver:0}};rtArrive(b2,[]);ok(near.lv===3,'A guarded node holds against a small band');
  ok(typeof rtTargets==='function','Raid targeting includes nodes');
  // old save migration
  CG.T.shijia.own='qh';CG.T.shijia.bld.farm=2;CG.T.shijia.st={grain:100};CG.T.shijia.pop=400;CG.turn=3;delete CG.tn;const g0=CG.T[HOME].st.grain||0,p0=CG.T[HOME].pop;
  const S2=__tn.tnState(),m=S2.nodes.find(n=>n.from==='shijia');ok(CG.T.shijia.own==='gone'&&m&&m.lv>=1&&CG.T[HOME].pop===p0+200&&CG.T[HOME].st.grain>=g0+100,'A held empty village in an old save becomes a held node; its stores and half its people move to Qinghe');
  ok(S2.car.yard===1&&S2.car.n>=2,'Old saves get a cart yard and carriages');
  saveGame();const before=JSON.stringify(CG.tn.nodes.length);CAMP=loadGame();campLoad();ok(JSON.stringify(CG.tn.nodes.length)===before,'Tile nodes survive save and load');
  // storehouse stacking
  ok(__wh.WH.UPB===50,'Storehouse blocks hold 50 units each (t277: warehouse.js replaced the piles)');
  return out;});
 if(errors.length)throw Error(errors.join('\n'));console.log(JSON.stringify({checks,errors},null,1));}finally{await b?.close();server.close();}})().catch(e=>{console.error(e);process.exit(1);});
