const {chromium}=require('playwright');const {startServer,browserOptions}=require('./server.cjs');
// v0.70 (t267) the Jin war depends on army mix, tech and fortification; the Jin host is known only through intel.
(async()=>{const {server,url}=await startServer();let b;try{b=await chromium.launch(browserOptions());const p=await b.newPage({viewport:{width:1440,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.stack));await p.goto(url,{waitUntil:'load'});
 const checks=await p.evaluate(()=>{const out=[],ok=(v,m)=>{if(!v)throw Error(m);out.push(m);};coachSave({off:1,seen:{}});LOGI.on=false;setLang('en');__sw.cstart();if(CG.evQ)CG.evQ.length=0;
  const J=__jw.JW;ok(['xbowtech','stakes','thunder'].every(k=>LORE.tech.list.some(t=>t.id===k)),'Crossbow workshop, field stakes and thunderclap bombs are researchable');
  // matchup: mix beats numbers
  const comp=J.COMP.east,F=(spec)=>spec.map(([t,n,q=1])=>({t,n:n*8,q,src:'own'}));
  const bad=__jw.match(F([['mil',2000],['arch',1500]]),comp,{walls:0});const good=__jw.match(F([['spear',400],['dao',100],['xbow',400],['cav',200],['fire',100]]),comp,{walls:0});
  ok(good.D>bad.D*0.9&&good.N<bad.N*.4,'A field army one third the size but well mixed is worth as much as a large badly mixed one');
  ok(bad.why[0].v<0&&/no spears/.test(bad.why.map(w=>w.en).join()),'The badly mixed army is told: no spears, the line was ridden down');
  const nohorse=__jw.match(F([['spear',600],['xbow',400]]),comp,{walls:0});ok(nohorse.why.some(w=>/Guaizi Ma rolled the flanks/.test(w.en))&&nohorse.pen.gm<1,'Without cavalry the Guaizi Ma roll the flanks');
  const walls=__jw.match(F([['spear',400],['xbow',400],['cav',100]]),comp,{walls:3,siege:true}),open=__jw.match(F([['spear',400],['xbow',400],['cav',100]]),comp,{walls:0,siege:true});ok(walls.D>open.D*1.3&&walls.why.some(w=>/crossbows on the walls broke/.test(w.en)),'Walls multiply crossbows and spears against the Iron Pagoda');
  const t0=__jw.match(F([['xbow',500],['spear',400],['fire',100]]),comp,{walls:3,siege:true}).D;CG.tech.done.xbowtech=1;CG.tech.done.powder=1;CG.tech.done.thunder=1;CG.tech.done.drill=1;const t1=__jw.match(F([['xbow',500],['spear',400],['fire',100]]),comp,{walls:3,siege:true});
  ok(t1.D>t0*1.25&&t1.why.some(w=>/thunderclap/.test(w.en)),'Crossbow, gunpowder and thunderclap tech multiply the same men');for(const k of ['xbowtech','powder','thunder','drill'])delete CG.tech.done[k];
  const u=newUnit('xbow',100,{loc:{v:HOME}});u.arm=0;u.wq=1;const f0=__jw.forces(HOME,{units:[u]})[0].q;u.arm=2;u.wq=3;ok(__jw.forces(HOME,{units:[u]})[0].q>f0*1.3,'Armour and smithy weapon quality multiply a company');
  ok(J.MIX.yao.cav>.5&&J.MIX.zhong.xbow>.4&&J.MIX.trib.mil>.5,'Allied blocs bring their own mix: Yao horse, Zhong crossbows, tributary militia');
  // intel: unknown by default
  ok(__jw.estimate().men===null&&__jw.estimate().conf===0,'The Jin host is unknown by default');
  CAMP.res.silver=1000;let fails=0,fakes=0,real=0;Math.random=(()=>{let s=7;return ()=>{s=(s*16807)%2147483647;return s/2147483647;};})();
  for(let i=0;i<40;i++){const r=__jw.buy('scout');if(r?.failed)fails++;else if(r?.fake)fakes++;else if(r)real++;if(CAMP.res.silver<40)CAMP.res.silver=1000;}ok(fails>0&&real>fails,'Silver buys scouts; some never come back');
  CG.jw.rep=[];CAMP.res.silver=500;const s0=CAMP.res.silver;const sp=__jw.buy('spy');ok(CAMP.res.silver===s0-200,'Spies in the Jin camps cost 200 silver');
  CG.jw.rep=[];const m1=__jw.make('merchant',.6,0,['men','comp','time'],false);const E1=__jw.estimate();ok(E1.men>0&&E1.conf>.4&&E1.conf<.7&&E1.hi-E1.lo>E1.men*.4&&!E1.route,'One merchant report gives a wide range with fair confidence and no route');
  for(let i=0;i<3;i++)__jw.make('spy',.85,0,['men','comp','route','time'],false);const E2=__jw.estimate();ok(E2.conf>.9&&E2.hi-E2.lo<E1.hi-E1.lo&&E2.route&&E2.comp,'Several spy reports narrow the range and name route and composition');
  const T=__jw.truth();ok(Math.abs(E2.men-T.men)/T.men<.3,'Good intel converges on the true host');
  // decay
  const at=CG.turn;CG.turn+=3;const E3=__jw.estimate();ok(E3.conf<E2.conf,'Intel goes stale and confidence decays');CG.turn=at;
  // blocs and court, with bias
  CG.jw.rep=[];ok(!__jw.askBloc('tong'),'A bloc without standing shares nothing');sfState().rel.tong=90;stState().stance.tong='court';const tr=__jw.askBloc('tong');ok(tr&&tr.bias<0,'A friendly dove bloc shares reports but plays the Jin down');
  sfState().rel.liu=90;stState().stance.liu='court';const lr=__jw.askBloc('liu');ok(lr&&lr.bias>0,'A hawk bloc inflates the Jin');
  CG.fav=CG.fav||{pts:0};CG.fav.pts=5;ok(!__jw.askCourt('fav'),'The court shares nothing without favour');CG.fav.pts=30;const cr=__jw.askCourt('fav');ok(cr&&CG.fav.pts===20,'With favour the Privy Council shares its reports for a price');
  CG.jw.rep=[];__jw.make('scout',.4,0,['men','route','time'],false);CG.fav.pts=30;const f0p=CG.fav.pts;ok(__jw.askCourt('intel')&&CG.fav.pts===f0p,'Your own fresh intel can be traded instead');
  // wrong intel misleads
  CG.jw.rep=[];__jw.make('tong',.9,-.6,['men','comp'],false);ok(__jw.prep().m<1,'Wrong (dove) intel leaves the defenders prepared for the wrong threat');
  CG.jw.rep=[];for(let i=0;i<3;i++)__jw.make('spy',.85,0,['men','comp','route','time'],false);ok(__jw.prep().m>1,'Accurate intel prepares the right road');
  // panel
  CG.jw.rep=[];let m=__ja.open();ok(m.querySelector('#jwIntel')&&/\?/.test(m.querySelector('.jw-range').textContent)&&m.querySelector('[data-jw-conf]').dataset.jwConf==='0','The readiness panel shows an unknown Jin host with zero confidence');
  ok(!m.querySelector('#jwMatch,.jw-mrow,.ja-gauge')&&!/odds|matchup|worth|×|needed/i.test(m.textContent)&&m.querySelectorAll('.jw-trow').length===4,'(t270) The readiness panel hides the matchup: no counter-value table, odds or needed-strength comparison; it lists the soldier types in the host');ok(m.querySelectorAll('.jw-act .btn').length>=4,'Intel actions: scouts, informants, spies and the court');m.remove();
  for(let i=0;i<3;i++)__jw.make('spy',.85,0,['men','comp','route','time'],false);m=__ja.open();ok(+m.querySelector('[data-jw-conf]').dataset.jwConf>=90&&/\d–\d/.test(m.querySelector('.jw-range').textContent.replace(/,/g,'')),'With intel the panel shows a narrow range and high confidence');ok(/Iron Pagoda/.test(m.textContent)&&/~\d/.test(m.querySelector('[data-jw-type="ip"]').textContent.replace(/,/g,''))&&/Guaizi Ma/.test(m.textContent),'(t270) With a reported mix the Intel card estimates the count of each soldier type');m.remove();
  // map label hides the true numbers
  CG.jw.rep=[];const col=jinArmy(['测试','Test column'],7000,['taiyuan','longde'],1);ok(__jw.menLabel(col)==='?'||/~/.test(__jw.menLabel(col)),'Distant Jin columns show "?" on the map unless scouted');
  // battle result reasons
  showCamp();const site=CL.terr.find(t=>owned(t.id)).id;const army=CG.armies[0];army.loc=site;const col2=jinArmy(['测试','Test column'],600,[site,'kaifeng'],1);const q={type:'def',terr:site,army:army.id,jin:col2.id};
  const r=autoResolve(q);campBattleToast(r);const d=[...campEl().querySelectorAll('.panel.modal')].pop();ok(r.jw&&r.jw.why.length&&d.querySelector('.jw-result li')&&!/\d\.\d|×|%/.test(d.querySelector('.jw-result').textContent),'The Jin battle result lists short narrative reasons with no odds numbers');d.remove();
  saveGame();const st=JSON.stringify(CG.jw);CAMP=loadGame();campLoad();ok(JSON.stringify(CG.jw)===st,'Intel reports and the last battle survive save and load');
  delete CG.jw;ok(__jw.state().rep.length===0&&__jw.estimate().men===null,'Old saves without intel start with an unknown host');
  return out;});
 const m=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});m.on('pageerror',e=>errors.push(e.stack));await m.goto(url,{waitUntil:'load'});
 checks.push(...await m.evaluate(()=>{coachSave({off:1,seen:{}});LOGI.on=false;setLang('en');__sw.cstart();if(CG.evQ)CG.evQ.length=0;showCamp();const md=__ja.open();const r=md.getBoundingClientRect(),i=md.querySelector('#jwIntel').getBoundingClientRect();if(!(r.width<=390&&i.right<=391))throw Error('phone intel layout '+r.width+' '+i.right);return ['On a phone the intel and matchup sections fit the screen'];}));
 if(errors.length)throw Error(errors.join('\n'));console.log(JSON.stringify({checks,errors},null,1));}finally{await b?.close();server.close();}})().catch(e=>{console.error(e);process.exit(1);});
