'use strict';
const PROSPERITY_MILESTONES=[{at:45,businesses:1,name:['集市兴起','Market settlement']},{at:65,businesses:3,name:['书院与工坊','Academy town']},{at:80,businesses:5,name:['繁华府城','Flourishing prefecture']}];
function prosperityStage(id){const s=CG.T[id],businesses=Object.entries(s.businesses||{}).filter(([k,b])=>DY_BUSINESSES[k]&&b.level&&!b.paused&&Object.entries(DY_BUSINESSES[k].input).every(([r,n])=>(s.st[r]||0)>=n)).length;let stage=0;for(const m of PROSPERITY_MILESTONES)if(s.prosp>=m.at&&businesses>=m.businesses&&(s.st.grain||0)>=100)stage++;return stage;}
function prosperityPanel(id){const s=CG.T[id],stage=prosperityStage(id),panel=document.createElement('section');panel.className='prosperity-milestones';panel.innerHTML=`<h3>${Tz('灯火与生计','A town worth coming home to')}</h3><p>${stage?Tz(...PROSPERITY_MILESTONES[stage-1].name):Tz('安置中的村落','A growing settlement')} · ${Math.floor(s.prosp)} ${Tz('兴旺','prosperity')}</p>`;for(const [i,m]of PROSPERITY_MILESTONES.entries()){const p=document.createElement('p');p.className=stage>i?'met':'';p.textContent=(stage>i?'✓ ':'○ ')+Tz(...m.name)+` · ${m.at} ${Tz('兴旺','prosperity')} · ${m.businesses} ${Tz('有原料的营业商号','supplied businesses')} · 100 ${Tz('存粮','stored grain')}`;panel.appendChild(p);}const p=document.createElement('small');p.textContent=Tz('升级后的街市、书院与灯彩随实际繁荣显现；断粮、停业或战火会让街市冷清。','Richer market fronts, an academy and lanterns appear with actual prosperity. Food shortages, closed businesses and war dim the streets.');panel.appendChild(p);return panel;}
function prosperityAcademy(g,x,y,level){g.save();g.translate(x,y);g.fillStyle='#bea783';g.fillRect(-54,-35,108,35);g.fillStyle='#784b34';for(const a of [-42,-14,14,42])g.fillRect(a,-36,5,36);g.fillStyle='#273b3d';g.beginPath();g.moveTo(-68,-35);g.lineTo(0,-65);g.lineTo(68,-35);g.closePath();g.fill();g.fillStyle='#e7d9b4';g.fillRect(-23,-37,46,16);g.fillStyle='#49362b';g.font='bold 9px serif';g.textAlign='center';g.fillText(Tz('书院','ACADEMY'),0,-25);if(level>=3){g.fillStyle='#bd5336';for(const a of [-53,53]){g.beginPath();g.ellipse(a,-17,5,8,0,0,TAU);g.fill();}}for(let i=0;i<level;i++)sprUnit(i%2?'vil_k':'vil_e',-30+i*22,13,6,Math.PI,0);g.restore();}
{const old=sprProp;sprProp=function(name,x,y,v,scale,...rest){if(MODE==='cvil'&&CG&&name==='vgate8'&&Math.abs(x-1240)<1&&Math.abs(y-600)<1&&prosperityStage(CVIL.id)>=2){prosperityAcademy(ctx,x,y,prosperityStage(CVIL.id));return;}const r=old(name,x,y,v,scale,...rest);if(MODE==='cvil'&&CG&&name==='stall8'&&prosperityStage(CVIL.id)>=1){ctx.save();ctx.fillStyle=prosperityStage(CVIL.id)>=3?'#bd8c34':'#8b3931';ctx.fillRect(x-18,y-18,36,4);ctx.restore();}return r;};}
{const old=cvilStatic8;cvilStatic8=function(add,s,tier){const r=old(add,s,tier),stage=prosperityStage(CVIL.id);if(stage)add(535,()=>{const g=ctx;g.save();g.strokeStyle='#735b3c';g.lineWidth=1;g.beginPath();g.moveTo(760,445);g.quadraticCurveTo(1010,475,1210,445);g.stroke();for(let i=0;i<stage*3;i++){const x=785+i*44,y=454+Math.sin(i/9*Math.PI)*10;g.fillStyle='#b9462d';g.beginPath();g.ellipse(x,y,5,8,0,0,TAU);g.fill();}for(let i=0;i<stage*2;i++)sprUnit(i%2?'merchant':'vil_w',810+i*43,555+(i%2)*17,7,Math.PI/2,Math.floor(CVIL.t*1.5+i)%4);g.restore();});return r;};}
{const old=cvilUI;cvilUI=function(...args){const r=old(...args),d=campEl().querySelector('.panel');if(d&&!d.querySelector('.prosperity-milestones'))d.appendChild(prosperityPanel(CVIL.id));return r;};}
{const old=settleUI;settleUI=function(id,...args){const r=old(id,...args);if(owned(id)&&$('cSet'))$('cSet').appendChild(prosperityPanel(id));return r;};}

// Voluntary patronage uses local supplies and the existing treasury, including gold exchange.
const TOWN_PATRONAGE={
 feast:{name:['犒赏乡亲','Host a village feast'],cooldown:6},
 drill:{name:['犒军演武','Sponsor garrison drills'],cooldown:3},
 streets:{name:['街巷营造','Commission fine streets'],cooldown:0}
};
function townPatronage(id){const s=CG.T[id];return s.patronage||(s.patronage={streets:0,cooldown:{},pending:[],history:[]});}
function townPatronTroops(id){return Object.values(CG.U).filter(u=>{if(!(u.men>0)||u.transfer||u.care)return false;if(u.loc?.v===id)return true;const a=CG.armies.find(a=>a.id===u.loc?.a);return a?.loc===id&&!a.dest&&!a.route?.length;});}
function townPatronQuote(id,k){
 const p=townPatronage(id),troops=townPatronTroops(id).filter(u=>k!=='drill'||(u.exp||0)<12&&(u.patronDrillUntil||0)<=campaignMonth()),men=troops.reduce((n,u)=>n+u.men,0);
 if(k==='feast')return {silver:80+Math.ceil(men/20),grain:60+Math.ceil(men/10),wine:8};
 if(k==='drill')return {silver:90+Math.ceil(men/10),grain:30+Math.ceil(men/10)};
 if(k==='streets')return p.streets?{silver:400,stone:100,timber:40,oil:12}:{silver:240,stone:120,timber:30};
 return null;
}
function townPatronReason(id,k){
 if(!owned(id)||!TOWN_PATRONAGE[k])return Tz('请选择本方城镇','Choose an owned settlement');
 const p=townPatronage(id),now=campaignMonth(),s=CG.T[id];
 if(!dynastyPlanning()||CG.queue.length)return Tz('请先处理战事','Resolve pending battles first');
 if(p.pending.some(x=>x.kind===k))return Tz('下月完工','Completes next month');
 if((p.cooldown[k]||0)>now)return (p.cooldown[k]-now)+' '+Tz('个月后可再办','months until available');
 if(k==='streets'&&p.streets>=2)return Tz('石街与灯市已建成','Stone streets & lantern avenues completed');
 if(k==='drill'&&!s.bld.yard)return Tz('需要本地兵营','Needs local barracks');
 if(k==='drill'&&!townPatronTroops(id).some(u=>(u.exp||0)<12&&(u.patronDrillUntil||0)<=now))return Tz('无可操练的驻军；老兵以上需实战','No eligible stationary troops; veterans need battle experience');
 const cost=townPatronQuote(id,k);if(!dynastyCanPay(id,cost))return Tz('银钱或本地物资不足','Needs funds or local supplies');
 return '';
}
function townPatronRecord(id,k,text){const p=townPatronage(id);p.history.unshift({kind:k,month:campaignMonth(),text});p.history.length=Math.min(12,p.history.length);cgLog('🏮',tName(id)+' · '+text);}
function townPatronStart(id,k){
 if(townPatronReason(id,k))return false;const p=townPatronage(id),now=campaignMonth(),cost=townPatronQuote(id,k);
 if(!dynastyPay(id,cost))return false;p.cooldown[k]=now+TOWN_PATRONAGE[k].cooldown;
 if(k==='feast'){
  CG.T[id].prosp=Math.min(100,CG.T[id].prosp+4);for(const u of townPatronTroops(id))u.mor=Math.min(100,(u.mor||0)+10);
  vwState().fest[id]=now;vwPush({k:'fest',at:id});
  townPatronRecord(id,k,Tz('乡宴开席：乡民兴旺+4，驻军士气+10','Feast opened: +4 prosperity, +10 local troop morale'));
 }else{
  const x={kind:k,due:now+1,level:p.streets+1,units:[],headcounts:{}};
  if(k==='drill')for(const u of townPatronTroops(id).filter(u=>(u.exp||0)<12&&(u.patronDrillUntil||0)<=now)){x.units.push(u.id);x.headcounts[u.id]=u.men;u.patronDrillUntil=now+3;}
  p.pending.push(x);townPatronRecord(id,k,Tz(...TOWN_PATRONAGE[k].name)+' · '+Tz('已拨款，下月完成','Funded; completes next month'));
 }
 syncRes();saveGame();return true;
}
function townPatronTick(){for(const [id,s]of Object.entries(CG.T)){const p=s.patronage;if(!p)continue;
 for(const x of p.pending.filter(x=>x.due<=campaignMonth())){
  if(!owned(id)){townPatronRecord(id,x.kind,Tz('城镇失守，营办中止','Settlement lost; commission ended'));continue;}
  if(x.kind==='streets'){p.streets=x.level;s.prosp=Math.min(100,s.prosp+3);townPatronRecord(id,x.kind,x.level===1?Tz('石街落成，兴旺+3','Stone streets completed; +3 prosperity'):Tz('灯市落成，兴旺+3','Lantern avenues completed; +3 prosperity'));}
  if(x.kind==='drill'){const present=new Set(townPatronTroops(id).map(u=>u.id));let men=0;for(const uid of x.units){const u=CG.U[uid];if(!present.has(uid)||!u||u.exp>=12)continue;const trained=Math.min(u.men,x.headcounts?.[uid]??u.men),share=trained/u.men;u.exp=Math.min(12,(u.exp||0)+share);u.mor=Math.min(100,(u.mor||0)+5*share);men+=trained;}townPatronRecord(id,x.kind,Tz(`演武结束：${men}人经验+1，士气+5`,`Drills completed: ${men} soldiers gained +1 experience, +5 morale`));}
 }p.pending=p.pending.filter(x=>x.due>campaignMonth());}}
function townPatronPanel(id){
 const p=townPatronage(id),section=document.createElement('section');section.id='townPatronage';section.innerHTML='<h3>'+Tz('为这座城花钱','Make this town your own')+'</h3>';
 const grid=document.createElement('div');grid.className='dy-business-grid';section.appendChild(grid);
 for(const [k,d]of Object.entries(TOWN_PATRONAGE)){
  const card=document.createElement('article');card.className='dy-business';const reason=townPatronReason(id,k),cost=townPatronQuote(id,k);
  const name=k==='streets'?(p.streets?Tz('灯市街巷','Lantern avenues'):Tz('铺设石街','Stone-paved streets')):Tz(...d.name);
  const payoff=k==='feast'?Tz('广场庆宴 · 兴旺+4 · 驻军士气+10 · 每6个月','Square celebration · +4 prosperity · +10 local morale · every 6 months'):k==='drill'?Tz('下月经验+1、士气+5 · 留驻兵员 · 上限老兵 · 每3个月','Next month: +1 experience, +5 morale · troops must stay · capped at Veteran · every 3 months'):Tz('下月落成 · 永久街景 · 兴旺+3','Completed next month · permanent streetscape · +3 prosperity');
  const title=document.createElement('h4');title.textContent=name;card.appendChild(title);const line=document.createElement('p');line.textContent=payoff;card.appendChild(line);
  const price=document.createElement('small');price.textContent=dynastyGoods(cost);card.appendChild(price);
  const b=dynastyButton(card,'拨款','Fund',()=>{if(townPatronStart(id,k))dynastyRefresh(id);},!reason);b.dataset.patronage=k;b.title=reason;
  if(reason){const status=document.createElement('small');status.textContent=reason;card.appendChild(status);}grid.appendChild(card);
 }
 if(p.history.length){const details=document.createElement('details'),summary=document.createElement('summary');summary.textContent=Tz('营办记录','Commissions & results');details.appendChild(summary);for(const x of p.history){const line=document.createElement('p');line.textContent=x.text;details.appendChild(line);}section.appendChild(details);}return section;
}
{const old=endTurn;endTurn=function(){const before=CG&&campaignMonth(),r=old.apply(this,arguments);if(CG&&campaignMonth()!==before){townPatronTick();saveGame();}return r;};}
