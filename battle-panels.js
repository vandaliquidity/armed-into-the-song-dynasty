'use strict';
// t279: tactical battle HUD as a slim top strip plus expandable panels.
// Battle mechanics are unchanged; this only rearranges the existing UI.
const BP={V:'t279',store:'sw-bp-v1',ids:['squad','troops','orders','form','log','intel','supplies'],
  side:{squad:'L',troops:'L',form:'L',orders:'R',log:'R',intel:'R',supplies:'R'},
  zh:{squad:'将佐',troops:'部曲',orders:'军令',form:'布阵',log:'战报',intel:'军情',supplies:'物资'},
  en:{squad:'Squad',troops:'Troops',orders:'Orders',form:'Deploy',log:'Log',intel:'Intel',supplies:'Stores'},
  open:{},built:0,battle:null,keys:{},toast:null,deploying:false,icons:new Map()};
function bpPhone(){return (typeof VW==='number'?VW:innerWidth)<700;}
function bpActive(){return MODE==='battle'&&!!B&&!B.over;}
function bpLoad(){let o={};try{o=JSON.parse(localStorage.getItem(BP.store)||'{}')||{};}catch(e){o={};}
  const out={};for(const id of BP.ids)out[id]=!!o[id];BP.open=out;return out;}
function bpSave(){try{const o={};for(const id of BP.ids)o[id]=!!BP.open[id];localStorage.setItem(BP.store,JSON.stringify(o));}catch(e){}}
function bpLabel(id){return Tz(BP.zh[id],BP.en[id]);}
function bpStop(el){for(const ev of ['mousedown','mouseup','click','dblclick','contextmenu','wheel','touchstart','touchend'])el.addEventListener(ev,e=>e.stopPropagation());}
function bpEl(tag,cls,html){const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e;}
function bpIcon(spr,sz){const k=spr+'|'+sz;let im=BP.icons.get(k);if(im)return im.cloneNode(true);
  try{const c=unitIcon(spr,sz);const img=document.createElement('img');img.width=sz;img.height=sz;img.alt='';img.src=c.toDataURL();BP.icons.set(k,img);return img.cloneNode(true);}catch(e){return bpEl('span');}}
function bpBuild(){if(BP.built)return;
  const st=document.createElement('link');st.rel='stylesheet';st.href='battle-panels.css?v=0.81';st.id='bpCss';if(!document.getElementById('bpCss'))document.head.appendChild(st);
  const strip=bpEl('div');strip.id='bpStrip';strip.setAttribute('aria-label',Tz('战场要览','Battle bar'));
  strip.innerHTML='<div class="bp-title" id="bpTitle"></div><div class="bp-stats" id="bpStats"></div><div class="bp-tabs" id="bpTabs"></div><div class="bp-ctrl" id="bpCtrl"></div>';
  const tabs=$('bpTabs')||strip.querySelector('#bpTabs');
  for(const id of BP.ids){const b=bpEl('button','bp-tab',bpLabel(id));b.type='button';b.id='bpTab-'+id;b.setAttribute('aria-controls','bp-'+id);b.onclick=()=>bpToggle(id);tabs.appendChild(b);}
  const ctrl=strip.querySelector('#bpCtrl');
  const mk=(id,fn)=>{const b=bpEl('button','bp-btn');b.type='button';b.id=id;b.onclick=fn;ctrl.appendChild(b);return b;};
  mk('bpPause',()=>{if(B?.tactics)tacticalPause();tacticalHUDPaint?.();bpSync();});
  mk('bpSp1',()=>{if(B?.tactics)B.tactics.speed=1;bpSync();}).textContent='1×';
  mk('bpSp2',()=>{if(B?.tactics)B.tactics.speed=2;bpSync();}).textContent='2×';
  const go=mk('bpGo',()=>{if(typeof fmStart==='function')fmStart();bpSync();});go.textContent=Tz('开战 ▶','Start ▶');go.classList.add('bp-go');
  bpStop(strip);document.body.appendChild(strip);
  for(const side of ['L','R']){const d=bpEl('div');d.id='bpDock'+side;bpStop(d);document.body.appendChild(d);}
  for(const id of BP.ids){const p=bpEl('aside','bp-panel');p.id='bp-'+id;p.setAttribute('aria-label',bpLabel(id));
    p.innerHTML='<div class="bp-hd"><span>'+bpLabel(id)+'</span><button type="button" data-bp-x="'+id+'">'+Tz('收起','Close')+'</button></div><div class="bp-bd" id="bpBd-'+id+'"></div>';
    p.querySelector('[data-bp-x]').onclick=()=>bpToggle(id,false);
    $('bpDock'+BP.side[id]).appendChild(p);}
  const toast=bpEl('div');toast.id='bpToast';document.body.appendChild(toast);
  BP.built=1;BP.toast={el:toast,t:0,key:''};
  bpLoad();bpApply();}
function bpToggle(id,force){if(!BP.ids.includes(id))return false;
  const want=force==null?!BP.open[id]:!!force;
  if(bpPhone()){for(const k of BP.ids)BP.open[k]=false;BP.open[id]=want;}
  else BP.open[id]=want;
  if(!(BP.deploying&&id==='form'))bpSave();
  bpApply();bpSync(true);return BP.open[id];}
function bpLayout(){const s=$('bpStrip');if(s)document.body.style.setProperty('--bp-h',Math.ceil(s.getBoundingClientRect().height)+'px');}
function bpApply(){if(!BP.built)return;
  const phone=bpPhone();document.body.classList.toggle('bp-phone',phone);
  document.body.classList.toggle('bp-form-open',!!(BP.open.form&&BP.deploying));
  for(const id of BP.ids){const on=!!BP.open[id]&&bpShowTab(id);
    const p=document.getElementById('bp-'+id);if(p)p.classList.toggle('on',on);
    const t=document.getElementById('bpTab-'+id);if(t){t.hidden=!bpShowTab(id);t.setAttribute('aria-expanded',on?'true':'false');}}
  const go=$('bpGo'),c1=$('bpSp1'),c2=$('bpSp2'),p=$('bpPause');
  if(go)go.hidden=!BP.deploying;
  const tac=!!B?.tactics,menu=!!(typeof PAUSE_MENU!=='undefined'&&PAUSE_MENU)||!!(typeof HELP_ON!=='undefined'&&HELP_ON);
  if(c1)c1.hidden=!tac;if(c2)c2.hidden=!tac;if(p)p.hidden=!tac||BP.deploying;
  document.body.classList.toggle('bp-menu',menu);
  const form=document.getElementById('fmDeploy'),host=$('bpBd-form');
  if(form&&host&&form.parentElement!==host)host.appendChild(form);
  bpLayout();}
function bpShowTab(id){if(id==='form')return !!BP.deploying||!!document.getElementById('fmDeploy');
  if(id==='orders'||id==='log')return !!B?.tactics;
  return true;}
function bpEnsure(){if(!bpActive()){bpUnmount();return false;}
  if(!BP.built)bpBuild();
  if(BP.battle!==B){BP.battle=B;BP.keys={};if(B?.tactics?.deploying)bpOnDeploy(true);}
  document.body.classList.add('bp-on');bpApply();return true;}
function bpUnmount(){document.body.classList.remove('bp-on','bp-phone','bp-form-open');
  if(BP.toast?.el)BP.toast.el.classList.remove('on');BP.battle=null;BP.deploying=false;}
function bpOnDeploy(on){BP.deploying=!!on;
  if(on){if(bpPhone()){for(const k of BP.ids)if(k!=='form')BP.open[k]=false;}BP.open.form=true;}
  else BP.open.form=false;
  if(BP.built)bpApply();}
function bpCounts(){let our=0,en=0;const N=B.N||1;
  if(B.units)for(const u of B.units){if(u.dead)continue;if(u.team===0&&u.kind==='troop')our++;else if(u.team===1)en++;}
  return {our:our*N,en:en*N,fig:N};}
function bpTime(){const t=Math.max(0,B.t|0);return ((t/60)|0)+':'+String(t%60).padStart(2,'0');}
function bpStrip(){const ch=B.skirm?B.skirm.hud:((typeof CHAPTERS==='object'&&B.ch!=null)?CHAPTERS[B.ch]:null);
  const title=B.skirm?tName(B.skirm.terr):(ch?Tz(ch.zh,ch.en):Tz('交战','Battle'));
  const el=$('bpTitle');if(el&&el.textContent!==title)el.textContent=title;
  const c=bpCounts();let parts=[Tz('我军','Song')+' <b>'+c.our+'</b>',Tz('敌军','Foe')+' <b>'+c.en+'</b>'];
  if(B.tactics){parts.push(bpTime());if(B.tactics.cohesion!=null)parts.push(Tz('凝聚','Coh.')+' <b>'+Math.round(B.tactics.cohesion)+'%</b>');}
  if(B.key&&!B.key.dead){const hp=Math.round(Math.max(0,B.key.hp)/B.key.maxhp*100);parts.push(Tz('粮仓','Granary')+' <b>'+hp+'%</b>');}
  const goal=ch&&(ch.goal||B.skirm?.hud?.goal);if(goal&&!B.tactics)parts.push(Tz(goal.zh,goal.en));
  const st=$('bpStats');if(st)st.innerHTML=parts.join(' <span class="bp-dim">·</span> ');
  if(B?.tactics){const s=B.tactics,fr=tacticalFrozen?.()||s.deploying;
    const p=$('bpPause');if(p)p.textContent=fr?Tz('执行 ▶','Execute ▶'):Tz('暂停 [P]','Pause [P]');
    $('bpSp1')?.classList.toggle('on',s.speed===1);$('bpSp2')?.classList.toggle('on',s.speed===2);}}
function bpSquad(){const box=$('bpBd-squad');if(!box||!BP.open.squad)return;
  const key=B.squad.map(u=>u.id+':'+(u.dead|0)+':'+(Math.ceil(u.hp))+':'+(B.selU.has(u)|0)+':'+(u.skE>0?1:0)+':'+(u.skR>0?1:0)).join('|')+'|'+LANG;
  if(BP.keys.squad===key)return;BP.keys.squad=key;box.replaceChildren();
  for(let i=0;i<B.squad.length;i++){const u=B.squad[i],row=bpEl('div','bp-row'+(B.selU.has(u)?' on':'')+(u.dead?' dead':''));
    row.dataset.sq=i;row.appendChild(bpIcon(u.spr,22));
    const nm=bpEl('div','bp-nm',Tz(u.sd.zh,u.sd.en));
    const f=clamp(u.hp/u.maxhp,0,1),hp=bpEl('div','bp-hp'+(u.dead?' dead':f<.3?' lo':''));hp.innerHTML='<i style="width:'+(f*100)+'%"></i>';
    row.appendChild(nm);row.appendChild(hp);
    row.onclick=e=>{e.stopPropagation();hudClick({k:'sq',i},0,{shift:e.shiftKey});bpSync(true);};
    box.appendChild(row);}
  const selected=typeof selSquad==='function'?selSquad().filter(u=>!u.dead):[];
  const u=selected.length===1?selected[0]:null;
  const note=bpEl('p','bp-hint');
  if(u&&typeof COMPANION_R==='object'&&COMPANION_R[u.sd.id])note.innerHTML='<b>'+Tz(u.sd.zh,u.sd.en)+'</b> · E '+Tz(u.sd.skE.zh,u.sd.skE.en)+'<br>R '+Tz(...COMPANION_R[u.sd.id].name)+' '+(u.skR>0?Math.ceil(u.skR)+'s':Tz('就绪','Ready'))+'<br>'+Tz(...COMPANION_R[u.sd.id].desc);
  else note.textContent=Tz('点选将佐查看技能，或在场上点选。','Select a companion to inspect skills.');
  box.appendChild(note);}
function bpTroops(){const box=$('bpBd-troops');if(!box||!BP.open.troops)return;
  const gs=TROOP_ORDER.filter(g=>groupUnits(g).length);
  const key=gs.map(g=>{const us=groupUnits(g);return g+':'+us.length+':'+us.filter(u=>B.selU.has(u)).length+':'+(B.form[g]||'')+':'+(B.orders[g]?.type||'');}).join('|')+'|'+(B.N||1);
  if(BP.keys.troops===key)return;BP.keys.troops=key;box.replaceChildren();
  for(const g of gs){const us=groupUnits(g),n=us.length,ns=us.filter(u=>B.selU.has(u)).length,sel=ns>0;
    const row=bpEl('div','bp-row'+(sel?' on':''));
    row.appendChild(bpIcon(UNITS[g].spr,22));
    const form=B.form[g]&&typeof FORM_N==='object'&&FORM_OF?(' · '+Tz(FORM_N[FORM_OF[g]][0],FORM_N[FORM_OF[g]][1])):'';
    const own=us.filter(u=>u.ord).length,o=own?{type:'hold'}:B.orders[g]||{type:'follow'};
    const on=own?['各自驻守','Own posts']:o.guard?['守粮仓','Guard granary']:(typeof ORDER_N==='object'?ORDER_N[o.type]:['','']);
    const nm=bpEl('div','bp-nm',Tz(UNITS[g].zh,UNITS[g].en)+' ×'+n+(B.N?` (${n*B.N}${Tz('人','')})`:'')+(sel?` (${Tz('选中','sel.')} ${ns})`:''));
    nm.appendChild(bpEl('small',null,Tz(on[0],on[1])+form));
    row.appendChild(nm);
    row.onclick=e=>{e.stopPropagation();hudClick({k:'tr',g},0,{shift:e.shiftKey});bpSync(true);};
    box.appendChild(row);}}
function bpOrders(){const box=$('bpBd-orders');if(!box||!BP.open.orders||!B?.tactics)return;
  const s=B.tactics,sel=typeof selList==='function'?selList().length:0;
  const pts=(B.frontier?.points||[]).map(p=>(p.captured?2:p.contested?1:0)).join('');
  const key=sel+'|'+s.plan+'|'+(s.captain&&!s.captain.dead?1:0)+'|'+pts+'|'+(B.frontier?.mission||'')+'|'+LANG;
  if(BP.keys.orders===key)return;BP.keys.orders=key;box.replaceChildren();
  box.appendChild(bpEl('p','bp-hint',Tz('已选中 ','Selected: ')+sel));
  const groups=bpEl('div','bp-groups');
  for(const [k,zh,en] of [['all','全军','All'],['infantry','步卒','Infantry'],['missiles','弓弩','Missiles'],['cavalry','骑兵','Cavalry'],['officers','队员','Officers']]){
    const b=bpEl('button','bp-btn',Tz(zh,en));b.type='button';b.onclick=()=>{tacticalChooseGroup(k);bpSync(true);};groups.appendChild(b);}
  box.appendChild(groups);
  const acts=bpEl('div','bp-actions');
  const add=(lab,fn,id)=>{const b=bpEl('button','bp-btn',lab);b.type='button';if(id)b.id=id;b.onclick=fn;acts.appendChild(b);return b;};
  add(Tz('驻守','Hold'),()=>cmdHalt(selList()));
  add(Tz('盾弩列阵','Battle line'),()=>tacticalFormation());
  add(Tz('查看全场','Survey'),()=>tacticalSurvey());
  box.appendChild(acts);
  if(s.regular&&B.frontier){const tg=bpEl('div','bp-actions');tg.appendChild(bpEl('b',null,Tz('派选中部队前往','SEND SELECTED TO')));
    for(const [i,point] of B.frontier.points.entries()){if(B.skirm.mode==='def'&&point!==s.sidePoint)continue;
      const b=bpEl('button','bp-btn'+(point.captured?' on':''),(point.captured?'✓ ':point.contested?'⚔ ':'')+(i+1)+'. '+Tz(...point.name));
      b.type='button';b.onclick=()=>tacticalMoveTo(point);tg.appendChild(b);}
    if(B.frontier.mission==='raid'||s.objective?.kind==='evac')add(Tz('护送辎重撤离','Escort carriers out'),()=>tacticalMoveTo(B.frontier.extraction));
    const off=add(Tz('进攻敌将','Attack the officer'),()=>{if(s.captain&&!s.captain.dead&&selList().length){cmdAttack(selList(),s.captain,'melee');camFocus(s.captain.x,s.captain.y);}});
    off.disabled=!s.captain||s.captain.dead;
    box.appendChild(tg);}}
function bpIntel(){const box=$('bpBd-intel');if(!box||!BP.open.intel)return;
  const s=B.tactics,F=B.frontier,goal=B.skirm?.hud?.goal;
  const key=[F?.mission,goal&&Tz(goal.zh,goal.en),s&&Math.round(s.cohesion),s?.sideEarned,s?.objective?.kind,B.key&&Math.round((B.key.hp||0)/10),F&&F.points.map(p=>(p.captured?2:p.contested?1:0)+':'+((p.held/p.need*4)|0)).join('|'),LANG].join('/');
  if(BP.keys.intel===key)return;BP.keys.intel=key;box.replaceChildren();
  if(F){const obj=bpEl('div','bp-obj');
    obj.innerHTML='<div class="campaign-eyebrow">'+(F.profile?Tz(F.profile.zh,F.profile.en)+' · ':'')+Tz(...(F.mission==='raid'?['辎重突袭','SUPPLY RAID']:F.mission==='defend'?['防御战','HOLD THE LINE']:['要地争夺','DISTRICT ASSAULT']))+'</div>'+(goal?'<div class="bp-hint">'+Tz(goal.zh,goal.en)+'</div>':'');
    if(F.mission==='defend')obj.insertAdjacentHTML('beforeend','<div class="objective-track"><i style="width:'+(100*(F.elapsed||0)/(F.defendTime||1))+'%"></i></div>');
    else if(F.points)obj.insertAdjacentHTML('beforeend','<div class="objective-rows">'+F.points.map(p=>'<div class="objective-row '+(p.captured?'done':p.contested?'contested':'')+'"><span>'+(p.captured?'✓ ':'')+Tz(...p.name)+'</span><div class="objective-track"><i style="width:'+(100*p.held/p.need)+'%"></i></div></div>').join('')+'</div>');
    box.appendChild(obj);}
  else if(goal)box.appendChild(bpEl('p','bp-hint',Tz(goal.zh,goal.en)));
  if(s?.regular){const coh=bpEl('div');coh.innerHTML='<div class="bp-metric">'+Tz('敌军凝聚','ENEMY COHESION')+' <b>'+Math.round(s.cohesion)+'%</b></div><div class="bp-meter"><i style="width:'+Math.max(0,s.cohesion)+'%"></i></div>';box.appendChild(coh);
    if(s.objective){const opp=bpEl('div','bp-opp');let side=s.sideEarned?Tz('已完成 · 军备回收+5个百分点','Achieved · equipment recovery +5 points'):Tz('尚未完成','Opportunity remains');
      if(s.objective.kind==='evac')side+=' · '+(s.evac.filter(tacticalEvacuated).length)+'/'+s.evacNeed;
      if(s.objective.kind==='baggage'&&s.wagon?.dead&&!s.sideEarned)side=Tz('辎重已损失','Baggage lost');
      if(s.objective.kind==='harvest'&&!s.sideEarned)side+=' · '+Math.ceil(Math.max(0,90-(B.frontier?.elapsed||0)))+'s';
      opp.innerHTML='<b>'+Tz(...s.objective.name)+'</b><p>'+Tz(...s.objective.desc)+'</p><strong>'+side+'</strong>';box.appendChild(opp);}
    let intent=s.reservePending?Tz(`现有预备队约${Math.ceil(Math.max(0,s.reserveAt-B.t))}秒后投入。`,`Existing reserve commits in ${Math.ceil(Math.max(0,s.reserveAt-B.t))}s.`):s.reserveCancelled?Tz('预备队信路已被截断。','Reserve signal route cut.'):s.reserveReleased?Tz('现有预备队已投入。','The existing reserve has committed.'):'';
    if(B.skirm?.mode==='def'&&B.waves){const next=B.waves[B.wave+1];if(next){const dirs=[...new Set(next.g.map(g=>g[2]))].map(k=>({N:Tz('北','north'),E:Tz('东','east'),W:Tz('西','west'),S:Tz('南','south')}[k]||k));intent=Tz(`敌下一路来自${dirs.join(' / ')}，约${Math.ceil(Math.max(0,next.at-B.waveT))}秒。`,`Next column: ${dirs.join(' / ')} · ${Math.ceil(Math.max(0,next.at-B.waveT))}s.`);}}
    if(intent)box.appendChild(bpEl('div','bp-intent',intent));}}
function bpLog(){const box=$('bpBd-log');if(!box||!BP.open.log)return;
  const log=B.tactics?.log||[];const key=log.map(e=>e.t+e.zh).join('|');
  if(BP.keys.log===key)return;BP.keys.log=key;box.replaceChildren();
  const wrap=bpEl('div','bp-log');
  if(!log.length)wrap.appendChild(bpEl('p',null,Tz('尚无战报。','No reports yet.')));
  else for(const e of log.slice(0,8)){const row=bpEl('p');row.textContent=e.t+'s · '+Tz(e.zh,e.en);wrap.appendChild(row);}
  box.appendChild(wrap);}
function bpSupplies(){const box=$('bpBd-supplies');if(!box||!BP.open.supplies)return;
  const m=B.mod||{},key=[m.ammo,m.gren,Math.round(m.fuel),m.juma,B.weaponsFree,LANG].join('|');
  if(BP.keys.supplies===key)return;BP.keys.supplies=key;box.replaceChildren();
  const c=(v)=>v<=0?'out':'';
  const grid=bpEl('div','bp-sup');
  grid.innerHTML=`<div>${Tz('弹药','Ammo')} <b class="${c(m.ammo)}">${m.ammo??0}</b></div><div>${Tz('手雷','Grenades')} <b class="${c(m.gren)}">${m.gren??0}</b></div><div>${Tz('燃油','Fuel')} <b class="${c(m.fuel)}">${Math.round(m.fuel||0)}</b></div><div>${Tz('拒马','Barricades')} <b class="${c(m.juma)}">${m.juma??0}</b></div>`;
  box.appendChild(grid);
  const wf=bpEl('button','bp-btn'+(B.weaponsFree?' on':''),(B.weaponsFree?Tz('自由开火','Weapons free'):Tz('弹药管制','Ammo discipline'))+' [G]');
  wf.type='button';wf.onclick=()=>{B.weaponsFree=!B.weaponsFree;bpSync(true);};box.appendChild(wf);}
function bpToastTick(){if(!B?.msgQ?.length){if(BP.toast?.el)BP.toast.el.classList.remove('on');return;}
  const m=B.msgQ[0];m.t-=1/60;if(m.t<=0){B.msgQ.shift();if(BP.toast?.el&&!B.msgQ.length)BP.toast.el.classList.remove('on');return;}
  if(B.msgQ.length>4)B.msgQ.splice(1,B.msgQ.length-4);
  const el=BP.toast.el,key=m.zh+'|'+m.en;
  if(BP.toast.key!==key){BP.toast.key=key;el.innerHTML=(LANG!=='en'?'<div class="zh">'+m.zh+'</div>':'')+(LANG!=='zh'?'<div class="en">'+m.en+'</div>':'');}
  el.style.opacity=String(clamp(m.t*2,0,1));el.classList.add('on');}
function bpKeyMarker(){const s=B.key;if(!s||s.dead)return;
  const att=!s.dead&&B.t-(s.lastHit??-99)<1.6,pul=.5+.5*Math.sin(B.t*12);
  const p=w2s(s.x,s.y-40),M=46,on=p.x>M&&p.x<VW-M&&p.y>130&&p.y<VH-60,col=att?`rgba(255,${80+pul*80|0},50,1)`:'#ffd860';
  if(on){const by=p.y-26-Math.sin(B.t*4)*5;ctx.fillStyle=col;ctx.strokeStyle='#000';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(p.x,by+12);ctx.lineTo(p.x-10,by-4);ctx.lineTo(p.x+10,by-4);ctx.closePath();ctx.fill();ctx.stroke();}
  else{const cx=VW/2,cy=VH/2+20,a=Math.atan2(p.y-cy,p.x-cx),hw=VW/2-290,hh=VH/2-150,ddx=p.x-cx,ddy=p.y-cy,kk=Math.min(hw/Math.max(1,Math.abs(ddx)),hh/Math.max(1,Math.abs(ddy)),1);let ex=cx+ddx*kk,ey=cy+ddy*kk;const L=B.ctrlBody(),dm=Math.round(Math.hypot(L.x-s.x,L.y-s.y)/TS*1.5);
    ctx.save();ctx.translate(ex,ey);ctx.rotate(a);ctx.fillStyle=col;ctx.strokeStyle='#000';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(20,0);ctx.lineTo(-8,-13);ctx.lineTo(-2,0);ctx.lineTo(-8,13);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
    const lx=clamp(ex-Math.cos(a)*44,60,VW-60),ly=clamp(ey-Math.sin(a)*30,Math.max(150, (typeof getComputedStyle==='function'?parseFloat(getComputedStyle(document.body).getPropertyValue('--bp-h'))||40:40)+20),VH-60);
    ctx.font='bold 13px sans-serif';ctx.textAlign='center';const lb='🌾 '+Tz('粮仓','Granary')+' '+dm+'m';const lw=ctx.measureText(lb).width+12;ctx.fillStyle='rgba(20,10,4,.75)';ctx.fillRect(lx-lw/2,ly-14,lw,19);ctx.fillStyle=col;ctx.fillText(lb,lx,ly);}
  if(att){const g=ctx.createRadialGradient(VW/2,VH/2,Math.min(VW,VH)*.4,VW/2,VH/2,Math.max(VW,VH)*.7);g.addColorStop(0,'rgba(200,0,0,0)');g.addColorStop(1,`rgba(200,20,0,${.12+.14*pul})`);ctx.fillStyle=g;ctx.fillRect(0,0,VW,VH);}}
function bpOfficerNames(){if(!B?.skirm||typeof serviceName!=='function')return;
  for(const u of B.units)if(u.serviceOfficer&&!u.dead){const p=w2s(u.x,u.y);ctx.save();txt(serviceName(u.serviceOfficer),p.x,p.y-32*CAM.z,11,'#ffe5a5','center','bold ');ctx.restore();}}
function bpSheetOpen(){return bpPhone()&&BP.ids.some(id=>BP.open[id]&&bpShowTab(id));}
function bpDrawHUD(){if(!bpEnsure())return;
  bpStrip();bpSquad();bpTroops();bpOrders();bpIntel();bpLog();bpSupplies();
  if(B.key)bpKeyMarker();
  if(B.boss&&!B.boss.dead){const w=420,by= (bpPhone()?76:48);panel(VW/2-w/2,by,w,28);txt(Tz(B.boss.def.zh,B.boss.def.en),VW/2,by+14,12,'#ffb090','center','bold ');ctx.fillStyle='#400';ctx.fillRect(VW/2-w/2+8,by+18,w-16,6);ctx.fillStyle='#e03020';ctx.fillRect(VW/2-w/2+8,by+18,(w-16)*B.boss.hp/B.boss.maxhp,6);}
  if(!bpSheetOpen()){drawMinimap();if(B.abil)drawAbilBar();}
  bpToastTick();
  drawSelBox();drawTooltip();
  if(B.tut&&!B.tut.done)drawTutorial();
  if(WHEEL.on)drawWheel();
  if(HELP_ON)drawHelp();
  if(B.paused&&!HELP_ON){ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(0,0,VW,VH);}
  if(B.truck&&B.truck.driver){panel(VW/2-110,VH-70,220,34);txt(Tz(`驾驶${LORE.vehicle.zh} · 速度 ${Math.abs(B.truck.spd)|0}`,`Driving the ${LORE.vehicle.en} · speed ${Math.abs(B.truck.spd)|0}`),VW/2,VH-48,13,'#ffd8a0','center');}
  bpOfficerNames();}
function bpSync(force){if(!bpActive()){bpUnmount();return;}
  if(!BP.built)bpBuild();document.body.classList.add('bp-on');
  if(force)BP.keys={};bpApply();bpStrip();bpSquad();bpTroops();bpOrders();bpIntel();bpLog();bpSupplies();}

{const old=drawHUD;drawHUD=function(){if(bpActive())return bpDrawHUD();bpUnmount();return old.apply(this,arguments);};}
{const old=hudHit;hudHit=function(sx,sy){if(!bpActive())return old.apply(this,arguments);
  const ab=typeof abilHit==='function'&&abilHit(sx,sy);if(ab)return{k:'ab',id:ab};
  const mm=miniRect();if(!bpSheetOpen()&&sx>=mm.x&&sx<=mm.x+mm.w&&sy>=mm.y&&sy<=mm.y+mm.h)return{k:'mm',wx:(sx-mm.x)/mm.s,wy:(sy-mm.y)/mm.s};
  return null;};}
{if(typeof fmBegin==='function'){const old=fmBegin;fmBegin=function(){const r=old.apply(this,arguments);bpOnDeploy(true);if(bpActive()){if(!BP.built)bpBuild();bpApply();bpSync(true);}return r;};}}
{if(typeof fmEnd==='function'){const old=fmEnd;fmEnd=function(){const r=old.apply(this,arguments);bpOnDeploy(false);if(BP.built)bpApply();return r;};}}
{if(typeof fmPaint==='function'){const old=fmPaint;fmPaint=function(){const r=old.apply(this,arguments);if(BP.built)bpApply();return r;};}}
{const old=show;show=function(...args){const r=old.apply(this,arguments);if(MODE!=='battle')bpUnmount();return r;};}
addEventListener('resize',()=>{if(bpActive())bpSync(true);});

window.__bp=BP;
BP.toggle=bpToggle;BP.sync=bpSync;BP.active=bpActive;BP.rects=function(){
  const els=[document.getElementById('bpStrip'),document.getElementById('bpToast'),...BP.ids.map(id=>document.getElementById('bp-'+id)),document.getElementById('fmDeploy'),document.getElementById('tacticalUI'),document.getElementById('battleObjectiveCard'),document.getElementById('companionSkills')].filter(Boolean);
  return els.map(el=>{const r=el.getBoundingClientRect(),cs=getComputedStyle(el);return{id:el.id,x:r.x,y:r.y,w:r.width,h:r.height,open:el.classList.contains('on')||el.id==='bpStrip'||(el.id==='bpToast'&&el.classList.contains('on')),hidden:el.hidden||cs.display==='none'||cs.visibility==='hidden'||r.width<1||r.height<1};});
};
BP.overlaps=function(pad=1){
  const vis=BP.rects().filter(r=>!r.hidden&&(r.open||r.id==='bpStrip'||r.id==='bpToast'));
  const hits=[];for(let i=0;i<vis.length;i++)for(let j=i+1;j<vis.length;j++){const a=vis[i],b=vis[j];
    if(a.id==='bpToast'||b.id==='bpToast')continue;
    if(a.id==='fmDeploy'&&(b.id==='bp-form'||b.id==='bpStrip')||b.id==='fmDeploy'&&(a.id==='bp-form'||a.id==='bpStrip'))continue;
    if(a.x+pad<b.x+b.w&&b.x+pad<a.x+a.w&&a.y+pad<b.y+b.h&&b.y+pad<a.y+a.h)hits.push([a.id,b.id]);}
  return hits;
};
