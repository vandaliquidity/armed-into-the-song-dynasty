'use strict';
// One scene description owns buildings, collision, entrances and economic jobs.
// Saved buildings remain authoritative. Empty development slots have no model.
const TOWN={scene:null,version:6};
function townMonth(){return CG?((seasonOf(CG.turn)*3+(typeof monthOfSeason==='function'?monthOfSeason():1)-1)%12)+1:1;}
function townSeason(){return [3,3,0,0,0,1,1,1,2,2,2,3][townMonth()-1];}
const TOWN_STORE_GROUPS=[['grain','fish','vegetables','fruit','beans','salt'],['timber','stone','ore','clay','coal','copper','steel'],['hide','leather','hemp','cloth','paper','silk','tea'],['sulphur','nitre','charcoal','blackpowder','oil','herbs'],['wine','cosmetics','ceramics']];
function townKey(id){const s=CG.T[id];return [id,s.pop,s.prosp,Object.entries(s.bld).join(';'),Object.entries(s.businesses||{}).map(([k,b])=>k+':'+b.level+':'+!!b.build).join(';'),building(id).map(b=>b.k).join(';'),hospLv(id),(CG.vw?.fallen||[]).length,(CG.vw?.banners||[]).length,(CG.service?.fallenCompanies||[]).length,Object.values(CG.service?.people||{}).filter(p=>p.status==='dead').length,+(s.st.horse>0),campaignMonth()].join('|');}
function townScene(id=CVIL.id){const key=townKey(id);if(TOWN.scene?.key===key)return TOWN.scene;
 const s=CG.T[id],identity=villageIdentity(id),R=srand(identity.seed),type=identity.type,mirror=false;
 const width=2700,height=2700,records=[],reserved=[],byKey={},stock=[],fields=[];
 const gate={x:width/2,y:height-220},flip=x=>x;
 const streets=townStreetLayout(width,height,gate,false);reserved.push(...streets.reserve);
 const overlaps=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
 function place(k,x,y,w=180,h=165,extra={}){
  const hint={k,model:'courtyard',...extra},art=songBuildingSpec(hint,id);
  if(art&&!['yard','stable','dev:farm'].includes(k))[w,h]=art.box_wu;
  const pref=townPlotPreference(k,extra,identity),candidates=townPlotCandidates(extra.house,pref),pad=extra.house?2:10;
  let rect,at;
  for(const q of candidates){const r=[q.x-w/2-pad,q.y-h-8,q.x+w/2+pad,q.y+10];
   if(r[0]>220&&r[2]<width-220&&r[1]>210&&r[3]<gate.y-50&&!reserved.some(a=>overlaps(r,a))){at=q;rect=r;break;}}
  if(!at){if(extra.house||extra.civic)return null;throw Error('No clear town plot: '+id+' '+k);}
  x=at.x;y=at.y;reserved.push(rect);const record={k,x,y,w,h,door:{x,y:y-8},rect,model:'courtyard',built:false,...extra};records.push(record);byKey[k]=record;return record;
 }
 // Reserve every development's stable footprint, then show only real levels.
 const storeCount=Math.max(1,Math.min(3,s.bld.store||0));let square;
 for(let i=0;i<5;i++){const r=place('store:'+i,280+i*350,360,290,145,{model:'store',dev:STORE_KEYS[i],built:(s.bld[STORE_KEYS[i]]||0)>0,goods:TOWN_STORE_GROUPS.flat().filter(k=>warehouseAssigned(id,k)==='store:'+i)});stock.push(r);
  if(i===0){square={x:r.x,y:r.y+172,w:300,h:216,rect:[r.x-150,r.y+64,r.x+150,r.y+280],stage:{x:r.x-70,y:r.y+164,w:140,h:48},unload:{x:r.x+88,y:r.y+138},holding:{x:r.x+95,y:r.y+222}};reserved.push(square.rect);
  }
 }// v0.80 (t277): one warehouse on store:0 holds every good (warehouse.js)
 place('dev:granary',650,1550,440,145,{model:'granary',dev:'granary',built:!!s.bld.granary});
 const treasury=place('treasury',430,860,230,170,{model:'treasury',built:(s.bld.store||0)>0});
 const arm=place('armoury',850,890,220,160,{model:'armoury',built:(s.bld.yard||0)>0});
 const yard=place('yard',1000,1270,300,180,{model:'barracks',built:(s.bld.yard||0)>0});
 const stable=place('stable',1800,1600,360,260,{model:'stable',built:(s.bld.stable||0)>0});
 if(id===HOME){place('hall',1350,1510,230,190,{model:'yamen',civic:'hall',built:s.own==='qh'&&((CG.vw?.banners||[]).length>0||s.prosp>=45&&(s.bld.market||0)>0)});place('memorial',410,1490,170,95,{model:'memorial',civic:'memorial',built:s.own==='qh'&&((CG.vw?.fallen||[]).length>0||(CG.service?.fallenCompanies||[]).length>0||Object.values(CG.service?.people||{}).some(p=>p.status==='dead'))});}
 const hospital=place('hospital',270,1260,230,260,{model:'hospital',dev:'hosp',built:hospLv(id)>0});
 const farm=place('dev:farm',2580,1650,360,220,{model:'field',dev:'farm',built:!!s.bld.farm});
 for(const [i,k]of WK_ORDER.entries())place('dev:'+k,...[[1620,730],[2050,1000],[1370,850],[1870,740],[2100,1310],[2440,1130]][i],190,170,{model:SONG_WORKSHOP[WKV[k]]||'smithy',dev:k,built:!!s.bld[k]});
 const civic=['market','mine','quarry','lumber','saltw','hosp','wall','tower'];for(const [i,k]of civic.entries())if(!['hosp','wall','tower'].includes(k))place('dev:'+k,k==='market'?1080:2200+i%3*280,k==='market'?680:1350+Math.floor(i/3)*280,200,165,{model:k==='market'?'winehouse':k==='lumber'?'saddler':'smithy',dev:k,built:!!s.bld[k]});
 const bizKeys=Object.keys(DY_BUSINESSES),cols=type==='market'||type==='crossing'?4:type==='fort'?2:3;
 for(const [i,k]of bizKeys.entries())place('biz:'+k,1180+i%cols*260,370+Math.floor(i/cols)*285,185,175,{model:songBusinessModel(k),biz:k,built:!!s.businesses?.[k]?.level});
 byKey['dev:hosp']=hospital;byKey['dev:yard']=yard;byKey['dev:stable']=stable;byKey['dev:store']=stock[0];
 for(const k of ['wall','tower'])place('dev:'+k,650+(k==='wall'?-250:250),1180,120,125,{model:k==='tower'?'watchtower':'barracks',dev:k,built:k==='tower'&&!!s.bld.tower});
 if(farm.built)for(let i=0;i<Math.min(6,s.bld.farm*2);i++)fields.push({x:farm.x+(i%2-.5)*180,y:farm.y-130+Math.floor(i/2)*100});
 // Planned plots stay reserved so earned homes do not jump when a workshop is built.
 const currentHomes=s.pop>0?clamp(Math.round(s.pop/150),3,30):0,nh=typeof townEarnedHousing==='function'?townEarnedHousing(id,currentHomes):currentHomes,housing=[];const homeSites=[[180,690],[380,690],[1020,180],[1160,1030],[340,1190],[1390,1180],[930,200],[1230,220],[140,920],[1180,1450],[430,1470],[840,1510]];
 for(let i=0;i<nh;i++){const row=Math.floor(i/9),site=homeSites[i],x=site?site[0]:150+i%9*285+(type==='crossing'?row*80:0),y=site?site[1]:190+row*320;const h=place('home:'+i,x+(R()-.5)*40,y+(R()-.5)*30,135,120,{model:typeof townHomeModel==='function'?townHomeModel(id,i,s.prosp>55&&R()>.35?'courtyard':'cottage'):(s.prosp>55&&R()>.35?'courtyard':'cottage'),built:true,house:true,inhabited:i<currentHomes});if(h)housing.push(h);}
 const occupied=records.filter(r=>r.built||r.k==='stable'&&s.st.horse>0||building(id).some(b=>r.dev===b.k||r.k===b.k||STORE_KEYS.includes(b.k)&&r.dev===b.k)||s.businesses?.[r.biz]?.build),present=records.filter(r=>r.built),trees=[];for(let y=170;y<height-100;y+=160)for(let x=100;x<width-80;x+=150){const tx=x+(R()-.5)*80,ty=y+(R()-.5)*60;if(R()<(type==='farm'?.34:type==='city'?.12:.24)&&!(tx>square.rect[0]-35&&tx<square.rect[2]+35&&ty>square.rect[1]-50&&ty<square.rect[3]+40)&&!(Math.abs(tx-gate.x)<650&&ty>gate.y-950&&ty<gate.y+120)&&!townNearWall(streets,tx,ty)&&!streets.lines.some(l=>{const a=l.P[0],b=l.P[1];return Math.hypot(tx-clamp(tx,Math.min(a[0],b[0]),Math.max(a[0],b[0])),ty-clamp(ty,Math.min(a[1],b[1]),Math.max(a[1],b[1])))<l.w/2+40;})&&!(type==='crossing'&&ty>720&&tx>(mirror?width-76:20)&&tx<(mirror?width-20:76))&&!occupied.some(r=>tx>r.rect[0]-30&&tx<r.rect[2]+30&&ty>r.rect[1]-70&&ty<r.rect[3]+20)&&!occupied.some(r=>Math.abs(tx-r.x)<40&&ty>Math.min(503,r.y)&&ty<Math.max(503,r.y)))trees.push({x:tx,y:ty,v:Math.floor(R()*4)});}const water=type==='crossing'?{x:30,y:200,w:85,h:height-280}:null;
 const scene={key,id,width,height,identity,mirror,records,byKey,present,stock,fields,housing,gate,square,water,trees,streets,ground:null,jobs:[],people:[],animals:[],delivered:{},jobClock:0};
 const buildings=building(id);for(const b of buildings){const rec=byKey['dev:'+b.k]||byKey[b.k]||byKey[b.k==='store'?'store:0':b.k==='stable'?'stable':b.k==='yard'?'yard':'dev:'+b.k];if(rec){rec.construction={kind:'dev',key:b.k,cost:b.visualCost||devCost(b.k,s.bld[b.k])||{},token:b.visualToken||'legacy:'+b.k+':'+campaignMonth()};}}
 for(const [k,b]of Object.entries(s.businesses||{}))if(b.build&&byKey['biz:'+k])byKey['biz:'+k].construction={kind:'biz',key:k,cost:b.visualCost||dynastyBuildCost(id,k),token:b.visualToken||'legacy:biz:'+k+':'+campaignMonth()};
 TOWN.scene=scene;VWW=width;VWH=height;VILLAGE_NAV.current=null;townZones(scene);townPeople(scene);if(typeof townResidentsBind==='function')townResidentsBind(scene);return scene;
}
function townZones(scene){
 const rect=(r,p=25)=>[r.x-r.w/2-p,r.y-r.h,r.x+r.w/2+p,r.y+50];
 const group=rs=>[Math.min(...rs.map(r=>r.x-r.w/2))-30,Math.min(...rs.map(r=>r.y-r.h))-30,Math.max(...rs.map(r=>r.x+r.w/2))+30,Math.max(...rs.map(r=>r.y))+60];
 const store=scene.stock[0];VZ.store=[store.x-190,store.y-220,store.x+190,scene.square.rect[3]+20];
 for(const [zone,key]of [['treasury','treasury'],['arm','armoury'],['yard','yard'],['pad','stable'],['mkt','dev:market'],['fld','dev:farm']])VZ[zone]=rect(scene.byKey[key]);
 VZ.wk=group(WK_ORDER.map(k=>scene.byKey['dev:'+k]));VZ.gate=[scene.gate.x-150,scene.gate.y-200,scene.gate.x+150,scene.gate.y+60];VZ.well={x:scene.gate.x-90,y:scene.gate.y-130};VL.X=scene.byKey.hospital.x-110;VL.Y=scene.byKey.hospital.y-310;
}
function townPeople(scene){const R=srand(scene.identity.seed+44),n=typeof townResidentDisplayCount==='function'?townResidentDisplayCount(scene):CG.T[scene.id].pop>0?clamp(Math.round(CG.T[scene.id].pop/90),8,48):0,sites=scene.present.filter(r=>r.house||r.biz||r.dev);for(let i=0;i<n;i++){const at=sites[i%sites.length]||scene.gate;scene.people.push({x:at.door?.x||at.x,y:at.door?.y||at.y,tx:at.door?.x||at.x,ty:at.door?.y||at.y,wait:R()*2,ph:R(),f:Math.PI/2,spr:['villager','vil_w','vil_e','vil_k','merchant'][i%5],wk:null});}for(let i=0;i<Math.min(8,scene.housing.length);i++)scene.animals.push({x:scene.housing[i].x+45,y:scene.housing[i].y+40,home:scene.housing[i],f:R()*TAU,ph:R()});}
function townNav(){const scene=townScene();if(scene.nav)return scene.nav;const C=16,W=Math.ceil(VWW/C),H=Math.ceil(VWH/C),blocked=new Uint8Array(W*H),sites=[];
 const mark=(r,value=1)=>{for(let y=Math.max(0,Math.floor(r[1]/C));y<=Math.min(H-1,Math.floor(r[3]/C));y++)for(let x=Math.max(0,Math.floor(r[0]/C));x<=Math.min(W-1,Math.floor(r[2]/C));x++)blocked[y*W+x]=value;};
 for(const r of scene.records.filter(r=>r.built||r.construction)){if(r.model==='field')continue;if(r.model==='store'||r.model==='granary'){const half=r.model==='granary'?215:150;mark([r.x-half,r.y-65,r.x+half,r.y+12]);sites.push({...townWarehousePoint(r,'work'),k:'work',building:r.k});continue;}if(typeof SMITHY!=='undefined'&&SMITHY.ready&&smithyIs(r)){const b=SMITHY.meta.floor;mark([r.x-86,r.y-155,r.x+86,r.y+5]);mark([r.x+b[0],r.y+b[1],r.x+b[2],r.y+b[3]],0);mark([r.x-18,r.y-18,r.x+18,r.y+45],0);for(const key of ['anvil','furnace','bellows','input','output','tool','seat'])sites.push({...smithyPoint(r,key),k:'work',building:r.k});continue;}if(r.k==='yard'){const a=songBuildingPlacement(r);if(a&&songBuildingAllowed(scene.id)){mark([a.x-a.w*.43,a.y-a.h,a.x+a.w*.43,a.y+5]);mark([a.x-a.w*.32,a.y-a.h*.62,a.x+a.w*.32,a.y-16],0);mark([a.x-18,a.y-32,a.x+18,a.y+45],0);}continue;}if(r.k==='stable'){const P=townPaddock(r);mark([r.x-100,r.y-255,r.x+100,r.y-125]);if(songBuildingAllowed(scene.id)){mark([r.x-70,r.y-215,r.x+70,r.y-141],0);mark([r.x-18,r.y-160,r.x+18,r.y-105],0);}mark([P.x0,P.y0,P.x1,P.y0+8]);mark([P.x0,P.y0,P.x0+8,P.y1]);mark([P.x1-8,P.y0,P.x1,P.y1]);mark([P.x0,P.y1-8,P.x1,P.y1]);mark([r.x-25,P.y1-15,r.x+25,P.y1+20],0);mark([r.x-25,P.y0-20,r.x+25,P.y0+18],0);sites.push({x:r.x,y:r.y+28,k:'work'});continue;}const at=songBuildingPlacement(r),cut=songBuildingAllowed(scene.id)&&at?.spec.class==='W';const body=[r.x-r.w*.43,r.y-(r.model==='hospital'?r.h:72),r.x+r.w*.43,r.y+5];if(cut){mark([at.x-at.w*.43,at.y-at.h,at.x+at.w*.43,at.y+5]);mark([at.x-at.w*.36,at.y-at.h*.78,at.x+at.w*.36,at.y-16],0);mark([at.x-18,at.y-32,at.x+18,at.y+45],0);if(r.model==='hospital')for(const p of at.spec.beds_wu_from_anchor||[])mark([r.x+p.x-12,r.y+p.y-10,r.x+p.x+12,r.y+p.y+15]);for(const fixture of songBuildingFixtures(r))mark(fixture.box);for(const p of songBuildingStations(r))sites.push({...p,k:'work',building:r.k});}else{mark(body);mark([r.x-18,r.model==='hospital'?r.y-230:r.y-20,r.x+18,r.y+45],0);}sites.push({x:r.x,y:r.y+30,k:r.biz||r.dev?'work':'house'});}
 for(const tr of scene.trees)mark([tr.x-8,tr.y-6,tr.x+8,tr.y+6]);
 const water=scene.water;if(water){mark([water.x,water.y,water.x+water.w,water.y+water.h]);mark([water.x,480,water.x+water.w,530],0);}
 if(scene.square){const p=scene.square.stage;mark([p.x-p.w/2-4,p.y-p.h-6,p.x+p.w/2+4,p.y+4]);}
 townBoundary(scene,mark);scene.nav={key:scene.key,C,W,H,blocked,rects:[],sites,flows:new Map(),enclosure:scene.streets.polygon};townStreets(scene,scene.nav);return scene.nav;
}
// Keep the established routing and transfer API, backed by the scene's doors.
villageNav=townNav;__villageRoutes.nav=townNav;
villageNavKey=function(){return townKey(CVIL.id);};
function townStore(k){const scene=townScene();if(k==='grain'&&scene.byKey['dev:granary']?.built)return scene.byKey['dev:granary'];if(k==='horse')return scene.byKey.stable;if(k==='silver'||k==='gold')return scene.byKey.treasury.built?scene.byKey.treasury:scene.housing[0]||scene.byKey.treasury;return EQ.includes(k)?scene.byKey.armoury:scene.byKey[warehouseAssigned(scene.id,k)]||scene.stock[0];}
function townWarehousePoint(r,kind='input'){const offset=({input:[-38,32],output:[38,32],tool:[78,32],seat:[110,32],work:[64,32]})[kind]||[0,32];return {x:r.x+offset[0],y:r.y+offset[1]};}
logvSpot=function(k){const r=townStore(k);if(r.model==='store'||r.model==='granary')return townWarehousePoint(r);return songBuildingAllowed()&&songBuildingSpec(r)?.class==='W'?songBuildingPoint(r,'input'):{x:r.x,y:r.model==='store'?r.y-18:r.y+28};};
vcBin=function(k){const p=logvSpot(k);return {d:[p.x,p.y],via:[],port:[p.x,townScene().streets.lines[1].P[0][1]]};};
vcArm=function(){return vcBin('spear');};
function townGround(scene){if(scene.ground)return scene.ground;const c=mkCanvas(VWW,VWH),g=c.getContext('2d'),R=srand(scene.identity.seed),colors=scene.identity.colors;g.fillStyle=colors[0];g.fillRect(0,0,VWW,VWH);if(GROUNDS.grass){g.globalAlpha=.32;g.fillStyle=g.createPattern(GROUNDS.grass,'repeat');g.fillRect(0,0,VWW,VWH);g.globalAlpha=1;}const season=townWorkSeason();if(season===3||season===2){g.fillStyle=season===3?'#d5dfd088':'#c9a86633';g.fillRect(0,0,VWW,VWH);}for(let i=0;i<450;i++){g.fillStyle=i%2?'#b9b47b18':'#546f4c12';g.beginPath();g.ellipse(R()*VWW,R()*VWH,20+R()*70,7+R()*24,0,0,TAU);g.fill();}
 for(let layer=0;layer<3;layer++)for(const road of townStreets(scene,townNav()))townRoadPaint(g,road,layer,scene);
 g.fillStyle='#b9ae8a';for(const r of scene.housing){g.fillRect(r.x-11,r.y-4,22,32);g.strokeStyle='#8c856b55';g.lineWidth=1;for(let y=r.y+2;y<r.y+28;y+=8){g.beginPath();g.moveTo(r.x-11,y);g.lineTo(r.x+11,y);g.stroke();}}
 g.fillStyle='#d7c8a348';for(const r of scene.present)if(!r.house&&r.model!=='field'){g.beginPath();g.roundRect(r.x-r.w*.43-7,r.y-r.h*.28,r.w*.86+14,r.h*.28+20,8);g.fill();}
 if(scene.water){const w=scene.water;g.fillStyle='#789a95';g.fillRect(w.x,w.y,w.w,w.h);g.strokeStyle='#bbd0bb88';g.lineWidth=1.4;for(let i=0;i<70;i++){const y=w.y+R()*w.h,x=w.x+R()*w.w;g.beginPath();g.moveTo(x,y);g.lineTo(x+20,y-2);g.stroke();}}
 townSquareGround(g,scene);scene.ground=c;return c;
}
function townLabel(g,r,text){g.font='600 12px "Noto Serif SC",serif';const w=g.measureText(text).width+16;g.fillStyle='#e5d8b8eb';g.fillRect(r.x-w/2,r.y+38,w,19);g.fillStyle='#394536';g.textAlign='center';g.fillText(text,r.x,r.y+52);}
function townFoundation(g,r,t){g.save();g.translate(r.x,r.y);g.fillStyle='#a293704d';g.fillRect(-r.w/2,-85,r.w,100);g.strokeStyle='#8e7b58';g.lineWidth=2;g.strokeRect(-r.w/2,-85,r.w,100);for(const x of [-r.w/2,0,r.w/2]){g.strokeStyle='#785737';g.lineWidth=4;g.beginPath();g.moveTo(x,20);g.lineTo(x,-95);g.stroke();}g.lineWidth=2;g.beginPath();g.moveTo(-r.w/2,-75);g.lineTo(r.w/2,-75);g.moveTo(-r.w/2,-75);g.lineTo(0,10);g.moveTo(0,-75);g.lineTo(r.w/2,10);g.stroke();g.restore();townLabel(g,r,Tz('营建中','Under construction'));}
function townBuilding(add,g,r,s,t){if(!r.built&&!r.construction)return;if(r.construction&&!r.built){add(r.y,()=>townFoundation(g,r,t));return;}
 const name=r.biz?Tz(...DY_BUSINESSES[r.biz].name):r.dev?Tz(DEV[r.dev].zh,DEV[r.dev].en):{hall:Tz('官署','Governor’s hall'),memorial:Tz('英烈碑','Memorial'),treasury:Tz('大宋官库','Song treasury'),armoury:Tz('武库','Armoury'),yard:Tz('校场','Drill yard'),stable:Tz('马厩','Stables')}[r.k];
 const layered=songBuildingLayers(add,g,r,s,t);
 if(layered){if(r.k==='memorial')add(r.y+2,()=>townDrawMemorialNames(g,r));if(r.model==='treasury')add(r.y-r.h*.18,()=>songBuildingTreasury(g,r,s));}
 else if(r.model==='store'){add(r.y-80,()=>sprProp('store2',r.x,r.y,0,1.25));add(r.y+1,()=>sprProp('store2',r.x,r.y,1,1.25));}
 else if(r.model==='hospital')return;
 else if(r.model==='watchtower')add(r.y,()=>sprProp('tower',r.x,r.y,0,.9));
 else if(r.model==='field'){for(const f of townScene().fields){const key='field_'+['spring','summer','autumn','winter'][townWorkSeason()];add(f.y-45,()=>{if(typeof townPaintField==='function'&&townPaintField(g,f,townScene()))return;if(!songBuildingReady(key)||!songBuildingDraw(g,key,'base',f.x,f.y,160,106))sprProp('field',f.x,f.y,townWorkSeason(),.82);});}return;}
 else if(r.model==='armoury'){add(r.y-80,()=>sprProp('store2',r.x,r.y,0,1.15));add(r.y+1,()=>sprProp('store2',r.x,r.y,1,1.15));}
 else if(r.k==='yard'){add(r.y,()=>{g.fillStyle='#c1ac7a70';g.fillRect(r.x-150,r.y-160,300,185);songSprite(g,'barracks',r.x,r.y-120,130,90);});}
 else if(r.k==='stable'){add(r.y-120,()=>songSprite(g,'saddler',r.x,r.y-125,200,155));}
 else add(r.y,()=>{if(s.own==='xia'||s.own==='jin'){if(r.house)sprProp('yurt',r.x,r.y,0,1);else songSprite(g,r.model,r.x,r.y,r.w,r.h);}else if(!songSprite(g,r.model,r.x,r.y,r.w,r.h))sprProp('vhouse8',r.x,r.y,0,1);if(r.model==='treasury'){const src=SONG_ART.cells.get('treasury');if(src){const h=Math.min(r.h,r.w*src.height/src.width);songTreasuryPieces(g,s.st.gold||0,CVIL.id===HOME?CAMP.res.silver:s.stock?.silver||0,r.x,r.y-h,r.w,h);}}});
 if(name)add(r.y+42,()=>townLabel(g,r,name));
 CVIL.hot.push({r:r.k==='treasury'?VZ.treasury:[r.x-r.w/2,r.y-r.h,r.x+r.w/2,r.y+35],t:(name||Tz('民居','Home'))+(r.house?' · '+(r.inhabited?(scene=>scene.people.filter(p=>p.resident?.home===r.k).map(p=>Tz(...p.resident.name)).slice(0,3).join(' · '))(townScene()):Tz('空屋','Vacant')):'')+(r.k==='treasury'?' · '+Tz('屋顶剖视','roof cutaway')+'\n'+Tz('黄金 ','Gold ')+(s.st.gold||0)+'\n'+Tz('白银 ','Silver ')+(CVIL.id===HOME?CAMP.res.silver:s.stock?.silver||0):'')+(r.biz?' · Lv'+s.businesses[r.biz].level:r.dev?' · Lv'+s.bld[r.dev]:'')});
 if(r.construction)add(r.y+2,()=>townFoundation(g,{...r,w:95},t));
}
function townStocks(add,g,scene,s){for(const r of scene.stock){const goods=r.goods.filter(k=>s.st[k]>0);if(!goods.length)continue;add(r.y-8,()=>{const rows=Math.ceil(goods.length/6),dy=Math.min(22,65/Math.max(1,rows-1));goods.forEach((k,i)=>{const n=Math.min(3,Math.ceil(s.st[k]/100));for(let j=0;j<n;j++)songGoods(g,k,r.x-103+i%6*40+j%2*5,r.y-83+Math.floor(i/6)*dy-Math.floor(j/2)*5,.48);});});CVIL.hot.push({r:[r.x-130,r.y-120,r.x+130,r.y+25],t:goods.map(k=>vcName(k)+' '+Math.floor(s.st[k])).join('\n')});}
 const arm=scene.byKey.armoury,kit=EQ.filter(k=>s.eq[k]>0);if(kit.length)add(arm.y-8,()=>kit.slice(0,12).forEach((k,i)=>songGoods(g,k,arm.x-80+i%4*45,arm.y-72+Math.floor(i/4)*23,.5,true)));
}
function townGate(add,g,scene,s){const p=scene.gate,q=villageGateQuality(scene.id),key=['gate_hamlet','gate_village','gate_town'][q],w=285;add(p.y+8,()=>{if(songBuildingAllowed()&&songBuildingReady(key))songBuildingDraw(g,key,'base',p.x,p.y+10,w,210);else if(!songSprite(g,key,p.x,p.y+10,w,210))sprProp('vgate8',p.x,p.y,0,1);const meta=SONG_BUILDINGS.meta?.buildings[key],plaque=meta?.plaque_source_rect;if(songBuildingAllowed()&&songBuildingReady(key)&&plaque){const a=songBuildingSourcePoint(meta,(plaque[0]+plaque[2])/2,(plaque[1]+plaque[3])/2),left=songBuildingSourcePoint(meta,plaque[0],plaque[1]),right=songBuildingSourcePoint(meta,plaque[2],plaque[3]);g.font='600 11px "Noto Serif SC",SimSun,serif';g.textAlign='center';g.fillStyle='#46311e';g.fillText(CT[scene.id].zh,p.x+a.x,p.y+10+a.y+3.5,Math.max(24,right.x-left.x-5));}else{const src=SONG_ART.cells.get(key),h=src?Math.min(210,w*src.height/src.width):180,py=p.y+10-h*(q===2?.40:.50);g.fillStyle='#3b2b1f';g.fillRect(p.x-48,py-12,96,23);g.strokeStyle='#bd9e65';g.strokeRect(p.x-48,py-12,96,23);g.font='600 15px "Noto Serif SC",serif';g.textAlign='center';g.fillStyle='#ead5a3';g.fillText(CT[scene.id].zh,p.x,py+5,88);}});
 townWalls(add,g,scene,s);// v0.71 (t269): one gate only; the north wall is sealed
 CVIL.hot.push({r:[p.x-150,p.y-210,p.x+150,p.y+20],t:tName(scene.id)+' · '+Tz('村门','Village gate')});
}
function townStationedUnits(id){const banners=typeof villageStationedBanners==='function'?villageStationedBanners(id):(CG.armies||[]).filter(a=>companionArmyHere(a,id));return [...new Map([...unitsAt(id),...banners.flatMap(armyUnits)].filter(u=>u.men>0).map(u=>[u.id,u])).values()];}
function townGarrisonPlan(scene){
 const us=townStationedUnits(scene.id),queue=CG.T[scene.id].trn||[],key=us.map(u=>u.id+':'+u.men+':'+u.type).join('|')+';'+queue.map(q=>q.type).join('|');if(scene.garrison?.key===key)return scene.garrison;
 const total=us.reduce((n,u)=>n+u.men,0),n=Math.min(64,Math.ceil(total/25)),figures=[];let at=0,sum=us[0]?.men||0;
 for(let i=0;i<n;i++){const sample=(i+.5)*total/n;while(sample>=sum&&at<us.length-1)sum+=us[++at].men;figures.push({uid:us[at].id,type:us[at].type});}
 for(const q of queue.slice(0,4))figures.push({type:q.type,training:true});
 const nav=townNav(),B=scene.streets,yard=scene.byKey.yard,origin=yard?.built?{x:yard.x,y:yard.y+80}:{x:scene.gate.x,y:scene.gate.y-230},occupied=scene.records.filter(r=>r.built||r.construction),clear=(x,y)=>x>B.left+35&&x<B.right-35&&y>B.top+60&&y<B.bottom-150&&!(x>scene.square.rect[0]-20&&x<scene.square.rect[2]+20&&y>scene.square.rect[1]-20&&y<scene.square.rect[3]+20)&&[-10,0,10].every(dx=>[-16,0,5].every(dy=>villageFree(nav,x+dx,y+dy)))&&!scene.trees.some(tr=>Math.abs(x-tr.x)<45&&y>tr.y-110&&y<tr.y+35)&&!occupied.some(r=>x>r.rect[0]-12&&x<r.rect[2]+12&&y>r.rect[1]-10&&y<r.rect[3]+90);
 const candidates=[];for(let y=B.top+96;y<B.bottom-160;y+=32)for(let x=B.left+64;x<B.right-64;x+=32)candidates.push({x,y,d:(x-origin.x)**2+(y-origin.y)**2});candidates.sort((a,b)=>a.d-b.d);
 const slots=[],used=[];let rest=figures.length;
 while(rest>0){let fit=null,count=Math.min(rest,32);for(;count>0&&!fit;count=count>16?16:count>8?8:count>4?4:count-1){const cols=Math.min(8,count),rows=Math.ceil(count/cols);for(const c of candidates){const pts=Array.from({length:count},(_,i)=>({x:c.x+(i%cols-(cols-1)/2)*30,y:c.y+Math.floor(i/cols)*32}));if(pts.every(p=>clear(p.x,p.y)&&used.every(q=>Math.abs(p.x-q.x)>=26||Math.abs(p.y-q.y)>=28))){fit=pts;break;}}}
  if(!fit)break;slots.push(...fit);used.push(...fit);rest-=fit.length;
 }
 const plan={key,total,slots:slots.map((p,i)=>({...p,...figures[i]}))};scene.garrison=plan;return plan;
}
function townOfficerRoute(scene,sid){
 const cache=scene.officerRoutes||(scene.officerRoutes=new Map());if(cache.has(sid))return cache.get(sid);const B=scene.byKey,choose=keys=>keys.map(k=>B[k]).find(r=>r?.built),primary=choose(({medic:['hospital','yard','store:0'],eng:['dev:smithy','armoury','store:0'],lead:['yard','hall','store:0'],marks:['dev:tower','yard'],comms:['store:0','dev:market','yard']})[sid]),secondary=choose(({medic:['yard','store:0'],eng:['store:0','yard'],lead:['hall','store:0'],marks:['yard','store:0'],comms:['dev:market','yard']})[sid]);
 const nav=townNav(),near=r=>{const p=r?{x:r.door.x,y:r.door.y+36}:{x:scene.gate.x,y:scene.gate.y-100},cell=villageNearest(nav,p.x,p.y);return {x:(cell%nav.W+.5)*nav.C,y:(Math.floor(cell/nav.W)+.5)*nav.C};},A=near(primary),Z=near(secondary);let P=villageRoute(A,Z),valid=!!P?.length;
 if(valid)for(let i=1;i<P.length&&valid;i++){const a=P[i-1],b=P[i],steps=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/5);for(let j=0;j<=steps;j++){const x=a[0]+(b[0]-a[0])*j/Math.max(1,steps),y=a[1]+(b[1]-a[1])*j/Math.max(1,steps);if(!villageFree(nav,x,y)||!townInside([x,y],scene.streets.polygon)){valid=false;break;}}}
 if(!valid)P=[[A.x,A.y]];const L=P.slice(1).reduce((n,p,i)=>n+Math.hypot(p[0]-P[i][0],p[1]-P[i][1]),0),r={P,L,facility:primary?.k||'gate'};cache.set(sid,r);return r;
}
function townOfficerPoses(scene,t=CVIL.t){const out=[];for(const sd of SQUAD){if(!companionAt(scene.id,sd.id))continue;const r=townOfficerRoute(scene,sd.id),travel=r.L/38,cycle=32+travel*2,phase=(t+SQUAD.indexOf(sd)*7)%cycle;let distance=0,moving=false,back=false;if(phase>=20&&phase<20+travel){distance=(phase-20)*38;moving=true;}else if(phase>=20+travel&&phase<32+travel)distance=r.L;else if(phase>=32+travel){distance=r.L-(phase-32-travel)*38;moving=true;back=true;}const p=vwAlong(r.P,Math.max(0,distance));out.push({k:sd.id==='medic'?'su':'off:'+sd.id,sid:sd.id,name:Tz(sd.zh,sd.en),spr:sd.spr,x:p.x,y:p.y,f:moving?p.f+(back?Math.PI:0):Math.PI/2,fr:moving?Math.floor(t*7)%4:0,moving,facility:r.facility});}return out;}
function townTroops(add,g,scene,s,t){const plan=townGarrisonPlan(scene);for(const f of plan.slots){const sp=UNITS[UT[f.type]?.eng]?.spr||'song_militia';add(f.y,()=>sprUnit(sp,f.x,f.y,9,Math.PI/2,0));}if(plan.slots.length){const xs=plan.slots.map(p=>p.x),ys=plan.slots.map(p=>p.y);CVIL.hot.push({r:[Math.min(...xs)-16,Math.min(...ys)-34,Math.max(...xs)+16,Math.max(...ys)+10],t:Tz('驻军','Garrison')+' '+plan.total});}}
function townLife(add,g,scene,s,t,dt){const nav=townNav();CVIL.wp=nav.sites;for(const p of scene.people){if(p._herding)continue;if(typeof townResidentLife==='function'&&townResidentLife(add,g,scene,p,t,dt))continue;if(!villageFree(nav,p.x,p.y)){const at=villageNearest(nav,p.x,p.y);p.x=(at%nav.W+.5)*nav.C;p.y=(Math.floor(at/nav.W)+.5)*nav.C;p.tx=p.x;p.ty=p.y;}const move=walkTo8(p,p.spr==='vil_k'?34:25,dt);add(p.y,()=>sprUnit(p.spr,p.x,p.y,9,p.f,move?frontierWalkFrame(p.spr,p.ph):0));}
 for(const a of scene.animals){a.ph+=dt;const face=a.f+Math.sin(a.ph*.4)*.2;add(a.y,()=>songAnimal(g,'chicken',a.x,a.y,face,Math.floor(a.ph*2)%3,8));}
 townHorseLife(add,g,scene,s,t,dt);townRanchHerds(add,g,scene,t,dt);
 if(hospLv(scene.id)>0)vlDraw(add,s,t,dt);
}
function townFrame(dt){songBuildingsLoad();const scene=townScene(),s=CG.T[CVIL.id],g=ctx,aw=mobNarrow()?VW:VW-360;CVIL.t+=dt;CVIL._vdt=dt;CVIL.hot=[];CVIL.lay={v8:true,houses:scene.housing,trees:[],stalls:[],alleys:[]};CVIL.peo=scene.people;
 if(EDICT){CVIL.z=edictVillageZoom();CVIL.fx=scene.square.x;CVIL.fy=scene.square.y-35;}
 const sc=Math.min(aw/VWW,VH/VWH)*(CVIL.z||1);CVIL._sc=sc;if((CVIL.z||1)<=1.001){CVIL.fx=VWW/2;CVIL.fy=VWH/2;}if(!EDICT){CVIL.fx=clamp(CVIL.fx,Math.min(aw/2/sc,VWW/2),Math.max(VWW-aw/2/sc,VWW/2));CVIL.fy=clamp(CVIL.fy,Math.min(VH/2/sc,VWH/2),Math.max(VWH-VH/2/sc,VWH/2));}const ox=aw/2-CVIL.fx*sc,oy=VH/2-CVIL.fy*sc;CVIL._ox=ox;CVIL._oy=oy;SPR_DEV=sc*DPR;g.setTransform(DPR,0,0,DPR,0,0);g.fillStyle='#25362c';g.fillRect(0,0,VW,VH);g.save();g.beginPath();g.rect(0,0,aw,VH);g.clip();g.translate(ox,oy);g.scale(sc,sc);g.drawImage(townGround(scene),0,0);const z=[],add=(y,fn)=>z.push({y,fn});scene.storageDraws=new Map();
 for(const tr of scene.trees)add(tr.y,()=>sprProp('tree',tr.x,tr.y,townSeason()===3||townSeason()===2&&tr.v===0?2:[0,1,3,4][tr.v],1.25));for(const r of scene.records)townBuilding(add,g,r,s,CVIL.t);townStocks(add,g,scene,s);townSquareStage(add,g,scene,s,CVIL.t);townGate(add,g,scene,s);townTroops(add,g,scene,s,CVIL.t);townEconomy(add,g,scene,s,CVIL.t,dt);townLife(add,g,scene,s,CVIL.t,dt);if(LOGV[scene.id])logvDraw(add,g,CVIL.t,dt);edictDraw(add,g,CVIL.t,dt);z.sort((a,b)=>a.y-b.y);for(const item of z)item.fn();g.restore();SPR_DEV=0;
 g.fillStyle='#21362de8';g.fillRect(14,14,Math.min(410,aw-28),67);g.strokeStyle='#bba36d';g.strokeRect(14,14,Math.min(410,aw-28),67);txt(tName(scene.id),28,43,23,'#ecd8a4','left','bold ');txt((typeof townRankText==='function'?townRankText(scene.id):Tz(...scene.identity.name)+' · '+s.pop)+' · '+dateTxt(CG.turn),28,67,12,'#d3d8bd','left');cvilTip(g);edictOverlay(g,CVIL.t);
}
cvil8Frame=townFrame;
{const old=showCVil;showCVil=function(id){TOWN.scene=null;const r=old(id),scene=townScene(id),aw=mobNarrow()?VW:VW-360,scale=mobNarrow()?.70:.83;CVIL.lay=null;CVIL.vc=null;CVIL.z=scale/Math.min(aw/VWW,VH/VWH);CVIL.fx=scene.gate.x;CVIL.fy=scene.gate.y-VH*.30/scale;vuLoad();songPeopleLoad();songGoodsLoad();songAnimalsLoad();songLoad('gates');songLoad('workshops');songBuildingsLoad();return r;};}
{const old=cvilUI;cvilUI=function(){const r=old(...arguments);const p=campEl(),buttons=[...p.querySelectorAll('.btn')],whole=buttons.find(b=>/Whole|全景/.test(b.textContent.trim()));if(whole&&!p.querySelector('[data-town-gate]')){const b=btn('村门','Gate',()=>{const q=townScene().gate;CVIL.fx=q.x;CVIL.fy=q.y-VH*.30/1.1;CVIL.z=1.1/Math.min((mobNarrow()?VW:VW-360)/VWW,VH/VWH);});b.dataset.townGate='1';whole.before(b);}return r;};}
window.__townScene={scene:townScene,nav:townNav,frame:townFrame,records:()=>townScene().records};

vlPath=function(){const sc=townScene(),h=sc.byKey.hospital;return villageRoute({x:sc.gate.x,y:sc.gate.y+50},h.door)||[[sc.gate.x,sc.gate.y+50],[sc.gate.x,sc.gate.y+50]];};
{const old=vlStep;vlStep=function(s,dt){const v=old(...arguments),sc=townScene();for(const r of v.ready)if(r._townRoute!==sc.key){const start=r.P[0],h=sc.byKey.hospital,target=sc.byKey.yard,tail=villageRoute(h.door,{x:target.x,y:target.y+35});if(tail){r.P=[start,[h.x,start[1]],[h.door.x,h.door.y],...tail];r.d=0;r._townRoute=sc.key;}}return v;};}
