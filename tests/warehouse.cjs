const {chromium}=require('playwright');const {startServer,browserOptions}=require('./server.cjs');
// v0.80 (t277) pallet warehouse: 2.5D unit blocks (50 units each, 3x3x4 per pallet) follow the ledger; porters lift the top
// block off when stock falls and set one on top when it rises; storehouse levels 0-3 = open yard, two halls, 2 floors, 3 floors.
// v0.84 (t281) rendered kit (wh_kit.webp: blocks, pallet, hall bays, roof, stairs); one porter at a pallet at a time; floors fill evenly.
(async()=>{const {server,url}=await startServer();let b;try{b=await chromium.launch(browserOptions());const p=await b.newPage({viewport:{width:1440,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.stack));await p.goto(url,{waitUntil:'load'});
 await p.waitForFunction(()=>typeof sprReady!=='undefined'&&sprReady,null,{timeout:90000});
 const checks=await p.evaluate(async()=>{const out=[],ok=(v,m)=>{if(!v)throw Error(m);out.push(m);};coachSave({off:1,seen:{}});LOGI.on=false;setLang('en');__sw.cstart();if(CG.evQ)CG.evQ.length=0;
  const s=CG.T[HOME],W=__wh,frame=n=>{for(let i=0;i<n;i++){CVIL.t=(CVIL.t||0)+1/30;cvil8Frame(1/30);}};
  for(const k in s.st)if(!['horse'].includes(k))s.st[k]=0;Object.assign(s.st,{grain:900,timber:1460,stone:300,tea:149,salt:51});s.bld.store=1;showCVil(HOME);frame(3);
  const T=W.whTown(HOME);ok(T&&T.G.halls.length===2&&T.G.F===1&&T.P.length===8,'Level 1: two halls side by side, one floor, eight pallets');
  const exp={grain:18,timber:30,stone:6,tea:3,salt:2};ok(Object.entries(exp).every(([k,n])=>W.whShown(T,k)===n),'Block counts match the ledger at 50 units a block '+JSON.stringify(Object.keys(exp).map(k=>W.whShown(T,k))));
  ok(T.P.filter(Boolean).every(q=>q.n<=36)&&T.P.filter(q=>q&&q.k==='timber').length===1,'A pallet holds one good, up to 3x3x4 = 36 blocks');
  ok(W.whSlot(0).L===0&&W.whSlot(9).L===1&&W.whSlot(35).L===3&&W.whSlot(8).r===0&&W.whSlot(0).r===2,'Blocks stack in square layers, back row first, rising layer by layer');
  ok(W.whBlockSprite('tea',2).width>0&&W.whPallet('grain',18,2).width>0,'Block and pallet sprites are cached canvases');
  // withdraw: a porter walks in and lifts the top block off
  s.st.timber-=150;frame(2);ok(T.jobs.some(j=>j.type==='out'&&j.k==='timber'),'Spending timber sends a porter to the timber pallet');ok(W.whShown(T,'timber')===30,'The block stays on the stack until the porter lifts it');
  let picked=false,carried=false,seen=30,dbl=false;for(let i=0;i<600&&W.whShown(T,'timber')>27;i++){frame(1);if(T.P.some((q,pi)=>T.jobs.filter(j=>j.pi===pi&&j.st==='act').length>1))dbl=true;if(T.jobs.some(j=>j.type==='out'&&j.hold))carried=true;const n=W.whShown(T,'timber');if(n<seen){const lifted=T.jobs.filter(j=>j.type==='out'&&j.k==='timber'&&j.hold).length;if(seen-n>lifted)throw Error('a block left the stack without a porter carrying it');seen=n;picked=true;}}
  ok(!dbl,'Only one porter lifts from a pallet at a time (the others wait their turn)');
  ok(picked&&W.whShown(T,'timber')===27,'Each porter takes exactly one block: the stack shrinks to the ledger (27)');
  ok(carried,'Lifted blocks are carried away in the porter\'s hands');
  // deposit
  s.st.tea+=100;frame(2);ok(T.jobs.some(j=>j.type==='in'&&j.k==='tea'&&j.hold),'An arrival sends a porter in carrying a block');
  for(let i=0;i<900&&W.whShown(T,'tea')<5;i++)frame(1);ok(W.whShown(T,'tea')===5,'Blocks are set on top until the stack matches the ledger (5)');
  for(let i=0;i<900&&T.jobs.length;i++)frame(1);ok(!T.jobs.length,'Porters leave once the stacks match');
  // big jumps snap to stay within the lag
  s.st.grain+=1000;frame(1);ok(Math.abs(18+20-(W.whShown(T,'grain')+T.jobs.filter(j=>j.k==='grain'&&j.type==='in'&&!j.done).length))<=0&&38-W.whShown(T,'grain')<=W.WH.LAG,'A big delivery snaps all but the last few blocks, which are carried in');
  // a good runs out: its pallet empties and is freed
  s.st.salt=0;for(let i=0;i<900&&(W.whShown(T,'salt')>0||T.jobs.length);i++)frame(1);ok(!T.P.some(q=>q&&q.k==='salt'),'A good that runs out frees its pallet');
  // floors
  s.bld.store=2;frame(2);let T2=W.whTown(HOME);ok(T2.G.F===2&&T2.P.length===16,'Level 2 adds a second floor (16 pallets)');
  s.bld.store=3;frame(2);T2=W.whTown(HOME);ok(T2.G.F===3&&T2.P.length===24,'Level 3 adds a third floor (24 pallets)');
  for(const k of ['ore','coal','hide','leather','cloth','hemp','silk','paper','herbs','clay'])s.st[k]=400;frame(2);for(let i=0;i<1500&&T2.jobs.length;i++)frame(1);
  const per=[0,1,2].map(f=>T2.G.pal.filter(q=>q.f===f&&T2.P[q.i]).length);ok(Math.max(...per)-Math.min(...per)<=2&&per[2]>0,'Goods are spread evenly over the three floors '+JSON.stringify(per));
  const up=T2.G.pal.filter(q=>q.f>0&&T2.P[q.i]);ok(up.length>0,'Goods spill onto the upper floors when the ground floor is full');
  const uk=T2.P[up[up.length-1].i].k;s.st[uk]-=60;frame(2);const climb=T2.jobs.find(j=>j.k===uk);ok(climb&&climb.P.some(w=>w.f>0)&&T2.G.pal[climb.pi].f>0,'Porters for an upper pallet climb the stairs');
  let onStair=false;for(let i=0;i<600&&T2.jobs.length;i++){frame(1);if(T2.jobs.some(j=>j.f%1===.5))onStair=true;}ok(onStair,'Porters are seen on the stairs between floors');
  s.bld.store=0;frame(2);ok(W.whTown(HOME).G.halls.length===1&&W.whTown(HOME).P.length===4,'Level 0 is an open yard with four pallets');
  // spoils arrivals feed the pallets as porters land them
  ok(W.whTarget(s,HOME,'grain')===Math.ceil(s.st.grain/50),'Without a spoils scene the target is the ledger');
  const g0=W.whTarget(s,HOME,'grain');SPX.cur={id:HOME,out:false,target:{grain:300},tally:{grain:100},pile:{x:900,y:1900},piled:[]};const g1=W.whTarget(s,HOME,'grain');SPX.cur=null;ok(g0-g1===4,'During a spoils scene the pallets only take what the porters have landed so far');
  for(let i=0;i<100&&!W.WH_ART.ok&&!W.WH_ART.failed;i++)await new Promise(r=>setTimeout(r,100));ok(W.WH_ART.ok,'The rendered warehouse kit (wh_kit.webp) loads');
  const need=['pallet','back0','backU','front0','frontU','roof','land','stairR','stairL','pad'];ok(need.every(n=>W.whArt(n)),'Hall bays, roof, stairs, landing, pad and pallet are in the kit');
  ok(['grain','timber','stone','clay','ore','coal','tea','hide','cloth','silk','paper','oil','wine','fish','copper','steel'].every(k=>W.whBlkKey(k)!=='blk_crate_gear'&&W.WH_KIT[W.whBlkKey(k)])&&W.whBlockSprite('timber',3)._ax!=null,'Every good has its rendered block');
  const hot=CVIL.hot.map(h=>h.t).join('\n');ok(/blocks/.test(hot)&&/× 50/.test(hot),'Hovering a pallet reads the good, its amount and its blocks');
  return out;});
 if(errors.length)throw Error(errors.join('\n'));console.log(JSON.stringify({checks,errors},null,1));}finally{await b?.close();server.close();}})().catch(e=>{console.error(e);process.exit(1);});
