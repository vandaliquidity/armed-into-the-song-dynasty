'use strict';
// v0.70 (t267) The Jin war is not a numbers game, and the Jin host is not known for free.
//  1. Matchup model. The Jin host is built around heavy cavalry: 铁浮屠 Iron Pagoda heavy horse, 拐子马 Guaizi Ma flanking horse
//     archers, Han/Bohai foot levies and siege engines. Every Song troop type has a value per man against each component
//     (spears/Zhanma blades stop the heavy charge, Divine Arm crossbows break it best behind walls or stakes, our own horse
//     screens the flanks, fire weapons and thunderclap bombs wreck siege engines). Bad mixes are punished (no spears: the line
//     is ridden down; no horse: the flanks are rolled), tech multiplies (weapon quality, armour, drill, crossbow workshop,
//     gunpowder, flintlocks, thunderclap bombs, field stakes) and walls/stakes multiply the missile and anti-cavalry arms.
//     The result is a defence in "Jin men" that replaces raw strength at Kaifeng, in town sieges and in auto-resolved Jin battles,
//     with a sorted list of reasons shown in the readiness panel and the battle report.
//  2. Intel. The Jin size, composition, route and timing are unknown by default. Silver buys scouts, merchant informants and
//     spies (each can fail or be fed false reports); blocs with standing and the court (with favour) share reports, sometimes
//     for a price or in exchange for your own; hawks inflate and doves play the Jin down; reports go stale. The readiness
//     panel plans against the estimate, and good intel at the moment of battle prepares the right road (wrong intel does not).
const JW={V:1,K:8,NORM:1.345,TH:{ip:3,gm:1.6,lv:.7,sg:1},C:['ip','gm','lv','sg'],
 NM:{ip:['铁浮屠','Iron Pagoda'],gm:['拐子马','Guaizi Ma'],lv:['汉儿·渤海步卒','Han/Bohai levies'],sg:['攻城器械','siege engines']},
 VAL:{spear:{ip:1.6,gm:.6,lv:1,sg:.2},dao:{ip:1.5,gm:.5,lv:1.1,sg:.2},fire:{ip:1.4,gm:.5,lv:1,sg:1},xbow:{ip:1.3,gm:1,lv:1,sg:.6},
  arch:{ip:.35,gm:.9,lv:1,sg:.3},cav:{ip:.5,gm:1.5,lv:1.2,sg:.2},mil:{ip:.4,gm:.3,lv:.7,sg:.2},_:{ip:.5,gm:.5,lv:.8,sg:.2}},
 AC:{spear:1,dao:.85,fire:.5,mil:.2},MS:{xbow:1,arch:.6,fire:.3},CV:{cav:1},
 COMP:{east:{ip:.18,gm:.34,lv:.40,sg:.08},west:{ip:.12,gm:.26,lv:.47,sg:.15},avg:{ip:.15,gm:.30,lv:.45,sg:.10}},
 MIX:{liu:{spear:.4,xbow:.3,dao:.1,cav:.2},yao:{cav:.55,arch:.25,spear:.2},zhong:{xbow:.45,spear:.35,dao:.1,cav:.1},tong:{spear:.35,xbow:.25,mil:.25,cav:.15},
  trib:{mil:.55,spear:.3,arch:.15},garr:{spear:.45,xbow:.25,arch:.1,mil:.12,cav:.08},merc:{spear:1}},
 PRIOR:[10000,80000],DECAY:.15,
 SPY:{scout:{zh:'边境斥候',en:'Border scouts',silver:40,acc:.4,fail:.2,fake:.05,f:['men','route','time']},
  merchant:{zh:'商队耳目',en:'Merchant informants',silver:90,acc:.6,fail:.1,fake:.12,f:['men','comp','time']},
  spy:{zh:'金营细作',en:'Spies in the Jin camps',silver:200,acc:.85,fail:.15,fake:.06,f:['men','comp','route','time']}},
 BIAS:{liu:.3,yao:0,zhong:-.05,tong:-.4},BIASN:{liu:['主战，夸大敌情','hawk: inflates'],yao:['马商，大致可靠','horse traders: fair'],zhong:['宿将，略为保守','veterans: a little low'],tong:['主和，淡化敌情','dove: downplays']}};
// tech that only matters against the Jin
for(const t of [{id:'xbowtech',zh:'神臂弓作坊',en:'Divine Arm crossbow workshop',by:'eng',c:60,s:3,d:['神臂弓手对金军+30%','Divine Arm crossbowmen +30% against the Jin']},
 {id:'stakes',zh:'拒马与鹿角',en:'Chevaux-de-frise & abatis',by:'lead',c:40,s:2,d:['野战设拒马：枪阵与弩手对铁骑更强','Field stakes anywhere: spears and crossbows stand firmer against heavy horse']},
 {id:'thunder',zh:'霹雳炮与旋风砲',en:'Thunderclap bombs & traction trebuchets',by:'eng',c:80,s:6,req:'powder',d:['守城摧毁金军攻具，火器对金军+30%','Wreck Jin siege engines from the walls; fire weapons +30% against the Jin']}])
 if(!LORE.tech.list.some(x=>x.id===t.id))LORE.tech.list.push(t);
function jwState(){if(!CG)return null;const S=CG.jw||(CG.jw={v:JW.V,rep:[],last:null,id:1});S.rep=S.rep||[];return S;}
function jwAbs(){return historyAbsoluteMonth();}
function jwRnd(){return Math.random();}
// ---- the true Jin host
function jwColComp(a){if(!a.comp)a.comp={...JW.COMP[/Zonghan/.test(a.name?.[1]||'')?'west':/Zongwang/.test(a.name?.[1]||'')?'east':'avg']};return a.comp;}
{const old=jinArmy;jinArmy=function(){const a=old.apply(this,arguments);try{jwColComp(a);}catch(e){}return a;};}
function jwMixComp(cols){const c={ip:0,gm:0,lv:0,sg:0};let n=0;for(const a of cols){const k=jwColComp(a);for(const x of JW.C)c[x]+=k[x]*a.men;n+=a.men;}if(!n)return {...JW.COMP.avg};for(const x of JW.C)c[x]/=n;return c;}
function jwTruth(){const j=jinState();let cols=j.second?j.armies.filter(a=>a.phase===2&&!a.defeated&&!['withdrawn','retreat'].includes(a.state)):[];
 const men=j.second?cols.reduce((n,a)=>n+a.men,0):(typeof jaJinPlanned==='function'?jaJinPlanned():22000)+(CG.ja&&!CG.ja.mob?Object.values(CG.ja.defect||{}).reduce((a,b)=>a+b,0):0);
 const comp=cols.length?jwMixComp(cols):{ip:.155,gm:.31,lv:.43,sg:.105};const route=cols.length&&cols.every(a=>/Zongwang/.test(a.name[1]))?'east':cols.length&&cols.every(a=>/Zonghan/.test(a.name[1]))?'west':'both';
 return {men:Math.max(0,men),comp,route,time:1126*12+10};}
// ---- intel reports
function jwNoise(acc){return (jwRnd()+jwRnd()+jwRnd()-1.5)*(1-acc)*.9;}
function jwMakeReport(src,acc,bias,fields,fake){const T=jwTruth(),now=jwAbs(),r={id:jwState().id++,src,at:now,acc,bias:bias||0,f:fields,second:!!jinState().second};
 if(fake){r.men=Math.round(T.men*(jwRnd()<.5?.35+jwRnd()*.25:1.8+jwRnd()*.8));r.comp={ip:.05,gm:.15,lv:.7,sg:.1};if(jwRnd()<.5)r.comp={ip:.3,gm:.4,lv:.25,sg:.05};r.route=['east','west','both'][(['east','west','both'].indexOf(T.route)+1)%3];r.time=T.time+(jwRnd()<.5?-5:6);r.fake=1;}
 else{r.men=Math.round(T.men*(1+r.bias)*(1+jwNoise(acc)));const c={};let s=0;for(const x of JW.C){c[x]=Math.max(.02,T.comp[x]*(1+jwNoise(acc)*1.4));s+=c[x];}for(const x of JW.C)c[x]=+(c[x]/s).toFixed(3);r.comp=c;
  r.route=jwRnd()<acc?T.route:['east','west','both'][Math.floor(jwRnd()*3)];r.time=T.time+Math.round(jwNoise(acc)*8);}
 r.men=Math.round(r.men/100)*100;for(const k of ['men','comp','route','time'])if(!fields.includes(k))delete r[k];jwState().rep.unshift(r);jwState().rep.length=Math.min(16,jwState().rep.length);return r;}
function jwFresh(r){const age=jwAbs()-r.at;let f=age<=2?1:Math.max(0,1-JW.DECAY*(age-2));if(!r.second&&jinState().second)f*=.5;return f;}
function jwEstimate(){const S=jwState(),reps=S.rep.filter(r=>jwFresh(r)>0);let wm=0,sm=0,miss=1;const comp={ip:0,gm:0,lv:0,sg:0};let wc=0,rt={},tm=0,wt=0;const srcs=[];
 for(const r of reps){const w=r.acc*jwFresh(r);if(r.men!=null){sm+=r.men*w;wm+=w;miss*=1-w;}if(r.comp){for(const x of JW.C)comp[x]+=r.comp[x]*w;wc+=w;}if(r.route){rt[r.route]=(rt[r.route]||0)+w;}if(r.time!=null){tm+=r.time*w;wt+=w;}if(!srcs.includes(r.src))srcs.push(r.src);}
 if(techOn('signal')&&jinState().second){const T=jwTruth();rt[T.route]=(rt[T.route]||0)+.7;tm+=T.time*.7;wt+=.7;}
 const conf=Math.min(.95,1-miss);if(!wm)return {conf:0,men:null,lo:JW.PRIOR[0],hi:JW.PRIOR[1],comp:null,route:null,time:null,srcs,reps};
 const men=Math.round(sm/wm/100)*100,hw=men*(.07+.75*(1-conf));if(wc)for(const x of JW.C)comp[x]=comp[x]/wc;
 const route=Object.keys(rt).sort((a,b)=>rt[b]-rt[a])[0]||null;return {conf,men,lo:Math.max(1000,Math.round((men-hw)/500)*500),hi:Math.round((men+hw)/500)*500,comp:wc?comp:null,compConf:Math.min(.95,wc),route,time:wt?Math.round(tm/wt):null,srcs,reps};}
function jwSrcName(src){if(JW.SPY[src])return [JW.SPY[src].zh,JW.SPY[src].en];if(SF_DEF[src])return [SF_DEF[src].zh,SF_DEF[src].en];if(src==='court')return ['枢密院','Privy Council'];return [src,src];}
function jwBuy(tier){const t=JW.SPY[tier];if(!t||(CAMP.res.silver||0)<t.silver)return null;CAMP.res.silver-=t.silver;const x=jwRnd();
 if(x<t.fail){cgLog('🕵',Tz(`${t.zh}一去不返（银-${t.silver}）`,`${t.en} never came back (-${t.silver} silver)`));return {failed:1};}
 const r=jwMakeReport(tier,t.acc,0,t.f,x<t.fail+t.fake);cgLog('🕵',Tz(`${t.zh}带回金军情报（银-${t.silver}）`,`${t.en} bring back word of the Jin (-${t.silver} silver)`));return r;}
// blocs share what they know with friends; the court with those it trusts
function jwBlocOffer(k){const s=typeof jaStanding==='function'?jaStanding(k):0;if(s>=60)return {k,price:null,ok:true};if(s>=25)return {k,price:{silver:40,alt:'intel'},ok:true};return {k,ok:false,s};}
function jwOwnFresh(){return jwState().rep.find(r=>JW.SPY[r.src]&&jwFresh(r)>=.7&&!r.traded);}
function jwAskBloc(k,pay){const o=jwBlocOffer(k);if(!o.ok)return null;if(o.price){if(pay==='intel'){const mine=jwOwnFresh();if(!mine)return null;mine.traded=1;sfAdd(k,3,'intel');}else{if((CAMP.res.silver||0)<o.price.silver)return null;CAMP.res.silver-=o.price.silver;}}
 const acc=k==='zhong'?.7:k==='yao'?.6:.5;const r=jwMakeReport(k,acc,JW.BIAS[k]||0,['men','comp','route'],jwRnd()<.05);cgLog('📜',Tz(`${SF_DEF[k].zh}与清河分享金军军情`,`The ${SF_DEF[k].en} share their reports on the Jin`));return r;}
function jwCourtOffer(){const pts=CG.fav?.pts??0,free=pts>=60,ok=pts>=20;return {ok,free,pts,cost:free?0:10};}
function jwAskCourt(pay){const o=jwCourtOffer();if(!o.ok)return null;if(!o.free){if(pay==='intel'){const mine=jwOwnFresh();if(!mine)return null;mine.traded=1;}else{if((CG.fav.pts||0)<o.cost)return null;CG.fav.pts-=o.cost;}}
 const hawk=jwRnd()<.5,r=jwMakeReport('court',.7,hawk?.25:-.3,['men','comp','route','time'],false);r.hawk=hawk;cgLog('📜',Tz(`枢密院抄送金军军情（${hawk?'主战派':'主和派'}所撰）`,`The Privy Council copies you its Jin reports (written by the ${hawk?'war':'peace'} party)`));return r;}
// ---- matchup model
function jwFort(id){if(id==='kaifeng')return 3;const s=CG.T[id],d=CT[id];let w=(s?.bld?.wall||0);if(d?.kind==='city')w=Math.max(w,2);else if(d?.kind==='fort')w=Math.max(w,2);else if(d?.kind==='town')w=Math.max(w,1);return Math.min(3,w);}
function jwTypeTech(t){let m=techOn('drill')?1.08:1;if(t==='xbow'&&techOn('xbowtech'))m*=1.3;if(t==='fire'){if(techOn('powder'))m*=1.2;if(techOn('flint'))m*=1.25;if(techOn('thunder'))m*=1.3;}return m;}
function jwUnitQ(u){const m=unitMul(u);return m.hpMul*.5+m.dmgMul*.5;}
function jwUnitsAt(id){return Object.values(CG.U).filter(u=>u&&u.men>0&&u.tm!==1&&(id==null||unitSite(u)===id||(u.loc?.a&&CG.armies.find(a=>a.id===u.loc.a)?.loc===id)));}
function jwMix(k){return JW.MIX[k]||JW.MIX.trib;}
// forces: [{t,n (Jin-scale men),q,src}]
function jwForces(id,o={}){const F=[];const units=o.units||jwUnitsAt(o.all?null:id);for(const u of units)F.push({t:u.type,n:u.men*JW.K,q:jwUnitQ(u),src:u.merc?'merc':'own'});
 const add=(mix,men,q,src)=>{for(const t in mix)if(men*mix[t]>0)F.push({t,n:men*mix[t]*JW.K,q,src});};
 if(o.allies)for(const p of o.allies)add(jwMix(p.k),p.men,p.q,p.k);else if(typeof jaHere==='function')for(const c of jaHere(id))add(jwMix(c.k),c.men,c.q,c.k);
 if(o.garrison!==false){const g=CG.T[id]?.songGarrison?.men||0;if(g)add(JW.MIX.garr,g,1,'garr');}
 if(id==='kaifeng'&&o.aid!==false){const a=historyAid();const cb=Math.min(a.crossbows||0,2000);if(cb)F.push({t:'xbow',n:cb*20,q:1,src:'aid'});}
 return F;}
function jwMatch(F,comp,o={}){const walls=o.walls||0,stakes=techOn('stakes'),siege=!!o.siege,c={...comp};if(!siege){c.sg=0;}let cs=0;for(const x of JW.C)cs+=c[x];for(const x of JW.C)c[x]/=cs||1;
 let thAvg=0;for(const x of JW.C)thAvg+=c[x]*JW.TH[x];const w={};for(const x of JW.C)w[x]=c[x]*JW.TH[x]/thAvg;
 let N=0,ac=0,ms=0,cv=0,xb=0;let NA=0;for(const f of F){if(f.src==='aid'){NA+=f.n;continue;}N+=f.n;if(f.t==='xbow')xb+=f.n;ac+=f.n*(JW.AC[f.t]||0);ms+=f.n*(JW.MS[f.t]||0);cv+=f.n*(JW.CV[f.t]||0);}if(!N&&NA){N=NA;ms=xb=NA;}
 const sh={ac:N?ac/N:0,ms:N?ms/N:0,cv:N?cv/N:0},pen={ip:1,gm:1,lv:1,sg:1},why=[];const R=(v,zh,en,x)=>why.push({v,zh,en,x});
 if(N){if(sh.ac<.15){pen.ip*=.45;R(-3,'无枪阵：阵线被铁浮屠踏破','no spears: the line was ridden down by the Iron Pagoda','ip');}else if(sh.ac<.25){pen.ip*=.75;R(-1.5,'枪阵单薄，在铁浮屠冲击下弯曲','a thin spear line bent under the Iron Pagoda','ip');}else R(1,'长枪与斩马刀挡住了铁浮屠','long spears and Zhanma blades held the Iron Pagoda','ip');
  if(sh.ms<.12){pen.ip*=.75;pen.gm*=.8;R(-1.5,'弩手太少，无法在冲锋前击溃敌骑','too few crossbows to break the charge before it struck','ip');}
  else if(sh.ms>=.22&&(walls||stakes)&&xb<.5*ms){pen.ip*=1.05;R(.7,walls?'城头箭雨削弱了冲锋':'拒马后的箭雨削弱了冲锋',walls?'massed archery from the walls thinned the charge':'massed archery behind stakes thinned the charge','ip');}
  else if(sh.ms>=.22&&(walls||stakes)){pen.ip*=1.15;R(2,walls?'神臂弓依托城墙击溃了铁浮屠的冲锋':'神臂弓依托拒马击溃了铁浮屠的冲锋',walls?'Divine Arm crossbows on the walls broke the Iron Pagoda charge':'Divine Arm crossbows behind stakes broke the Iron Pagoda charge','ip');}
  if(sh.cv<.06){pen.gm*=.6;R(-2,'没有自己的骑兵：拐子马包抄了两翼','no horse of our own: the Guaizi Ma rolled the flanks','gm');}else if(sh.cv>=.12){pen.gm*=1.1;R(1,'我军骑兵护住两翼并追击溃敌','our cavalry screened the flanks and rode down the rout','gm');}
  if(siege){const thunder=techOn('thunder'),fire=F.some(f=>f.t==='fire');if(thunder){pen.sg*=1.4;R(1.5,'霹雳炮与旋风砲摧毁了金军攻具','thunderclap bombs and trebuchets wrecked the Jin siege engines','sg');}else if(!fire){pen.sg*=.8;R(-.5,'缺少火器与砲：金军攻具从容攻城','no fire weapons or trebuchets: the Jin engines battered the walls unopposed','sg');}}}
 const tq={};const eff={ip:0,gm:0,lv:0,sg:0};
 for(const f of F){const V=JW.VAL[f.t]||JW.VAL._,tm=jwTypeTech(f.t)*f.q;for(const x of JW.C){let v=V[x];
   if(x==='ip'||x==='gm'){if(JW.MS[f.t])v*=1+.15*walls+(stakes&&x==='ip'?.1:0);if(JW.AC[f.t]&&x==='ip')v*=1+.1*walls+(stakes?.25:0);}
   if(x==='sg'&&siege)v*=1+.25*walls;eff[x]+=f.n*v*tm;}
   if(tm>1.15)tq[f.t]=tm;}
 if(Object.keys(tq).length){const best=Object.entries(tq).sort((a,b)=>b[1]-a[1])[0];R(.8,`精良的甲械与新式兵器让${UT[best[0]]?.zh||'将士'}占了上风`,`better armour and new weapons gave our ${(UT[best[0]]?.en||'troops').toLowerCase()} the edge`,'tech');}
 if(walls>=2)R(.6,'城防坚固','strong walls','fort');
 let ES=0;for(const x of JW.C){eff[x]*=pen[x];ES+=w[x]*eff[x];}
 let mult=1;if(o.prep){mult*=o.prep.m;if(o.prep.m!==1)why.push(o.prep.r);}if(o.mult)mult*=o.mult;ES*=mult;
 const D=ES*JW.NORM/thAvg;const ratio={};for(const x of JW.C)ratio[x]=o.enemy?eff[x]*mult*JW.NORM/thAvg/o.enemy:null;
 why.sort((a,b)=>Math.abs(b.v)-Math.abs(a.v));return {D:Math.round(D),N:Math.round(N+(N===NA?0:NA)),sh,pen,why,comp:c,w,ratio,thAvg};}
// intel at the moment of battle: did we prepare the right road?
function jwPrep(){const T=jwTruth(),E=jwEstimate();if(!E.men)return {m:.92,r:{v:-1,zh:'没有情报，守军仓促应战',en:'no intel: the defenders were caught unprepared',x:'intel'}};
 const err=Math.abs(E.men-T.men)/Math.max(1,T.men);let cerr=0;if(E.comp)for(const x of JW.C)cerr+=Math.abs(E.comp[x]-T.comp[x]);else cerr=.5;
 if(err<.25&&cerr<.2&&E.conf>=.5)return {m:1.1,r:{v:1.2,zh:'情报准确：拒马与弩手早已布在正确的路上',en:'good intel: stakes and crossbows were ready on the right road',x:'intel'}};
 if(err>.5||cerr>.45)return {m:.9,r:{v:-1.2,zh:'情报有误：兵力布错了方向',en:'wrong intel: troops were placed for the wrong threat',x:'intel'}};return {m:1,r:null};}
function jwAidMult(){const a=historyAid();return (1+Math.min(.15,(a.grain||0)/10000))*(1+historyReadiness()/250);}
function jwKaifeng(o={}){const j=jinState(),host=j.armies.filter(a=>a.phase===2&&!a.defeated&&a.at==='kaifeng'&&!['withdrawn','retreat'].includes(a.state)),enemy=host.reduce((n,a)=>n+a.men,0);
 const comp=host.length?jwMixComp(host):jwTruth().comp;return jwMatch(jwForces('kaifeng',o),comp,{walls:3,siege:true,prep:o.noPrep?null:jwPrep(),mult:jwAidMult(),enemy:enemy||jwTruth().men});}
jinDefencePower=function(){const m=jwKaifeng();const S=jwState();if(S)S.cap=m;return m.D;};
// towns besieged on the road: mix and walls instead of raw heads
{const old=jinOccupy;jinOccupy=function(a,id){if(owned(id))return old.apply(this,arguments);const sv=jinPlayerPower;try{const base=(CG.T[id]?.songGarrison?.men||0);const m=jwMatch(jwForces(id),jwColComp(a),{walls:jwFort(id),siege:true});const raw=base+sv(id);
  if(raw>0){const f=clamp(m.D/JW.K/Math.max(1,raw),.3,2.5);jinPlayerPower=function(x){return x===id?Math.round((base+sv(x))*f-base):sv(x);};}}catch(e){console.error(e);}try{return old.apply(this,arguments);}finally{jinPlayerPower=sv;}};}
// auto-resolved and tactical Jin battles: power follows the matchup
{const old=powerOf;powerOf=function(a,q){const p=old.apply(this,arguments);try{const col=q&&jinColumn(q);if(!col)return p;const us=a?armyUnits(a).filter(u=>u.men>0):[];const F=jwForces(q.terr,{units:us,garrison:false,aid:false});if(!F.length)return p;
  const raw=us.reduce((n,u)=>n+unitPow(u)*100,0)||1,m=jwMatch(F,jwColComp(col),{walls:q.type==='def'?jwFort(q.terr):0,siege:q.type==='def',enemy:col.men});const f=clamp(m.D/JW.K/raw,.25,2.5);return p*f;}catch(e){console.error(e);return p;}};}
{const old=resolveBattle;resolveBattle=function(q,win,r){const col=q&&jinColumn(q);let m=null;try{if(col){const a=qArmy(q),us=a?armyUnits(a).filter(u=>u.men>0):[];m=jwMatch(jwForces(q.terr,{units:us,garrison:false,aid:false}),jwColComp(col),{walls:q.type==='def'?jwFort(q.terr):0,siege:q.type==='def',enemy:col.men});}}catch(e){console.error(e);}
 const res=old.apply(this,arguments);try{if(m&&res){res.jw={why:m.why.slice(0,4),win};const S=jwState();S.last={at:jwAbs(),why:res.jw.why,win,terr:q.terr};for(const w of m.why.slice(0,2))cgLog(w.v>0?'✅':'⚠',Tz(w.zh,w.en));}}catch(e){console.error(e);}return res;};}
function jwWhyHTML(why,n=4){return `<ul class="jw-why">${why.slice(0,n).map(w=>`<li class="${w.v>0?'jw-good':'jw-bad'}">${w.v>0?'✔':'✘'} ${Tz(w.zh,w.en)}</li>`).join('')}</ul>`;}
{const old=campBattleToast;campBattleToast=function(r){const ret=old.apply(this,arguments);try{const d=[...campEl().querySelectorAll('.panel.modal')].pop();if(r?.jw&&d&&!d.querySelector('.jw-result')){const box=document.createElement('div');box.className='sw-card jw-result';box.innerHTML=`<div class="sw-h">${Tz('胜负因由','Why the battle went this way')}</div>${jwWhyHTML(r.jw.why)}`;const b=d.querySelector(':scope>.btn');b?d.insertBefore(box,b):d.appendChild(box);}}catch(e){console.error(e);}return ret;};}
{const old=jinCapital;jinCapital=function(){const j=jinState(),was=j.outcome;let m=null;try{m=jwKaifeng();}catch(e){}const r=old.apply(this,arguments);try{if(!was&&j.outcome&&m){const S=jwState();S.last={at:jwAbs(),why:m.why.slice(0,4),win:j.outcome==='averted',terr:'kaifeng',D:m.D};for(const w of m.why.slice(0,3))cgLog(w.v>0?'✅':'⚠',Tz(w.zh,w.en));}}catch(e){console.error(e);}return r;};}
// allied contingents fight with their own mix in tactical battles
function jwAllyTro(c,N){const t={};const mix=jwMix(c.k);for(const k in mix)t[k]=Math.round(c.men*mix[k]/N);return t;}
// ---- what the map shows about a Jin column
function jwSeen(a){for(const army of CG.armies)if(armyUnits(army).some(u=>u.men>0)&&(army.loc===a.at||(CADJ[army.loc]||[]).includes(a.at)))return true;return owned(a.at)||(CADJ[a.at]||[]).some(id=>owned(id)&&id===HOME);}
function jwMenLabel(a){if(jwSeen(a))return '~'+(Math.round(a.men/500)*500).toLocaleString();const E=jwEstimate();return E.men?`${(E.lo/1000).toFixed(0)}k–${(E.hi/1000).toFixed(0)}k?`:'?';}
// ---- readiness: plan against the estimate
{const old=jaSources;jaSources=function(){const r=old.apply(this,arguments);try{const E=jwEstimate();r.jinTrue=r.jin;r.intel=E;const plan=E.men!=null?E.hi*.5+E.men*.5:(JW.PRIOR[0]+JW.PRIOR[1])/2;const aidPow=r.aidPow,garr=r.garr;r.jin=Math.round(plan);r.need=Math.max(0,Math.round(plan/8-aidPow-garr));
  const help=r.help.filter(p=>p.eff>0).map(p=>({k:p.k,men:Math.round(p.eff/p.q),q:p.q})),m=jwMatch(jwForces('kaifeng',{all:true,allies:help}),E.comp||JW.COMP.avg,{walls:3,siege:true,mult:jwAidMult(),enemy:E.men||r.jin});r.matchD=m.D;r.match=m;
  const total=r.own+r.merc+r.friendly;if(m.D>0&&total>0)r.need=Math.max(1,Math.round(total*plan/m.D));}catch(e){console.error(e);}return r;};}
function jwPlan(){const r=jaSources();return {r,E:r.intel,m:r.match};}
function jwPct(x){return Math.round(x*100)+'%';}
function jwIntelHTML(E){const confW=Math.round(E.conf*100),band=E.conf<.3?Tz('极低','very low'):E.conf<.55?Tz('低','low'):E.conf<.8?Tz('中','fair'):Tz('高','high');
 let h=`<div class="sw-card jw-intel" id="jwIntel"><div class="sw-h">🕵 ${Tz('军情','Intel')} · ${Tz('可信度','confidence')} <b data-jw-conf="${confW}">${confW}%</b> (${band})</div>`;
 h+=`<div class="sw-bar"><u style="left:0;width:${confW}%;background:rgba(244,210,122,.55)"></u></div>`;
 h+=`<div class="sw-p">${Tz('金军兵力','Jin host')}: <b class="jw-range">${E.men?`${E.lo.toLocaleString()}–${E.hi.toLocaleString()}`:`? (${JW.PRIOR[0].toLocaleString()}–${JW.PRIOR[1].toLocaleString()})`}</b>${E.men?` · ${Tz('估计','best guess')} ${E.men.toLocaleString()}`:''}</div>`;
 h+=`<div class="sw-p">${Tz('路线','Route')}: <b>${E.route?{east:Tz('东路·河北','east · Hebei'),west:Tz('西路·河东','west · Hedong'),both:Tz('东西两路','both roads')}[E.route]:'?'}</b> · ${Tz('兵临汴京','at Kaifeng')}: <b>${E.time?`${Math.floor(E.time/12)}/${E.time%12+1}`:'?'}</b></div>`;
 h+=jwTypesHTML(E);
 h+=`<div class="sw-note">${E.reps.length?E.reps.slice(0,4).map(r=>{const f=jwFresh(r);return `${Tz(...jwSrcName(r.src))}${r.men!=null?' · '+r.men.toLocaleString():''}${JW.BIAS[r.src]?' · '+Tz(...JW.BIASN[r.src]):r.src==='court'?' · '+(r.hawk?Tz('主战派所撰','war party'):Tz('主和派所撰','peace party')):''} · ${f<1?Tz('渐旧','ageing')+' '+jwPct(f):Tz('新','fresh')}`;}).join('<br>'):Tz('尚无情报：金军兵力、兵种、路线与时间均不明。花银派人打探，或与各派和朝廷交换情报。','No intel yet: the Jin size, mix, route and timing are unknown. Spend silver on agents, or trade reports with the blocs and the court.')}</div></div>`;return h;}
// the soldier types in the host, with an estimated count per type once a report has named the composition
const JW_TYPED={ip:['重甲骑兵，人马俱甲','heavy cavalry, men and horses armoured'],gm:['轻骑两翼包抄','light flanking horse'],lv:['签军步卒','conscript foot'],sg:['砲车、洞子、云梯','trebuchets, siege sheds, ladders']};
function jwTypesHTML(E){const rows=JW.C.map(x=>{const n=E.comp&&E.men?Math.round(E.comp[x]*E.men/100)*100:null;const lo=E.comp&&E.lo?Math.round(E.comp[x]*E.lo/100)*100:null,hi=E.comp&&E.hi?Math.round(E.comp[x]*E.hi/100)*100:null;
  const v=x==='sg'?(E.comp?(E.comp.sg>.04?Tz('有','yes'):Tz('少','few')):'?'):n!=null?(lo!=null&&hi!=null&&hi>lo?`~${n.toLocaleString()} <small>(${lo.toLocaleString()}–${hi.toLocaleString()})</small>`:`~${n.toLocaleString()}`):'?';
  return `<div class="jw-trow" data-jw-type="${x}"><b>${Tz(...JW.NM[x])}</b><small>${Tz(...JW_TYPED[x])}</small><span>${v}</span></div>`;}).join('');
 return `<div class="jw-types"><div class="sw-note">${Tz('金军兵种','Soldiers in the host')}${E.comp?'':' · '+Tz('兵种构成未明','mix not yet reported')}</div>${rows}</div>`;}
function jwMatchHTML(m,title){const rows=JW.C.filter(x=>m.comp[x]>0).map(x=>{const v=m.ratio[x]||0,pct=Math.min(100,Math.round(v/2*100));return `<div class="jw-mrow"><span>${Tz(...JW.NM[x])} <small>${jwPct(m.comp[x])}</small></span><div class="sw-bar"><u style="left:0;width:${pct}%;background:${v>=1?'rgba(143,208,122,.7)':'rgba(255,138,112,.7)'}"></u><i style="left:50%"></i></div><b>${v.toFixed(2)}×</b></div>`;}).join('');
 return `<div class="sw-card jw-match" id="jwMatch"><div class="sw-h">⚖ ${title}</div><div class="sw-note">${Tz('枪','anti-cavalry')} ${jwPct(m.sh.ac)} · ${Tz('弩弓','missiles')} ${jwPct(m.sh.ms)} · ${Tz('骑','cavalry')} ${jwPct(m.sh.cv)} · ${Tz('折合金军','worth')} <b>${m.D.toLocaleString()}</b> ${Tz('金兵','Jin')}</div>${rows}${jwWhyHTML(m.why,5)}</div>`;}
function jwActs(){const box=document.createElement('div');box.className='sw-row jw-act';const S=jwState();
 for(const k in JW.SPY){const t=JW.SPY[k];box.appendChild(jaBtn(`${t.zh}（银${t.silver}）`,`${t.en} (${t.silver} silver)`,()=>{jwBuy(k);jaRefresh();},(CAMP.res.silver||0)>=t.silver));}
 for(const k in SF_DEF){const o=jwBlocOffer(k),F=SF_DEF[k];if(!o.ok)continue;if(!o.price)box.appendChild(jaBtn(`向${F.zh}索取军情`,`Ask the ${F.en} for reports`,()=>{jwAskBloc(k);jaRefresh();}));else{box.appendChild(jaBtn(`${F.zh}军情（银${o.price.silver}）`,`${F.en} reports (${o.price.silver} silver)`,()=>{jwAskBloc(k,'silver');jaRefresh();},(CAMP.res.silver||0)>=o.price.silver));if(jwOwnFresh())box.appendChild(jaBtn(`以我方情报换${F.zh}军情`,`Swap our intel with the ${F.en}`,()=>{jwAskBloc(k,'intel');jaRefresh();}));}}
 const c=jwCourtOffer();box.appendChild(jaBtn(c.free?'枢密院军情':`枢密院军情（恩眷${c.cost}）`,c.free?'Privy Council reports':`Privy Council reports (${c.cost} favour)`,()=>{jwAskCourt('fav');jaRefresh();},c.ok&&(c.free||(CG.fav?.pts||0)>=c.cost)));
 if(!c.free&&c.ok&&jwOwnFresh())box.appendChild(jaBtn('以我方情报换朝廷军情','Swap our intel with the court',()=>{jwAskCourt('intel');jaRefresh();}));
 for(const b of box.querySelectorAll('.btn'))b.classList.add('sw-btn');return box;}
{const old=jaPanel;jaPanel=function(){const d=old.apply(this,arguments);try{const P=jwPlan(),E=P.E,sum=d.querySelector('.ja-sum');
  const r=P.r,total=Math.round(r.own+r.merc+r.friendly);
  if(sum)sum.innerHTML=`${Tz('预计金军','Expected Jin host')} <b>${E.men?`${E.lo.toLocaleString()}–${E.hi.toLocaleString()}`:'?'}</b> <small>(${Tz('可信度','confidence')} ${jwPct(E.conf)})</small> · ${Tz('可战之兵','forces you can bring')} <b>${total.toLocaleString()}</b>`;
  const g=d.querySelector('.ja-gauge');if(g)g.remove();const wrap=document.createElement('div');wrap.className='jw-wrap';wrap.innerHTML=jwIntelHTML(E);wrap.querySelector('#jwIntel').appendChild(jwActs());
  const S=jwState();if(S.last){const l=document.createElement('div');l.className='sw-card jw-last';l.innerHTML=`<div class="sw-h">${Tz('上一战','Last Jin battle')} · ${tName(S.last.terr)} · ${S.last.win?Tz('胜','won'):Tz('败','lost')}</div>${jwWhyHTML(S.last.why)}`;wrap.appendChild(l);}
  (sum||d.querySelector('h3'))?.after(wrap);}catch(e){console.error(e);}return d;};}
const JW_CSS=`body:has(.panel.modal) #jaChip{display:none}.jw-wrap{display:flex;flex-direction:column;gap:var(--sw-s2,8px);margin:var(--sw-s2,8px) 0}.jw-wrap .sw-card{background:var(--sw-paper2);border:var(--sw-bw) solid var(--sw-line);border-radius:var(--sw-r2);padding:var(--sw-s2) var(--sw-s3)}
.jw-comp{display:flex;flex-wrap:wrap;gap:var(--sw-s1)}.jw-types{margin-top:4px}.jw-trow{display:grid;grid-template-columns:minmax(90px,1fr) 2fr auto;gap:var(--sw-s2);align-items:baseline;font-size:12.5px;padding:2px 0;border-top:1px solid rgba(244,210,122,.12)}.jw-trow span{text-align:right;font-variant-numeric:tabular-nums}.jw-trow small{opacity:.75}.jw-mrow{display:grid;grid-template-columns:minmax(110px,1.2fr) 2fr 48px;gap:var(--sw-s2);align-items:center;font-size:12px}.jw-mrow b{text-align:right;font-variant-numeric:tabular-nums}
.jw-why{margin:2px 0 0;padding-left:2px;list-style:none;font-size:12.5px}.jw-why li{margin:1px 0}.jw-good{color:var(--sw-jade)}.jw-bad{color:var(--sw-warn)}.jw-act{margin-top:var(--sw-s1)}.jw-result{margin:8px auto;max-width:520px;text-align:left}
@media (max-width:480px){.jw-trow{grid-template-columns:1fr auto}.jw-trow small{display:none}.jw-mrow{grid-template-columns:1fr 1.3fr 40px}.jw-act .sw-btn{font-size:12px;padding:4px 8px}}`;
{const st=document.createElement('style');st.id='jwCss';st.textContent=JW_CSS;document.head.appendChild(st);}
if(window.__ja){__ja.sources=jaSources;__ja.panel=jaPanel;}
// t270: the chip and the Jin war orders no longer compare our strength with the host
jaChip=function(){if(MODE!=='camp'||!CG)return;let c=document.getElementById('jaChip');if(!c){c=document.createElement('div');c.id='jaChip';c.className='ja-chip';c.setAttribute('role','button');c.tabIndex=0;c.addEventListener('click',jaOpen);(typeof campEl==='function'&&campEl()||document.body).appendChild(c);}
  const E=jwEstimate(),yrs=Math.max(0,Math.ceil((1127*12-jaAbs())/12));c.innerHTML=`⚔ ${Tz('抗金战备','Jin readiness')} · 🕵 <b>${E.men?`${Math.round(E.lo/1000)}k–${Math.round(E.hi/1000)}k`:'?'}</b>`;c.title=Tz(`距靖康约${yrs}年`,`About ${yrs} year(s) to the Jingkang crisis`);c.style.display='';};
{const old=jinPanel;jinPanel=function(){const d=old.apply(this,arguments);try{for(const x of d.querySelectorAll(':scope>div:not(.wk)'))if(/防御|defence power/.test(x.textContent)){const j=jinState();x.innerHTML=`${Tz('结局','Outcome')}: ${j.outcome||Tz('尚未决出','Undecided')}`;}}catch(e){console.error(e);}return d;};}
// attacking a Jin-held town: no odds
{const old=rtsConfirm;rtsConfirm=function(as,to){const r=old.apply(this,arguments);try{if(CG.T[to]?.own==='jin')setTimeout(()=>{const d=document.getElementById('cAtk');if(!d)return;const t=d.querySelector('h2+div');if(t)t.textContent=Tz(`金军据守${CT[to].zh}，兵力不明。`,`The Jin hold ${CT[to].en} in unknown strength.`);},0);}catch(e){}return r;};}
window.__jw={JW,state:jwState,truth:jwTruth,estimate:jwEstimate,buy:jwBuy,askBloc:jwAskBloc,askCourt:jwAskCourt,match:jwMatch,forces:jwForces,kaifeng:jwKaifeng,plan:jwPlan,prep:jwPrep,make:jwMakeReport,fresh:jwFresh,menLabel:jwMenLabel,mix:jwMix};
