'use strict';
// t268 livestock: Xia sheep flocks and Jin cattle herds grazing on the tile map (Blender-rendered sheet
// assets/hi/animals_map.webp, same camera and ink as the map icons). Herds wander near their home town each month.
// A Song band that ends its month on or next to a foreign herd drives it off: grain and silver now, a herd that
// grazes by your nearest town from then on (and a grudge: that people raid more). Raiders can steal your herds back.
const LV={V:'t268',img:null,ok:false,fw:36,fh:39,ax:13.4,ay:26,row:{sheep0:0,sheep1:1,cow0:2,cow1:3,cow2:4},MAX:22,RESP:6,ver:0};
function lvImg(){if(LV.img)return LV.img;const im=new Image();im.onload=()=>{LV.ok=true;};im.src='assets/hi/animals_map.webp?v=af44a6a7';LV.img=im;return im;}
function lvState(){if(!CG)return null;if(!CG.lv){CG.lv={v:1,nid:1,herds:[],anger:{xia:0,jin:0},gone:[]};lvSeed();}return CG.lv;}
function lvFree(t){return t!=null&&tlPass(t)&&!TL.tt.has(t)&&TL.ter[t]!==TRV_LV;}
const TRV_LV=5;
function lvNear(t0,r,h){const W=TL.W,i0=t0%W,j0=Math.floor(t0/W),c=[];for(let dj=-r;dj<=r;dj++)for(let di=-r;di<=r;di++){if(Math.max(Math.abs(di),Math.abs(dj))<2)continue;const i=i0+di,j=j0+dj;if(i<0||j<0||i>=W||j>=TL.H)continue;const t=j*W+i;if(lvFree(t))c.push(t);}
  return c.length?c[Math.floor(h*c.length)%c.length]:null;}
function lvNew(own,home,i){const S=CG.lv,xia=own==='xia',h=siH('lv',home,i,S.nid),kind=xia?(h<.75?'sheep':'cow'):(h<.2?'sheep':'cow');const t0=TL.town[home];const t=lvNear(t0,3,siH('lvt',home,i,S.nid));if(t==null)return null;
  const coat=kind==='sheep'?(siH('lvc',home,S.nid)<.7?0:1):(xia?2:Math.floor(siH('lvc',home,S.nid)*2));
  const H={id:S.nid++,kind,coat,own,home,t,n:Math.round((kind==='sheep'?36:16)+siH('lvn',home,i)*(kind==='sheep'?40:16)),born:campaignMonth()};S.herds.push(H);return H;}
function lvSeed(){if(!tlEnsure())return;const ids=Object.keys(CG.T).filter(id=>CG.T[id].own==='xia'||CG.T[id].own==='jin').sort((a,b)=>siH('lvs',a)-siH('lvs',b));
  for(const id of ids){if(CG.lv.herds.length>=LV.MAX)break;lvNew(CG.T[id].own,id,0);}}
function lvHerdAt(t,r){const S=lvState();if(!S)return null;r=r||0;return S.herds.find(h=>!h.with&&tlDt(h.t,t)<=r)||null;}
function tlDt(a,b){const W=TL.W;return Math.max(Math.abs(a%W-b%W),Math.abs(Math.floor(a/W)-Math.floor(b/W)));}
function lvVal(h){return h.kind==='cow'?{grain:Math.round(h.n*2.5),silver:Math.round(h.n*.4)}:{grain:Math.round(h.n*1.5),silver:Math.round(h.n*.5)};}
function lvNearOwnTown(t){let best=HOME,bd=1e9;for(const id in CG.T){if(CG.T[id].own!=='qh')continue;const d=tlDt(TL.town[id],t);if(d<bd){bd=d;best=id;}}return best;}
function lvCapture(h,a){const S=lvState(),v=lvVal(h),was=h.own;CAMP.res.grain=(CAMP.res.grain||0)+v.grain;CAMP.res.silver=(CAMP.res.silver||0)+v.silver;
  if(was==='xia'||was==='jin'){S.anger[was]=(S.anger[was]||0)+1;S.gone.push({home:h.home,own:was,at:campaignMonth()+LV.RESP});if(typeof sfAdd==='function'&&was==='jin'){}}
  const home=lvNearOwnTown(h.t);h.own='qh';h.home=home;h.t=lvNear(TL.town[home],2,siH('lvo',h.id))??h.t;h.with=null;LV.ver++;
  cgLog(h.kind==='cow'?'🐄':'🐑',(a?armyName(a)+' · ':'')+Ts(`掠得${was==='xia'?'夏人':was==='jin'?'金人':''}${h.kind==='cow'?'牛':'羊'}${h.n}头：粮${v.grain}、银${v.silver}，赶回${CT[home].zh}放牧`,`drove off ${h.n} ${h.kind==='cow'?'cattle':'sheep'}${was==='xia'?' from the Xia':was==='jin'?' from the Jin':''}: ${v.grain} grain, ${v.silver} silver; they now graze by ${CT[home].en}`));return v;}
// monthly: wander, captures by armies, yield of own herds, respawn of driven-off herds
function lvMonth(force){const S=lvState();if(!S||!tlEnsure())return;const mo=campaignMonth();if(!force&&S.mo===mo)return;S.mo=mo;
  for(const a of CG.armies||[]){if(!armyUnits(a).length)continue;const at=tlArmyTile(a);for(const h of S.herds){if(h.with||h.own==='qh')continue;if(tlDt(at,h.t)<=1)lvCapture(h,a);}}
  for(const h of S.herds){if(h.with)continue;const ht=TL.town[h.home];if(h.own!=='qh'&&CG.T[h.home]?.own==='qh'){h.own='qh';}const nt=lvNear(ht,h.own==='qh'?2:3,siH('lvw',h.id,mo));if(nt!=null&&tlDt(nt,h.t)<=2)h.t=nt;}
  let g=0,s=0;for(const h of S.herds)if(h.own==='qh'&&!h.with){g+=Math.round(h.n*(h.kind==='cow'?.25:.15));s+=Math.round(h.n*.05);}if(g){CAMP.res.grain=(CAMP.res.grain||0)+g;CAMP.res.silver=(CAMP.res.silver||0)+s;}
  S.gone=S.gone.filter(x=>{if(x.at>mo)return true;if(CG.T[x.home]?.own===x.own&&S.herds.length<LV.MAX+6)lvNew(x.own,x.home,mo);return false;});LV.ver++;}
// drawing: a small flock of sprites per herd, each animal grazing or ambling on its own clock
function lvFrame(kind,coat,face,pose){const row=LV.row[kind+coat]??0,dx=Math.cos(face),dy=Math.sin(face);let d,flip=false;if(Math.abs(dx)>Math.abs(dy)*.9){d=0;flip=dx<0;}else d=dy>0?1:2;return {sx:(d*2+pose)*LV.fw,sy:row*LV.fh,flip};}
function lvDrawHerd(g,h,sc){const q=tlXY(h.t),s=c2s(q.x,q.y);if(!mlVis(s,60))return;const im=lvImg();if(typeof livestockArtLoad==='function')livestockArtLoad();if(!LV.ok&&!(typeof LIVESTOCK_ART!=='undefined'&&LIVESTOCK_ART.sheets[h.kind]?.ready))return;const n=Math.min(h.kind==='cow'?5:7,2+Math.round(h.n/(h.kind==='cow'?5:9))),k=sc*(h.kind==='cow'?.5:.46)*Math.min(1.25,Math.max(.7,CC.z*.8));
  const pts=[];for(let i=0;i<n;i++){const a=siH('lva',h.id,i)*TAU,r=(12+siH('lvr',h.id,i)*22)*k,T=CTIME*.25+siH('lvp',h.id,i)*9,walk=(Math.floor(T)%3)===0,fr=T%1;
    const wob=walk?fr*8*k:0,face=a+1.3+(siH('lvf',h.id,i,Math.floor(T/3))-.5)*2.4;pts.push({x:s.x+Math.cos(a)*r*1.3+Math.cos(face)*wob,y:s.y+Math.sin(a)*r*.6+Math.sin(face)*wob*.5,face,pose:walk?1+Math.floor(fr*4)%2:0});}
  pts.sort((a,b)=>a.y-b.y);for(const p of pts){if(typeof livestockDraw==='function'&&livestockDraw(g,h.kind,p.x,p.y,p.face,p.pose,(h.kind==='cow'?28:22)*k))continue;const f=lvFrame(h.kind,h.coat,p.face,p.pose?1:0),w=LV.fw*k,hh=LV.fh*k;g.save();g.translate(p.x,p.y);if(f.flip)g.scale(-1,1);g.drawImage(im,f.sx,f.sy,LV.fw,LV.fh,-LV.ax*k,-LV.ay*k,w,hh);g.restore();}
  if(h.own==='qh'&&CC.z>.9){g.font=`${Math.round(10*sc)}px sans-serif`;g.textAlign='center';g.fillStyle='rgba(255,240,200,.9)';g.fillText('⚑',s.x,s.y-18*k);}}
function lvDraw(g){if(!CG||MODE!=='camp'||!TL.ready)return;const S=lvState();if(!S)return;const sc=iconScale();for(const h of S.herds){if(h.with)continue;if(h.own!=='qh'&&typeof rtSeen==='function'&&!rtSeen(h.t))continue;lvDrawHerd(g,h,sc);}}
{const old=drawRaids;drawRaids=function(g){try{lvDraw(g);}catch(e){console.error('lv draw',e);}return old.apply(this,arguments);};}
if(typeof tlTileCard==='function'){const old=tlTileCard;tlTileCard=function(t){const w=old.apply(this,arguments);try{const h=lvHerdAt(t,1);if(h){const v=lvVal(h),d=rsEl('div','tip');
  d.innerHTML=`${h.kind==='cow'?'🐄':'🐑'} <b>${h.own==='qh'?Ts('自家','Your'):h.own==='xia'?Ts('夏人','Xia'):h.own==='jin'?Ts('金人','Jin'):''} ${Ts(h.kind==='cow'?'牛群':'羊群',h.kind==='cow'?'cattle herd':'sheep flock')}</b> · ${h.n} ${Ts('头','head')}<br>`+
   (h.own==='qh'?Ts('每月产粮，须防掠夺。','Gives grain every month; raiders will come for it.'):Ts(`部曲行至其旁一程内即可掠取：粮${v.grain}、银${v.silver}（结怨）。`,`March a band within 1 tile to drive it off: ${v.grain} grain, ${v.silver} silver (they will remember).`));w.prepend(d);}}catch(e){console.error(e);}return w;};}
{const old=campRefresh;campRefresh=function(){const r=old.apply(this,arguments);try{if(CG&&TL.ready)lvState();}catch(e){console.error(e);}return r;};}
window.__lv={LV,lvState,lvMonth,lvCapture,lvHerdAt,lvVal,lvDraw,tlDt,lvImg};
