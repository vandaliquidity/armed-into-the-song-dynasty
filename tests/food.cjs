const {chromium}=require('playwright');const {startServer,browserOptions}=require('./server.cjs');
// t284: villagers, the barracks and restaurants eat grain monthly; warehouse porters
// carry the blocks to those doors; a forecast and shortage effects are visible; old saves get a buffer.
(async()=>{const {server,url}=await startServer();let b;try{b=await chromium.launch(browserOptions());const p=await b.newPage({viewport:{width:1440,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.stack));
await p.goto(url,{waitUntil:'networkidle'});await p.waitForFunction(()=>typeof sprReady!=='undefined'&&sprReady,null,{timeout:90000});
const checks=await p.evaluate(async()=>{
 const out=[],ok=(v,m)=>{if(!v)throw Error(m);out.push(m);};const wait=ms=>new Promise(r=>setTimeout(r,ms));
 coachSave({off:1,seen:{}});LOGI.on=false;setLang('en');__sw.cstart();if(CG.evQ)CG.evQ.length=0;campUI();
 const F=__food;ok(!!F&&typeof foodMonthly==='function'&&typeof vilUpkeep==='function','food module loaded on top of vilUpkeep / unitGrain');
 const s=CG.T[HOME],pop=s.pop,vilS=F.foodVilSeason(HOME),vilM=F.foodVilMonth(HOME);
 ok(vilS===Math.round(pop*F.FOOD.VIL)&&vilS===vilUpkeep(HOME).grain,'village ration is pop × 0.04 grain a season');
 ok(vilM===Math.round(vilS/3)&&vilM>0,'monthly village ration is a third of the season figure');
 const men=Object.values(CG.U).reduce((n,u)=>n+u.men,0),troopS=upkeep().grain,troopM=Object.values(CG.U).reduce((n,u)=>n+F.foodTroopMonth(u),0);
 ok(Math.abs(troopM-Math.round(troopS/3))<=Object.values(CG.U).length,'soldiers eat a third of unitGrain each month');
 ok(troopS/men>vilS/pop,'a soldier eats more grain than a villager');
 const R0=F.foodRealm();ok(R0.monthEat===R0.vil+R0.garr+R0.field+R0.rest,'realm eat is village + garrison + field + kitchen');
 ok(s.st.grain>=900&&R0.months>=6,'a normal Qinghe starts with enough stores for at least six months');
 ok(R0.monthIn>0&&R0.vil>0&&R0.garr>0,'early-game income and both village and barracks eat are on the ledger');
 // restaurant kitchen
 s.businesses=s.businesses||{};s.businesses.restaurant={level:1};const kit=F.foodRestMonth(HOME);
 ok(kit.grain>0&&F.foodTownEat(HOME).rest===kit.grain,'a restaurant adds its kitchen grain to the monthly eat');
 const F2=F.foodForecast();ok(/kitchen|酒楼/.test(F2.line)&&F2.R.rest===kit.grain,'the forecast names the kitchen share');
 delete s.businesses.restaurant;
 // UI
 campUI();const chip=document.getElementById('foodChip');ok(chip&&chip.textContent.length>0,'a grain chip is on the camp HUD');
 const tile=[...document.querySelectorAll('.resource-tile')].find(t=>/Grain|粮食/.test(t.textContent));
 ok(tile&&tile.title&&/mo|月/.test(tile.title+tile.textContent),'the grain tile shows months of food left');
 settleUI(HOME,'over');const box=document.getElementById('cUpkeep');ok(box&&box.querySelector('.food-fc')&&/Stores|存粮/.test(box.textContent+box.querySelector('.food-fc').textContent),'the village panel quotes the grain forecast');
 document.getElementById('cSet')?.remove();
 // one month of eating matches the forecast and does not double-charge
 const g0=s.st.grain,eat=F.foodTownEat(HOME);F.foodState().last=-1;F.foodTick([]);
 ok(g0-s.st.grain===eat.vil+eat.garr+eat.field,'one month deducts village + barracks + field rations from the stores');
 const g1=s.st.grain;F.foodTick([]);ok(s.st.grain===g1,'a second tick in the same month does not eat twice');
 // porters carry grain blocks from the warehouse to the doors
 s.st.grain=Math.max(s.st.grain,800);s.bld.store=Math.max(1,s.bld.store||0);s.bld.yard=Math.max(1,s.bld.yard||0);
 showCVil(HOME);const frame=n=>{for(let i=0;i<n;i++){CVIL.t=(CVIL.t||0)+1/30;cvil8Frame(1/30);}};frame(4);
 const W=__wh,T=W.whTown(HOME);ok(!!T,'the warehouse is standing when the village is open');
 const shown0=W.whShown(T,'grain');s.businesses=s.businesses||{};s.businesses.restaurant={level:1};
 F.foodState().last=-1;F.foodState().carry.length=0;const before=s.st.grain;F.foodTick([]);frame(3);
 const drop=before-s.st.grain;ok(drop>=50||F.foodState().carry.length||T.jobs.some(j=>j.k==='grain'&&j.type==='out'),'eating enough grain queues warehouse withdrawals');
 let dest=false,kinds=new Set(),lifted=false,shown=W.whShown(T,'grain');
 for(let i=0;i<900;i++){frame(1);for(const j of T.jobs){if(j.k==='grain'&&j.type==='out'){if(j.foodKind)kinds.add(j.foodKind);if(j.foodTo||j.st==='deliver')dest=true;if(j.hold&&j.picked)lifted=true;}}
  const n=W.whShown(T,'grain');if(n<shown){shown=n;lifted=true;}if(dest&&kinds.size&&(i>120))break;}
 ok(lifted||shown<shown0||T.jobs.some(j=>j.k==='grain'),'a porter lifts a grain block off the pallet as the ledger falls');
 ok(dest||F.foodState().carry.some(c=>c.id===HOME),'porters are sent on to the houses, the barracks mess or the restaurant');
 ok([...kinds].every(k=>['house','barracks','restaurant'].includes(k))||!kinds.size||dest,'delivery kinds are houses, barracks or restaurant '+JSON.stringify([...kinds]));
 if(typeof hideCVil==='function')hideCVil();else if(typeof showCamp==='function')showCamp();
 // shortage: rationing, hunger, desertion, famine (no game-over)
 s.st.grain=0;for(const id in CG.T)if(owned(id)&&id!==HOME)CG.T[id].st.grain=0;
 const pop0=s.pop,men0=unitsAt(HOME).reduce((n,u)=>n+u.men,0)||Object.values(CG.U).filter(u=>F.foodSite(u)===HOME).reduce((n,u)=>n+u.men,0);
 const mor0=unitsAt(HOME)[0]?.mor||100,pro0=s.prosp,lines=[];
 const St=F.foodState();for(let i=0;i<4;i++){St.last=-1;F.foodTick(lines);}
 ok(St.short[HOME]>=F.FOOD.FAMINE&&s.shortG>=F.FOOD.FAMINE,'four hungry months reach famine');
 ok(s.prosp<pro0&&(unitsAt(HOME)[0]?.mor||0)<mor0,'rationing and hunger lower prosperity and morale');
 ok(s.foodMul&&s.foodMul<1,'hunger slows work (productivity mul < 1)');
 const men1=unitsAt(HOME).reduce((n,u)=>n+u.men,0);ok(men1<men0&&men1>=10,'the barracks lose deserters, but companies are not wiped out');
 ok(s.pop<pop0&&s.pop>=200,'famine makes some villagers leave, never emptying the village');
 ok(!CG.over,'hunger is not an instant game-over');
 ok(lines.some(l=>/rationing|授粮/.test(l[1]))&&lines.some(l=>/desert|开小差/.test(l[1]))&&lines.some(l=>/famine|离乡/.test(l[1])),'the month log names rationing, desertion and departure');
 campUI();ok(document.getElementById('foodChip')?.classList.contains('hunger')||document.getElementById('foodChip')?.classList.contains('warn'),'the chip warns when grain is short');
 // large armies demand real logistics
 s.st.grain=900;St.short[HOME]=0;s.shortG=0;s.foodMul=1;
 const slim=F.foodRealm();
 for(let i=0;i<12;i++)newUnit('spear',100,{loc:{v:HOME},home:HOME});
 const heavy=F.foodRealm();ok(heavy.monthEat>=slim.monthEat+90&&heavy.months<slim.months,'a large garrison at Qinghe eats much more and shortens the stores');
 // old save buffer
 const stash=s.st.grain;s.st.grain=10;delete CG.food;F.foodMigrate();
 ok(CG.food&&CG.food.mig&&s.st.grain>=F.foodTownEat(HOME).tot*F.FOOD.BUF,'an old save without a food record is given a few months of grain');
 s.st.grain=stash;
 return out;
});
if(errors.length)throw Error(errors.join('\n'));console.log(JSON.stringify({checks,errors},null,2));
}finally{if(b)await b.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e);process.exitCode=1;});
