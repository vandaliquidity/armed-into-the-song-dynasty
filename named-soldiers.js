'use strict';
// v0.71 (t269) Named soldiers and their service records.
//  - Veteran Zhao at the gate, and one named standout in every company, keep a personal record: battles (date and place),
//    kills per battle and in total, notable kills (officers, Iron Sparrowhawks, chieftains), wounds and scars.
//  - Kills come from the real battle result: in a fought battle from the enemies each troop type actually cut down (kill()),
//    in an auto-resolved one from the result's kill count, shared by each company's part of the line.
//  - Clicking the gate veteran or a veteran on the lanes opens his record card (ui-system.js styling).
const NS={V:1,MON:['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
 RANK:[['乡兵','Militiaman'],['伍长','Squad leader'],['什长','File leader'],['队将','Platoon officer'],['都头','Company sergeant']],
 NOTE:{iron:['铁鹞子','an Iron Sparrowhawk'],boss:['敌军统军','an enemy commander'],officer:['敌军军官','an enemy officer'],xiron:['铁浮屠','an Iron Pagoda rider']},
 WOUND:[['箭伤','arrow wound'],['刀伤','sabre cut'],['枪伤','spear thrust'],['坠马','thrown from a horse'],['烧伤','burn']],
 PART:[['左肩','left shoulder'],['右臂','right arm'],['大腿','thigh'],['肋下','ribs'],['额角','brow']]};
function nsState(){if(!CG)return null;const S=CG.ns||(CG.ns={v:NS.V,list:{},seq:1});S.list=S.list||{};if(!S.list.zhao)S.list.zhao=nsZhao();return S;}
function nsZhao(){return {id:'zhao',name:['赵勇','Zhao Yong'],uid:null,home:HOME,gate:true,rank:4,company:['清河寨门守卒','Qinghe gate watch'],spr:'song_spear',
 past:[{when:['政和五年','1115'],at:['臧底河城','Zangdi River fort'],note:['随刘延庆攻夏，败退','with Liu Yanqing against the Xia; driven back']},{when:['重和二年','1119'],at:['统安城','Tong\'an'],note:['刘法战殁，他背着同伍逃出','Liu Fa fell; he carried a squadmate out']},{when:['宣和元年','1119'],at:['震武军','Zhenwu'],note:['守城三月','held the walls for three months']}],
 battles:[],kills:0,notable:[],wounds:[{zh:'左肩箭疤（统安城，1119）',en:'arrow scar on the left shoulder (Tong\'an, 1119)'},{zh:'右手缺两指（臧底河，1115）',en:'two fingers lost on the right hand (Zangdi River, 1115)'}],alive:true};}
function nsH(s){let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return ((h>>>0)%10000)/10000;}
function nsFor(u){const S=nsState();if(!u||u.tm===1)return null;let r=Object.values(S.list).find(x=>x.uid===u.id&&x.alive);if(r)return r;
 const nm=typeof vwName==='function'?vwName('ns:'+u.id,false):{zh:'无名',en:'Nameless'};const id='n'+(S.seq++);
 r={id,name:[nm.zh,nm.en],uid:u.id,home:u.home||HOME,rank:0,company:null,spr:(typeof UNITS!=='undefined'&&UNITS[UT[u.type]?.eng]?.spr)||'song_spear',battles:[],kills:0,notable:[],wounds:[],alive:true,since:campaignMonth()};S.list[id]=r;return r;}
function nsCompany(r){if(r.company)return r.company;const u=CG.U[r.uid];const n=u?serviceCompany(u).name:null;return n?[n,n]:['已解散','disbanded'];}
function nsDate(m){const y=historyStartYear()+Math.floor((m-1)/12),mo=(m-1)%12;return `${y}·${NS.MON[mo]}`;}
function nsStripes(r){return (r.past?.length||0)+Math.floor(r.battles.length/2);}
function nsRankOf(r){const k=r.gate?4:Math.min(4,Math.floor(r.battles.length/2)+(r.kills>=20?1:0));return NS.RANK[k];}
// ---- battle data: count what each troop type actually killed, and the notable foes
{const old=kill;kill=function(u,src){try{if(B&&u&&u.team===1&&!u.dead&&src&&src.team===0){B.nsK=B.nsK||{};const t=src.type||src.def?.type||'_';B.nsK[t]=(B.nsK[t]||0)+1;
  const d=u.def||{},key=d.boss?'boss':u.type==='iron'||d.spr==='xia_iron'?'iron':u.type==='xiron'?'xiron':d.officer||u.serviceOfficer?'officer':null;if(key){B.nsN=B.nsN||[];B.nsN.push({t,key});}}}catch(e){}return old.apply(this,arguments);};}
{const old=resolveBattle;resolveBattle=function(q,win,r){let pre=null;try{const us=qUnits(q).filter(u=>u&&u.men>0&&u.tm!==1);pre={us:us.map(u=>({u,men:u.men,pow:unitPow(u)})),tk:r&&!r.auto&&B?.nsK?{...B.nsK}:null,nn:r&&!r.auto&&B?.nsN?B.nsN.slice():[],kills:r?.kills||0};}catch(e){}
 const res=old.apply(this,arguments);try{if(pre&&res)nsRecord(q,win,res,pre);}catch(e){console.error(e);}return res;};}
function nsRecord(q,win,res,pre){const S=nsState(),mo=campaignMonth(),at=q.terr,seed=mo+':'+at;let tot=0;for(const p of pre.us)tot+=p.pow;
 const byType={};for(const p of pre.us)byType[p.u.type]=(byType[p.u.type]||0)+p.men;const entries=[];
 for(const p of pre.us){const r=nsFor(p.u);if(!r)continue;let K=pre.tk?Math.round((pre.tk[p.u.type]||0)*p.men/Math.max(1,byType[p.u.type])):Math.round((res.kills||pre.kills)*(tot?p.pow/tot:0));
  const h=nsH(r.id+seed),mine=Math.max(K>0&&h>.35?1:0,Math.round(K*(.03+.06*h)));const notable=[];pre.nn.forEach((n,i)=>{if(n.t===p.u.type&&notable.length<3&&nsH(r.id+seed+'n'+i)<.3)notable.push(n.key);});
  const lost=Math.max(0,p.men-(CG.U[p.u.id]?.men||0))/Math.max(1,p.men);let wound=null;if(nsH(r.id+seed+'w')<lost*1.6){const w=NS.WOUND[Math.floor(nsH(r.id+seed+'k')*NS.WOUND.length)],pt=NS.PART[Math.floor(nsH(r.id+seed+'p')*NS.PART.length)];wound={zh:`${pt[0]}${w[0]}（${tName(at)}，${nsDate(mo)}）`,en:`${w[1]}, ${pt[1]} (${CT[at]?.en||at}, ${nsDate(mo)})`};r.wounds.push(wound);}
  const e={month:mo,at,win:!!win,kills:mine,notable,wound:!!wound,auto:!pre.tk};r.battles.unshift(e);r.battles.length=Math.min(40,r.battles.length);r.kills+=mine;for(const n of notable)r.notable.push({key:n,month:mo,at});
  if(!CG.U[p.u.id]||CG.U[p.u.id].men<=0){if(nsH(r.id+seed+'d')<.5){r.alive=false;r.fell={month:mo,at};}else r.uid=null;}entries.push(r.id);}
 // the gate veteran fights when Qinghe itself is attacked
 if(at===(S.list.zhao.home||HOME)&&q.type==='def'){const z=S.list.zhao,K=pre.tk?Object.values(pre.tk).reduce((a,b)=>a+b,0):(res.kills||0),mine=Math.max(1,Math.round(K*.04));z.battles.unshift({month:mo,at,win:!!win,kills:mine,notable:[],wound:false,auto:!pre.tk});z.kills+=mine;}
 return entries;}
// ---- the record card
function nsLine(r){const last=r.battles[0];if(r.gate){const names=typeof vwMemorialNames==='function'?vwMemorialNames():[];return names.length?Tz(`碑上有${names.length}个名字。我替他们守着这道门。`,`There are ${names.length} names on the wall. I keep this gate for them.`):Tz('统安城那天，我发誓再也不丢下一个弟兄。','The day Tong\'an fell I swore I would never leave a man behind again.');}
 if(!last)return Tz('还没上过阵。听老兵说，第一仗最难熬。','Not blooded yet. The old hands say the first fight is the worst.');
 if(last.notable.length)return Tz(`在${tName(last.at)}，我亲手撂倒了${NS.NOTE[last.notable[0]][0]}。手到现在还在抖。`,`At ${CT[last.at]?.en||last.at} I brought down ${NS.NOTE[last.notable[0]][1]} myself. My hands still shake.`);
 if(last.wound)return Tz('伤口还疼，但我还站得住。','The wound still aches, but I can stand my post.');return last.win?Tz(`${tName(last.at)}那一仗，我们守住了。`,`We held at ${CT[last.at]?.en||last.at}.`):Tz(`${tName(last.at)}没守住。下回不会了。`,`We lost at ${CT[last.at]?.en||last.at}. Not next time.`);}
function nsCard(r){$('vwDlg')?.remove();$('nsCard')?.remove();const d=document.createElement('div');d.className='panel vw-dlg ns-card';d.id='vwDlg';d.setAttribute('role','dialog');d.setAttribute('aria-label',Tz(...r.name));
 const port=typeof vwPortrait==='function'?vwPortrait(r.spr||'song_spear'):document.createElement('div');d.appendChild(port);const body=document.createElement('div');body.className='sw-card ns-body';
 const stripes=nsStripes(r),rk=nsRankOf(r),comp=nsCompany(r);
 let h=`<div class="sw-h">${Tz(...r.name)}${r.alive?'':' <small>✝</small>'}</div><div class="sw-note">${Tz(...rk)} · ${Tz(...comp)}</div><div class="ns-stripes" aria-label="${stripes} service stripes">${'<i></i>'.repeat(Math.min(12,stripes))}<span>${stripes} ${Tz('道军功','service stripes')}</span></div>`;
 h+=`<div class="sw-row ns-stats"><span class="sw-chip">${Tz('阵仗','Battles')} <b>${r.battles.length+(r.past?.length||0)}</b></span><span class="sw-chip">${Tz('斩获','Kills')} <b data-ns-kills="${r.kills}">${r.kills}</b></span><span class="sw-chip">${Tz('要敌','Notable')} <b>${r.notable.length}</b></span><span class="sw-chip">${Tz('伤','Wounds')} <b>${r.wounds.length}</b></span></div>`;
 const rows=r.battles.slice(0,10).map(b=>`<tr><td>${nsDate(b.month)}</td><td>${tName(b.at)}</td><td>${b.win?'✔':'✘'}</td><td class="ns-k">${b.kills}</td><td>${b.notable.map(k=>Tz(...NS.NOTE[k])).join(', ')}${b.wound?' 🩹':''}</td></tr>`).join('');
 const past=(r.past||[]).map(p=>`<tr class="ns-past"><td>${Tz(...p.when)}</td><td>${Tz(...p.at)}</td><td>—</td><td class="ns-k">—</td><td>${Tz(...p.note)}</td></tr>`).join('');
 h+=`<div class="ns-tw"><table class="ns-t"><thead><tr><th>${Tz('时间','Date')}</th><th>${Tz('地点','Place')}</th><th></th><th>${Tz('斩','Kills')}</th><th>${Tz('记事','Notes')}</th></tr></thead><tbody>${rows||(past?'':`<tr><td colspan="5">${Tz('尚无战功记录','No battles yet')}</td></tr>`)}${past}</tbody><tfoot><tr><td colspan="3">${Tz('合计','Total')}</td><td class="ns-k">${r.kills}</td><td>${r.past?.length?Tz('入清河前的战事未计斩获','kills before Qinghe service not recorded'):''}</td></tr></tfoot></table></div>`;
 if(r.notable.length)h+=`<div class="sw-p">⚔ ${r.notable.slice(0,6).map(n=>`${Tz(...NS.NOTE[n.key])} (${tName(n.at)}, ${nsDate(n.month)})`).join(' · ')}</div>`;
 h+=`<div class="sw-p">🩹 ${r.wounds.length?r.wounds.slice(-5).map(w=>Tz(w.zh,w.en)).join(' · '):Tz('身上没有伤疤','no scars yet')}</div><div class="vw-line">“${nsLine(r)}”</div>`;
 body.innerHTML=h;const a=document.createElement('div');a.className='vw-acts';a.appendChild(btn('关闭','Close',()=>d.remove()));body.appendChild(a);d.appendChild(body);campEl().appendChild(d);if(typeof VWX!=='undefined')VWX.dlg=d;return d;}
// clicks: the gate veteran and veterans walking the lanes
{const old=vwPersonDialog;vwPersonDialog=function(k){if(k==='vet'){const S=nsState();return nsCard(S.list.zhao);}return old.apply(this,arguments);};}
function nsLaneVets(id){return (typeof vwVeterans==='function'?vwVeterans(id):[]).slice(0,mobNarrow()?2:4);}
{const old=vwPick;vwPick=function(sx,sy){const r=old.apply(this,arguments);if(r&&r.k==='person')return r;try{if(MODE==='cvil'&&CVIL._sc){const scene=townScene(),p=vwWorld(sx,sy),R=Math.max(14,16/CVIL._sc),P=scene.veteranRoute;if(P?.length&&scene.veteranRouteLength){const vets=nsLaneVets(scene.id);for(const [i,u] of vets.entries()){const ph=(VWX.t*.05+i*.27)%1,k=ph<.5?ph*2:2-ph*2,pos=vwAlong(P,k*scene.veteranRouteLength);if(p.x>pos.x-R&&p.x<pos.x+R&&p.y>pos.y-R*2.6&&p.y<pos.y+R*.6)return {k:'nsvet',u};}}}}catch(e){}return r;};}
{const old=vwClick;vwClick=function(h){if(h&&h.k==='nsvet'){nsCard(nsFor(h.u));return true;}return old.apply(this,arguments);};}
const NS_CSS=`#campUI .ns-card{max-width:min(560px,94vw);width:min(560px,94vw);max-height:86vh;overflow:auto;box-sizing:border-box}
.ns-card .ns-body{flex:1;min-width:0}.ns-stripes{display:flex;align-items:center;gap:3px}.ns-stripes i{display:inline-block;width:6px;height:14px;background:var(--sw-gold);transform:skewX(-18deg);border-radius:1px}.ns-stripes span{margin-left:6px;font-size:12px;opacity:.8}
.ns-tw{max-height:220px;overflow:auto;border:1px solid rgba(184,134,46,.35);border-radius:var(--sw-r1)}.ns-t{width:100%;border-collapse:collapse;font-size:12px;font-variant-numeric:tabular-nums}.ns-t th,.ns-t td{padding:3px 6px;text-align:left;border-bottom:1px solid rgba(184,134,46,.18)}.ns-t th{color:var(--sw-gold);position:sticky;top:0;background:var(--sw-paper2)}.ns-t .ns-k{text-align:right}.ns-t tfoot td{font-weight:bold;color:var(--sw-gold)}.ns-past td{opacity:.7;font-style:italic}
@media (max-width:480px){#campUI .ns-card{flex-direction:column;align-items:stretch}#campUI .ns-card .vw-port{align-self:center}.ns-t{font-size:11px}}`;
{const st=document.createElement('style');st.id='nsCss';st.textContent=NS_CSS;document.head.appendChild(st);}
window.__ns={NS,state:nsState,forUnit:nsFor,card:nsCard,record:nsRecord};
