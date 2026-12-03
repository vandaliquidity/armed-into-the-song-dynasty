'use strict';
// v0.80 (t277) The storehouse becomes a plain pallet warehouse. The painted storehouse (forge, anvil, tool racks...) is
// gone: the store plot holds open Song timber halls with nothing but wooden pallets, one good per pallet. Goods are drawn
// as 2.5D unit blocks (sacks, log bundles, dressed stone, crates of ore/coal, tea bricks, bolts of cloth, hides...) that
// stack like bricks: 3x3 per layer, up to 4 layers (36 blocks a pallet); one block = 50 units (WH.UPB). A good that
// outgrows a pallet takes the next free one.
// The stacks follow the ledger: whenever a town's stock of a good drops (workshops, trade, building costs, carriages
// loading) a porter walks in, climbs to the pallet, lifts the top block off (top layer first, front row first) and carries
// it away; whenever it rises (carriage and spoils arrivals, harvests) a porter brings a block in and sets it on top with a
// small settle. The drawn count never lags the ledger by more than WH.LAG blocks per good (larger jumps snap the rest).
// Layout by storehouse level: 0 = a few pallets in an open yard; 1 = two halls side by side; 2 = a second floor on both;
// 3 = a third floor, the floors joined by stairs in the passage between the halls that porters climb.
const WH={V:'t281',UPB:50,BPP:36,L:4,C:9,H:7,DP:4,SK:0,PT:3,FH:54,HW:133,PAW:33,WALKD:2,LAG:4,MAXJ:6,SPD:68,
  towns:{},cache:new Map(),bcache:new Map(),lastT:null,stats:{dep:0,wd:0,snap:0}};
const WH_EXCL=new Set(['silver','gold','horse','sheep','cow']);
const WH_ORDER=(typeof TOWN_STORE_GROUPS!=='undefined'?TOWN_STORE_GROUPS.flat():[]);
// ------------------------------------------------------------------ block looks (Song palette)
const WH_K={grain:['sack','#c9a86a'],beans:['sack','#b39a64'],salt:['sack','#ebe6d8'],charcoal:['sack','#45403a'],nitre:['sack','#ddd8c6'],
  timber:['logs','#8a6038'],stone:['block','#9c988d'],clay:['brick','#b06a48'],ore:['crate','#6a5444'],coal:['crate','#2b2927'],sulphur:['crate','#d2bc3c'],
  copper:['ingot','#b8703a'],steel:['ingot','#8c949b'],gold:['ingot','#d6b040'],silver:['ingot','#d8d8d0'],tea:['tea','#5a3a22'],
  hide:['fold','#9a6a40'],leather:['fold','#704426'],hemp:['roll','#c8b88a'],cloth:['roll','#6f8098'],silk:['roll','#b8484a'],paper:['ream','#efe8d4'],
  blackpowder:['keg','#3a3430'],oil:['jar','#8a6a3a'],wine:['jar','#7a3a30'],herbs:['bundle','#6a8a4a'],ceramics:['crate','#dfe4e8'],cosmetics:['box','#a8343a'],
  fish:['basket','#a8b0b4'],vegetables:['basket','#6e9a48'],fruit:['basket','#d8843a'],gear:['crate','#8a8a8a']};
// ------------------------------------------------------------------ t281 rendered kit (Blender, village style: ortho 38 deg, vu_style sun)
// wh_kit.webp holds every block look, the pallet, the hall bays (ground/upper back + front columns/rail), roof, landing, stairs and the
// open-yard pad, rendered from one real 3D model (sw art/wh_art.py). [x,y,w,h,ax,ay,px per game px]; anchors = front-left floor corners.
const WH_KIT_V='0.84';
const WH_KIT={"stairR":[0,0,178,395,4.833,63.667,6],"stairL":[180,0,178,395,24.833,63.667,6],"back0":[360,0,828,384,2.5,58.0,6],"backU":[1190,0,828,377,2.5,58.0,6],"land":[0,397,192,377,4.0,58.0,6],"front0":[194,397,874,354,6.333,56.0,6],"frontU":[1070,397,850,345,4.333,56.0,6],"roof":[0,776,952,262,12.833,34.333,6],"pad":[954,776,826,161,2.333,23.5,6],"pallet":[1782,776,256,160,2.0,17.0,8],"blk_sack_grain":[0,1040,104,120,1.5,13.0,8],"blk_sack_beans":[106,1040,104,120,1.5,13.0,8],"blk_sack_charcoal":[212,1040,104,120,1.5,13.0,8],"blk_sack_nitre":[318,1040,104,120,1.5,13.0,8],"blk_logs_timber":[424,1040,104,120,1.5,13.0,8],"blk_block_stone":[530,1040,104,120,1.5,13.0,8],"blk_brick_clay":[636,1040,104,120,1.5,13.0,8],"blk_crate_ore":[742,1040,104,120,1.5,13.0,8],"blk_crate_coal":[848,1040,104,120,1.5,13.0,8],"blk_crate_sulphur":[954,1040,104,120,1.5,13.0,8],"blk_crate_ceramics":[1060,1040,104,120,1.5,13.0,8],"blk_crate_gear":[1166,1040,104,120,1.5,13.0,8],"blk_ingot_copper":[1272,1040,104,120,1.5,13.0,8],"blk_ingot_steel":[1378,1040,104,120,1.5,13.0,8],"blk_ingot_gold":[1484,1040,104,120,1.5,13.0,8],"blk_tea_tea":[1590,1040,104,120,1.5,13.0,8],"blk_fold_hide":[1696,1040,104,120,1.5,13.0,8],"blk_fold_leather":[1802,1040,104,120,1.5,13.0,8],"blk_roll_hemp":[1908,1040,104,120,1.5,13.0,8],"blk_roll_cloth":[0,1162,104,120,1.5,13.0,8],"blk_roll_silk":[106,1162,104,120,1.5,13.0,8],"blk_keg_blackpowder":[212,1162,104,120,1.5,13.0,8],"blk_jar_oil":[318,1162,104,120,1.5,13.0,8],"blk_jar_wine":[424,1162,104,120,1.5,13.0,8],"blk_bundle_herbs":[530,1162,104,120,1.5,13.0,8],"blk_box_cosmetics":[636,1162,104,120,1.5,13.0,8],"blk_basket_fish":[742,1162,104,120,1.5,13.0,8],"blk_basket_vegetables":[848,1162,104,120,1.5,13.0,8],"blk_basket_fruit":[954,1162,104,120,1.5,13.0,8],"blk_sack_salt":[1060,1162,104,113,1.5,13.0,8],"blk_ingot_silver":[1166,1162,104,108,1.5,13.0,8],"blk_ream_paper":[1272,1162,104,107,1.5,13.0,8]};
const WH_ART={img:null,ok:false,failed:false};
function whArtLoad(){if(WH_ART.img||WH_ART.failed||typeof Image==='undefined')return;const im=new Image();im.decoding='async';
  im.onload=()=>{WH_ART.ok=true;WH.cache.clear();WH.bcache.clear();if(typeof songInvalidate==='function')songInvalidate();};im.onerror=()=>{WH_ART.failed=true;};im.src='assets/hi/wh_kit.webp?v='+WH_KIT_V;WH_ART.img=im;}
function whArt(n){return WH_ART.ok?WH_KIT[n]||null:null;}
function whArtDraw(g,n,x,y){const m=whArt(n);if(!m)return false;g.drawImage(WH_ART.img,m[0],m[1],m[2],m[3],x-m[4],y-m[5],m[2]/m[6],m[3]/m[6]);return true;}
function whBlkKey(k){const st=(WH_K[k]||['crate'])[0];const n='blk_'+st+'_'+k;return WH_KIT[n]?n:'blk_crate_gear';}
function whShade(hex,f){const n=parseInt(hex.slice(1),16),r=n>>16,g=(n>>8)&255,b=n&255,c=v=>Math.max(0,Math.min(255,Math.round(f>1?v+(255-v)*(f-1):v*f)));return `rgb(${c(r)},${c(g)},${c(b)})`;}
// draws one block with its front-bottom-left corner at (0, H+DP) in block units
function whBlockPaint(x,k){const [st,col]=WH_K[k]||(typeof EQ!=='undefined'&&EQ.includes(k)?WH_K.gear:['crate','#8a7a5a']),C=WH.C-.6,H=WH.H-.4,D=WH.DP,S=WH.SK;
  const front=()=>{x.beginPath();x.rect(0,D,C,H);},top=()=>{x.beginPath();x.moveTo(0,D);x.lineTo(C,D);x.lineTo(C+S,0);x.lineTo(S,0);x.closePath();},side=()=>{x.beginPath();x.moveTo(C,D);x.lineTo(C+S,0);x.lineTo(C+S,H);x.lineTo(C,D+H);x.closePath();};
  const faces=(f,t,s)=>{x.fillStyle=f;front();x.fill();x.fillStyle=t;top();x.fill();x.fillStyle=s;side();x.fill();};const edge=()=>{x.strokeStyle='rgba(40,26,14,.55)';x.lineWidth=.22;front();x.stroke();top();x.stroke();side();x.stroke();};
  const wood='#a07a4c';
  if(st==='sack'){faces(whShade(col,1),whShade(col,1.12),whShade(col,.78));x.fillStyle=whShade(col,.86);x.beginPath();x.ellipse(C/2,D+H*.55,C*.42,H*.36,0,0,TAU);x.fill();x.fillStyle=whShade(col,1.08);x.beginPath();x.ellipse(C/2,D+H*.45,C*.34,H*.24,0,0,TAU);x.fill();
    x.strokeStyle=whShade(col,.6);x.lineWidth=.3;x.beginPath();x.moveTo(C*.5+S*.5,D*.5-.2);x.lineTo(C*.5+S*.5,D*.5+.6);x.stroke();x.fillStyle='#7a5a2a';x.fillRect(C*.5+S*.5-.5,D*.45,1,.5);edge();return;}
  if(st==='logs'){faces('#6e4a2a','#8a6038','#5a3c22');x.strokeStyle='rgba(50,30,14,.6)';x.lineWidth=.2;for(let i=1;i<3;i++){x.beginPath();x.moveTo(S*i/3,D*(1-i/3));x.lineTo(C+S*i/3,D*(1-i/3));x.stroke();}
    for(let r=0;r<2;r++)for(let c=0;c<3;c++){const cx=C*(c+.5)/3,cy=D+H*(r+.5)/2,rr=Math.min(C/6,H/4)*.92;x.fillStyle='#d9b27a';x.beginPath();x.arc(cx,cy,rr,0,TAU);x.fill();x.strokeStyle='#9a6e3e';x.lineWidth=.18;x.beginPath();x.arc(cx,cy,rr*.55,0,TAU);x.stroke();x.beginPath();x.arc(cx,cy,rr,0,TAU);x.stroke();}
    x.fillStyle='#4a3018';x.fillRect(C*.48,D,.5,H);edge();return;}
  if(st==='block'||st==='brick'){faces(whShade(col,1),whShade(col,1.15),whShade(col,.75));x.strokeStyle=whShade(col,.62);x.lineWidth=.2;
    if(st==='brick'){for(let r=1;r<3;r++){x.beginPath();x.moveTo(0,D+H*r/3);x.lineTo(C,D+H*r/3);x.stroke();}for(let r=0;r<3;r++){const o=r%2?C/4:C/2;x.beginPath();x.moveTo(o,D+H*r/3);x.lineTo(o,D+H*(r+1)/3);x.stroke();}}
    else{for(let i=0;i<5;i++){x.fillStyle='rgba(60,56,50,.25)';x.fillRect(siH('whs',k,i)*C*.9,D+siH('whs2',k,i)*H*.9,.5,.3);}}edge();return;}
  if(st==='crate'||st==='keg'||st==='jar'||st==='box'){const w=st==='box'?col:wood;faces(whShade(w,1),whShade(w,1.1),whShade(w,.74));x.strokeStyle='rgba(60,38,18,.7)';x.lineWidth=.25;for(let i=1;i<3;i++){x.beginPath();x.moveTo(0,D+H*i/3);x.lineTo(C,D+H*i/3);x.stroke();}
    x.fillStyle=whShade(w,.7);x.fillRect(0,D,.7,H);x.fillRect(C-.7,D,.7,H);
    if(st==='crate'){for(let i=0;i<7;i++){const u=siH('whc',k,i),v=siH('whv',k,i);x.fillStyle=whShade(col,.8+.4*siH('whw',k,i));x.beginPath();x.arc(S*v+C*(.15+.7*u),D*(1-v)+.3,.8,0,TAU);x.fill();}}
    if(st==='jar'){for(let i=0;i<3;i++){x.fillStyle=whShade(col,1);x.beginPath();x.ellipse(C*(i+.5)/3+S*.5,D*.5,1.1,.7,0,0,TAU);x.fill();x.fillStyle='#e8dcc0';x.fillRect(C*(i+.5)/3+S*.5-.4,D*.5-.9,.8,.5);}}
    if(st==='keg'){x.fillStyle='#a8302a';x.fillRect(C*.35,D+H*.35,C*.3,H*.3);}
    if(st==='box'){x.fillStyle='#d8b050';x.fillRect(C*.42,D,.6,H);}edge();return;}
  if(st==='tea'){faces(whShade(col,1),whShade(col,1.15),whShade(col,.75));x.fillStyle='#e6d9bc';x.fillRect(0,D+H*.3,C,H*.4);x.beginPath();x.moveTo(S*.5,D*.5-.3);x.lineTo(C+S*.5,D*.5-.3);x.lineTo(C+S*.5,D*.5+.5);x.lineTo(S*.5,D*.5+.5);x.fill();
    x.fillStyle='#b0302a';x.fillRect(C*.4,D+H*.36,C*.2,H*.28);edge();return;}
  if(st==='fold'||st==='ream'){faces(whShade(col,1),whShade(col,1.12),whShade(col,.78));x.strokeStyle=whShade(col,st==='ream'?.8:.6);x.lineWidth=.22;for(let i=1;i<6;i++){x.beginPath();x.moveTo(0,D+H*i/6);x.quadraticCurveTo(C*.5,D+H*i/6+(st==='fold'?.4:0),C,D+H*i/6);x.stroke();}
    if(st==='ream'){x.fillStyle='#8a3028';x.fillRect(C*.46,D,.6,H);}edge();return;}
  if(st==='roll'){faces(whShade(col,.9),whShade(col,1.1),whShade(col,.72));for(let r=0;r<2;r++)for(let c=0;c<3;c++){const cx=C*(c+.5)/3,cy=D+H*(r+.5)/2,rr=Math.min(C/6,H/4)*.92;x.fillStyle=whShade(col,1.2);x.beginPath();x.arc(cx,cy,rr,0,TAU);x.fill();x.fillStyle=whShade(col,.55);x.beginPath();x.arc(cx,cy,rr*.3,0,TAU);x.fill();}edge();return;}
  if(st==='ingot'){faces(whShade(col,.85),whShade(col,1.15),whShade(col,.7));x.strokeStyle=whShade(col,.55);x.lineWidth=.22;for(let r=1;r<3;r++){x.beginPath();x.moveTo(0,D+H*r/3);x.lineTo(C,D+H*r/3);x.stroke();}for(let c=1;c<3;c++){x.beginPath();x.moveTo(C*c/3,D);x.lineTo(C*c/3,D+H);x.stroke();}
    x.fillStyle='rgba(255,255,255,.35)';x.fillRect(S*.4,D*.4,C*.6,.4);edge();return;}
  if(st==='basket'){faces('#b08a50','#c09a5c','#8a6a3a');x.strokeStyle='rgba(90,60,26,.7)';x.lineWidth=.18;for(let i=1;i<4;i++){x.beginPath();x.moveTo(0,D+H*i/4);x.lineTo(C,D+H*i/4);x.stroke();}
    for(let i=0;i<6;i++){x.fillStyle=whShade(col,.85+.3*siH('whb',k,i));x.beginPath();x.arc(S*.5+C*(.18+.64*siH('whbx',k,i)),D*.5+(siH('whby',k,i)-.5)*D*.6,.9,0,TAU);x.fill();}edge();return;}
  if(st==='bundle'){faces(whShade(col,.95),whShade(col,1.15),whShade(col,.72));x.strokeStyle=whShade(col,.6);x.lineWidth=.2;for(let i=1;i<6;i++){x.beginPath();x.moveTo(C*i/6,D);x.lineTo(C*i/6,D+H);x.stroke();}x.fillStyle='#c8a860';x.fillRect(0,D+H*.42,C,H*.16);edge();return;}
  faces(whShade(col,1),whShade(col,1.12),whShade(col,.76));edge();}
function whDev(g){const T=g.getTransform();return Math.max(.5,Math.min(8,Math.round(Math.hypot(T.a,T.b)*2)/2));}
function whBlockSprite(k,S){const key=k+'|'+S;let c=WH.bcache.get(key);if(c)return c;const m=whArt(whBlkKey(k));
  if(m){c=mkCanvas(Math.ceil(m[2]/m[6]*S),Math.ceil(m[3]/m[6]*S));const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(WH_ART.img,m[0],m[1],m[2],m[3],0,0,c.width,c.height);c._ax=m[4];c._ay=m[5];WH.bcache.set(key,c);return c;}
  const W=WH.C+WH.SK+1,Hh=WH.H+WH.DP+1;c=mkCanvas(Math.ceil(W*S),Math.ceil(Hh*S));const x=c.getContext('2d');x.scale(S,S);x.translate(.5,.5);whBlockPaint(x,k);WH.bcache.set(key,c);return c;}
function whDrawBlock(g,k,X,Y,S){const c=whBlockSprite(k,S);if(c._ax!=null){g.drawImage(c,X-c._ax,Y-c._ay,c.width/S,c.height/S);return;}g.drawImage(c,X-.5,Y-WH.H-WH.DP-.5,c.width/S,c.height/S);}
// block slot i on a pallet: back row first, then front, layer by layer
function whSlot(i){const L=Math.floor(i/9),j=i%9;return {L,r:2-Math.floor(j/3),c:j%3};}
function whSlotXY(px,py,i){const s=whSlot(i);return {x:px+s.c*WH.C+s.r*WH.SK,y:py-s.r*WH.DP-WH.PT-s.L*WH.H};}
// one pallet with n blocks, cached as a single image per (good, count, zoom)
function whPalletPaint(x,k,n){if(whArt('pallet')){whArtDraw(x,'pallet',0,0);const order=[];for(let i=0;i<n;i++)order.push(i);order.sort((a,b)=>{const A=whSlot(a),B=whSlot(b);return B.r-A.r||A.L-B.L||A.c-B.c;});
    const m=whArt(whBlkKey(k));for(const i of order){const p=whSlotXY(0,0,i);x.drawImage(WH_ART.img,m[0],m[1],m[2],m[3],p.x-m[4],p.y-m[5],m[2]/m[6],m[3]/m[6]);}return;}
  const C=WH.C,D=WH.DP,S=WH.SK,W=3*C,PT=WH.PT;
  // pallet: slatted deck with three runners
  x.fillStyle='#7a5a34';x.fillRect(0,-PT,W,PT);x.fillStyle='#5a4024';for(const u of [0,.45,.92])x.fillRect(W*u-(u>.9?1.5:0),-PT,1.6,PT);
  x.fillStyle='#b08a58';x.beginPath();x.moveTo(0,-PT);x.lineTo(W,-PT);x.lineTo(W+3*S,-PT-3*D);x.lineTo(3*S,-PT-3*D);x.closePath();x.fill();
  x.strokeStyle='rgba(80,56,28,.6)';x.lineWidth=.25;for(let i=1;i<6;i++){x.beginPath();x.moveTo(S*3*i/6,-PT-3*D*i/6);x.lineTo(W+S*3*i/6,-PT-3*D*i/6);x.stroke();}
  x.fillStyle='#8a6a40';x.beginPath();x.moveTo(W,-PT);x.lineTo(W+3*S,-PT-3*D);x.lineTo(W+3*S,-3*D);x.lineTo(W,0);x.closePath();x.fill();
  const order=[];for(let i=0;i<n;i++)order.push(i);order.sort((a,b)=>{const A=whSlot(a),B=whSlot(b);return B.r-A.r||A.L-B.L||A.c-B.c;});
  for(const i of order){const p=whSlotXY(0,0,i);x.save();x.translate(p.x,p.y-WH.H-WH.DP);whBlockPaint(x,k);x.restore();}}
function whPallet(k,n,S){const key=k+'|'+n+'|'+S;let c=WH.cache.get(key);if(c)return c;if(WH.cache.size>260)WH.cache.clear();const W=3*WH.C+3*WH.SK+6,Hh=WH.PT+WH.L*WH.H+3*WH.DP+WH.DP+6;
  c=mkCanvas(Math.ceil(W*S),Math.ceil(Hh*S));const x=c.getContext('2d');x.imageSmoothingQuality='high';x.scale(S,S);x.translate(2,Hh-3);whPalletPaint(x,k,n);c._oy=Hh-3;c._ox=2;WH.cache.set(key,c);return c;}
// ------------------------------------------------------------------ layout
function whLevel(s){return Math.max(0,Math.min(3,s.bld.store||0));}
function whGeom(R,lv){const halls=R.model==='granary'?[R.x-200,R.x-66,R.x+68]:lv===0?[R.x-WH.HW/2]:[R.x-145,R.x+12],floors=Math.max(1,lv-0)-(lv>=1?0:0),F=R.model==='granary'?1:lv<=1?1:lv;const pal=[];
  for(let f=0;f<F;f++)for(let h=0;h<halls.length;h++)for(let c=0;c<4;c++){const px=halls[h]+2+c*WH.PAW,yf=R.y-f*WH.FH;pal.push({i:pal.length,f,h,c,px:px+WH.WALKD*WH.SK,py:yf-WH.WALKD*WH.DP,sx:px+1.5*WH.C+WH.SK,sy:yf-3});}
  return {R,lv,halls,F,pal,E:{x:R.x,y:R.y+24},stairX:[R.x-10,R.x+10]};}
function whFloorY(G,f){return G.R.y-f*WH.FH;}
function whPath(G,p,from){let P=[{x:from.x,y:from.y,f:-1}];if(Math.hypot(from.x-G.E.x,from.y-G.E.y)>90){const route=villageRoute(from,G.E);if(!route)return null;P=route.map(p=>({x:p[0],y:p[1],f:-1}));}const yb=G.R.y;
  if(p.f===0){P.push({x:p.sx,y:yb+6,f:-1},{x:p.sx,y:p.sy,f:0});return P;}
  P.push({x:G.stairX[0],y:yb+6,f:-1},{x:G.stairX[0],y:yb-3,f:0});let side=0;
  for(let f=0;f<p.f;f++){side=1-side;P.push({x:G.stairX[side],y:whFloorY(G,f+1)-3,f:f+1});}
  P.push({x:p.sx,y:p.sy,f:p.f});return P;}
function whPathLen(P){let L=0;for(let i=1;i<P.length;i++)L+=Math.hypot(P[i].x-P[i-1].x,P[i].y-P[i-1].y);return L;}
function whAt(P,d){let acc=0;for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],l=Math.hypot(b.x-a.x,b.y-a.y);if(acc+l>=d||i===P.length-1){const u=l?Math.min(1,Math.max(0,(d-acc)/l)):1;
  const f=a.f===b.f?a.f:(a.f<0||b.f<0)?(a.y+(b.y-a.y)*u>G_WHY?-1:0):Math.min(a.f,b.f)+.5;return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,f,ang:Math.atan2(b.y-a.y,b.x-a.x),end:d>=acc+l&&i===P.length-1};}acc+=l;}const z=P[P.length-1];return {x:z.x,y:z.y,f:z.f,ang:-Math.PI/2,end:true};}
let G_WHY=0;
// ------------------------------------------------------------------ state per town and the ledger sync
function whGoods(s){const out=[];for(const k in s.st){if(!(s.st[k]>0)||WH_EXCL.has(k)||(typeof EQ!=='undefined'&&EQ.includes(k)))continue;out.push(k);}const o=k=>{const i=WH_ORDER.indexOf(k);return i<0?999:i;};return out.sort((a,b)=>o(a)-o(b)||a.localeCompare(b));}
function whPendingSpx(id){const X=typeof SPX!=='undefined'?SPX.cur:null;const o={};if(!X||X.id!==id||X.out||!X.target)return o;for(const k in X.target)o[k]=Math.max(0,(X.target[k]||0)-(X.tally[k]||0));return o;}
function whTarget(s,id,k){const pend=whPendingSpx(id)[k]||0;const v=Math.max(0,(s.st[k]||0)-pend);return v>0?Math.ceil(v/WH.UPB-1e-9):0;}
function whTownKey(id,key='store:0'){return key==='store:0'?id:id+'|'+key;}
function whTown(id,key='store:0'){return WH.towns[whTownKey(id,key)]||null;}
function whSignature(id){const s=CG.T[id];return STORE_KEYS.map(k=>s.bld[k]||0).join(',')+':'+(s.bld.granary||0);}
function whStorageTarget(T,s,k){return warehouseAssigned(T.id,k)===T.recordKey?whTarget(s,T.id,k):0;}
function whBuild(id,s,G){const recordKey=G.R.k||'store:0',T={id,recordKey,sig:whSignature(id),lv:G.lv,G,P:G.pal.map(()=>null),jobs:[],over:{},nid:1,lastT:null};for(const k of whGoods(s))if(warehouseAssigned(id,k)===recordKey)whFill(T,k,whTarget(s,id,k));WH.towns[whTownKey(id,recordKey)]=T;return T;}
function whOf(T,k){return T.P.map((p,i)=>p&&p.k===k?i:-1).filter(i=>i>=0);}
function whShown(T,k){let n=0;for(const p of T.P)if(p&&p.k===k)n+=p.n;return n;}
// t281: free pallets are taken column by column across halls and floors, so upper floors fill as evenly as the ground floor
function whOrder(G){if(!G.order)G.order=G.pal.map(p=>p.i).sort((a,b)=>{const A=G.pal[a],B=G.pal[b];return A.c-B.c||A.h-B.h||A.f-B.f;});return G.order;}
function whFree(T){for(const i of whOrder(T.G))if(!T.P[i])return i;return -1;}
// add n blocks of k straight onto pallets (filling the last pallet of k, then fresh ones); returns what did not fit
function whFill(T,k,n){while(n>0){let i=whOf(T,k).find(i=>T.P[i].n<WH.BPP);if(i==null){i=whFree(T);if(i<0)break;T.P[i]={k,n:0};}const a=Math.min(n,WH.BPP-T.P[i].n);T.P[i].n+=a;n-=a;}T.over[k]=(T.over[k]||0)+n;return n;}
function whTake(T,k,n){const L=whOf(T,k).reverse();for(const i of L){if(n<=0)break;const busy=T.jobs.some(j=>j.pi===i);const a=Math.min(n,T.P[i].n);T.P[i].n-=a;n-=a;if(!T.P[i].n&&!busy)T.P[i]=null;}return n;}
function whCommitted(T,k){let n=whShown(T,k);for(const j of T.jobs){if(j.k!==k)continue;if(j.type==='in'&&!j.done)n++;if(j.type==='out'&&!j.picked)n--;}return n;}
function whSync(T,s){const id=T.id,ks=new Set([...whGoods(s),...T.P.filter(Boolean).map(p=>p.k),...T.jobs.map(j=>j.k)]);
  for(const k of ks){T.over[k]=0;let tgt=whStorageTarget(T,s,k);const cap=(whOf(T,k).length+T.P.filter(p=>!p).length)*WH.BPP;if(tgt>cap){T.over[k]=tgt-cap;tgt=cap;}
    let diff=tgt-whCommitted(T,k);
    if(Math.abs(diff)>WH.LAG){const sn=diff-Math.sign(diff)*WH.LAG;if(sn>0)whFill(T,k,sn);else whTake(T,k,-sn);WH.stats.snap+=Math.abs(sn);diff-=sn;}
    while(diff!==0&&T.jobs.length<WH.MAXJ){const j=diff>0?whSpawnIn(T,k):whSpawnOut(T,k);if(!j)break;diff+=diff>0?-1:1;}}
  for(let i=0;i<T.P.length;i++){const p=T.P[i];if(p&&!p.n&&!T.jobs.some(j=>j.pi===i))T.P[i]=null;}}
function whEntry(T){const X=typeof SPX!=='undefined'?SPX.cur:null;if(X&&X.id===T.id&&!X.out&&X.pile)return {x:X.pile.x,y:X.pile.y+20};return T.G.E;}
function whSpawnIn(T,k){let i=whOf(T,k).find(i=>T.P[i].n+T.jobs.filter(j=>j.pi===i&&j.type==='in').length<WH.BPP);if(i==null){i=whFree(T);if(i<0)return null;T.P[i]={k,n:0};}
  if(T.jobs.filter(j=>j.pi===i).length>=2)return null;const p=T.G.pal[i],e=whEntry(T),off=(T.nid%3-1)*6;const P=whPath(T.G,{...p,sx:p.sx+off},{x:e.x+off,y:e.y});
  if(!P)return null;const j={id:T.nid++,type:'in',k,pi:i,P,L:whPathLen(P),d:0,st:'walk',hold:true,ph:0,sp:T.nid%2?'porter':'vil_b',x:e.x,y:e.y,f:-1,ang:-Math.PI/2,t:0};T.jobs.push(j);return j;}
function whSpawnOut(T,k){const L=whOf(T,k).filter(i=>T.P[i].n-T.jobs.filter(j=>j.pi===i&&j.type==='out'&&!j.picked).length>0);if(!L.length)return null;const i=L[L.length-1];
  if(T.jobs.filter(j=>j.pi===i).length>=2)return null;const p=T.G.pal[i],e=T.G.E,off=(T.nid%3-1)*6;const P=whPath(T.G,{...p,sx:p.sx+off},{x:e.x+off,y:e.y});
  if(!P)return null;const j={id:T.nid++,type:'out',k,pi:i,P,L:whPathLen(P),d:0,st:'walk',hold:false,ph:0,sp:T.nid%2?'porter':'vil_b',x:e.x,y:e.y,f:-1,ang:-Math.PI/2,t:0};T.jobs.push(j);return j;}
function whStep(T,dt){G_WHY=T.G.R.y+4;for(const j of T.jobs){
    if(j.st==='walk'||j.st==='back'){const dir=j.st==='walk'?1:-1;const step=WH.SPD*dt;j.d=Math.max(0,Math.min(j.L,j.d+step*dir));const q=whAt(j.P,j.d);j.x=q.x;j.y=q.y;j.f=q.f;j.ang=dir>0?q.ang:q.ang+Math.PI;j.ph+=step/18;j.mv=true;
      if(dir>0&&j.d>=j.L&&T.jobs.some(o=>o!==j&&o.pi===j.pi&&o.st==='act')){j.st='wait';j.mv=false;j.ang=-Math.PI/2;}
      else if(dir>0&&j.d>=j.L){j.st='act';j.t=0;j.mv=false;j.ang=-Math.PI/2;
        if(j.type==='out'){const pl=T.P[j.pi];if(pl&&pl.n>0&&pl.k===j.k){j.from=whSlotXY(T.G.pal[j.pi].px,T.G.pal[j.pi].py,pl.n-1);pl.n--;j.picked=true;j.hold=true;WH.stats.wd++;}else{j.picked=true;j.empty=true;j.st='back';}}
        else{const pl=T.P[j.pi]||(T.P[j.pi]={k:j.k,n:0});j.to=whSlotXY(T.G.pal[j.pi].px,T.G.pal[j.pi].py,Math.min(WH.BPP-1,pl.n));}}
      if(dir<0&&j.d<=0)j.gone=true;}
    else if(j.st==='wait'){if(!T.jobs.some(o=>o!==j&&o.pi===j.pi&&o.st==='act')){j.st='walk';}}// t281: one porter at a pallet at a time (no double lift)
    else if(j.st==='act'){j.t+=dt;const dur=.9;if(j.t>=dur){if(j.type==='in'){const pl=T.P[j.pi]||(T.P[j.pi]={k:j.k,n:0});if(pl.n<WH.BPP)pl.n++;else whFill(T,j.k,1);j.done=true;j.hold=false;WH.stats.dep++;}j.st='back';}}}
  T.jobs=T.jobs.filter(j=>!j.gone);}
// ------------------------------------------------------------------ drawing
function whCarryXY(j){const h=typeof songCarryAnchor==='function'?songCarryAnchor(j.sp,j.x,j.y,j.ang):null;const bob=j.mv?Math.sin(j.ph*Math.PI)*1.2:0;return {x:(h?h.x:j.x)-WH.C/2,y:(h?h.y:j.y-20)+bob+2};}
function whHandlingPose(j){const hand=whCarryXY(j);let block=j.hold?hand:null,u=0;
 if(j.st==='act'){u=clamp(j.t/.9,0,1);const v=clamp((u-.12)/.76,0,1),e=v*v*(3-2*v),from=j.type==='out'?j.from:hand,to=j.type==='out'?hand:j.to;
  if(from&&to)block={x:lerp(from.x,to.x,e),y:lerp(from.y,to.y,e)};
 }
 return {block,u,lean:block?clamp((block.x+WH.C/2-j.x)*.38,-10,10):0};
}
function whDrawWorker(g,j,S){const fr=j.mv?frontierWalkFrame(j.sp,j.ph):0,{block,u,lean}=whHandlingPose(j);
 if(j.st==='act'){g.save();g.translate(j.x,j.y);g.transform(1,0,-lean/28,1,0,0);vpWorker(g,0,0,'lift',3,Math.min(5,Math.floor(u*6)));g.restore();}
 else sprUnit(j.sp,j.x,j.y,9,j.ang,fr,{civilianCarrier:true});
 if(block){const hands=[{x:block.x+1,y:block.y-3},{x:block.x+WH.C-1,y:block.y-3}];
  if(j.st==='act')for(const [i,h]of hands.entries()){const sx=j.x+(i?4:-4)+lean,sy=j.y-18;g.strokeStyle='#88704d';g.lineWidth=3.2;g.lineCap='round';g.beginPath();g.moveTo(sx,sy);g.lineTo((sx+h.x)/2,Math.max(sy,h.y)+3);g.lineTo(h.x,h.y);g.stroke();}
  whDrawBlock(g,j.k,block.x,block.y,S);
  if(j.st==='act')for(const h of hands){g.fillStyle='#c6a47c';g.beginPath();g.ellipse(h.x,h.y,1.7,1.3,0,0,TAU);g.fill();}
 }
}
function whPoly(g,pts,fill){g.beginPath();g.moveTo(pts[0][0],pts[0][1]);for(const p of pts.slice(1))g.lineTo(p[0],p[1]);g.closePath();g.fillStyle=fill;g.fill();}
function whDrawFloor(g,G,f,x0,x1,open){const y=whFloorY(G,f),D=5.5*WH.DP,S=5.5*WH.SK;
  if(f===0){whPoly(g,[[x0-2,y+5],[x1+2,y+5],[x1+2,y],[x0-2,y]],open?'rgba(120,100,70,.25)':'#8f8a7c');whPoly(g,[[x0-2,y],[x1+2,y],[x1+2+S,y-D],[x0-2+S,y-D]],open?'rgba(150,126,86,.35)':'#b9a47c');
    if(!open){g.strokeStyle='rgba(90,70,40,.35)';g.lineWidth=.4;for(let i=1;i<5;i++){g.beginPath();g.moveTo(x0+S*i/5,y-D*i/5);g.lineTo(x1+S*i/5,y-D*i/5);g.stroke();}}return;}
  whPoly(g,[[x0-2,y+4],[x1+2,y+4],[x1+2,y],[x0-2,y]],'#5e4026');whPoly(g,[[x0-2,y],[x1+2,y],[x1+2+S,y-D],[x0-2+S,y-D]],'#a8875a');
  g.strokeStyle='rgba(80,56,30,.45)';g.lineWidth=.4;for(let i=1;i<5;i++){g.beginPath();g.moveTo(x0+S*i/5,y-D*i/5);g.lineTo(x1+S*i/5,y-D*i/5);g.stroke();}}
function whDrawWall(g,G,f,x0,x1){const y=whFloorY(G,f),D=5.5*WH.DP,S=5.5*WH.SK,top=y-WH.FH+4;g.fillStyle='#c9b48a';g.fillRect(x0+S,top,x1-x0,y-D-top);g.strokeStyle='rgba(110,80,44,.35)';g.lineWidth=.5;
  for(let x=x0+S+7;x<x1+S;x+=7){g.beginPath();g.moveTo(x,top);g.lineTo(x,y-D);g.stroke();}g.fillStyle='#6a4a2a';g.fillRect(x0+S,top,x1-x0,2.2);g.fillRect(x0+S,y-D-1.5,x1-x0,1.5);}
function whDrawStairs(g,G,f){const a=f%2===0?0:1,x0=G.stairX[a],x1=G.stairX[1-a],y0=whFloorY(G,f)-3,y1=whFloorY(G,f+1)-3,n=9;
  g.strokeStyle='#4e3420';g.lineWidth=1.6;g.beginPath();g.moveTo(x0-4,y0+2);g.lineTo(x1-4,y1+2);g.moveTo(x0+4,y0+2);g.lineTo(x1+4,y1+2);g.stroke();
  for(let i=0;i<=n;i++){const u=i/n,x=x0+(x1-x0)*u,y=y0+(y1-y0)*u;g.fillStyle=i%2?'#a8875a':'#9a7a4e';g.fillRect(x-4.5,y-1,9,2);}
  g.strokeStyle='#5e4026';g.lineWidth=.8;g.beginPath();g.moveTo(x0-4,y0-8);g.lineTo(x1-4,y1-8);g.stroke();}
function whDrawRoof(g,G,x0,x1){const y=whFloorY(G,G.F)+2,D=5.5*WH.DP,S=5.5*WH.SK;whPoly(g,[[x0-7,y+3],[x1+7,y+3],[x1+9,y-2],[x0-9,y-2]],'#4c4a46');
  whPoly(g,[[x0-9,y-2],[x1+9,y-2],[x1+9+S,y-2-D],[x0-9+S,y-2-D]],'#6c6a64');g.strokeStyle='rgba(30,30,28,.5)';g.lineWidth=.5;for(let x=x0-6;x<x1+8;x+=4){g.beginPath();g.moveTo(x,y-2);g.lineTo(x+S,y-2-D);g.stroke();}
  g.strokeStyle='#3a3834';g.lineWidth=1.4;g.beginPath();g.moveTo(x0-9+S,y-2-D);g.lineTo(x1+9+S,y-2-D);g.stroke();
  g.fillStyle='#3a3834';for(const xe of [x0-10,x1+10]){g.beginPath();g.moveTo(xe,y+3);g.quadraticCurveTo(xe+(xe<x0?-3:3),y-1,xe+(xe<x0?-4:4),y-5);g.lineTo(xe+(xe<x0?1:-1),y-1);g.fill();}}
function whDrawPosts(g,G,x0,x1){const yt=whFloorY(G,G.F)+2,yb=G.R.y+4;g.fillStyle='#5a3a22';for(const x of [x0-2,x1-1])g.fillRect(x,yt,3,yb-yt);g.fillStyle='rgba(255,230,180,.18)';for(const x of [x0-2,x1-1])g.fillRect(x,yt,1,yb-yt);}
function whDrawRail(g,G,f,x0,x1){if(f===0)return;const y=whFloorY(G,f);g.strokeStyle='#5e4026';g.lineWidth=.6;g.beginPath();g.moveTo(x0,y-4.5);g.lineTo(x1,y-4.5);g.stroke();for(let x=x0;x<=x1;x+=WH.PAW){g.fillStyle='#5e4026';g.fillRect(x-.4,y-4.5,.8,4.5);}}
// Keep the hall structure, but expose the loading bays and their occupants.
function whFront(g,G,f,x0,x1,art,open){if(open)return;
 if(art){g.save();g.globalAlpha*=.12;whArtDraw(g,f?'frontU':'front0',x0,whFloorY(G,f));g.restore();}
 whDrawRail(g,G,f,x0,x1);
 const y=whFloorY(G,f),top=y-WH.FH+4;g.fillStyle='#65472e';for(const x of [x0-2,x1-1])g.fillRect(x,top,2.5,y-top+3);g.fillStyle='#b09364';g.fillRect(x0,top,x1-x0,1.5);
}
function whDraw(add,g,scene,s,key='store:0'){const R=scene.byKey[key];if(!R)return;if(key!=='store:0'&&!R.built)return;if(key==='store:0'&&!R.built&&warehouseRecords(scene.id).some(r=>r.level))return;const id=scene.id,lv=s.bld[warehouseBldKey(key)]||0,G=whGeom(R,lv);let T=whTown(id,key);
  if(!T||T.sig!==whSignature(id)||T.lv!==lv||T.G.R.x!==R.x||T.G.R.y!==R.y)T=whBuild(id,s,G);
  const t=CVIL.t||0,prior=key==='store:0'?WH.lastT:T.lastT,dt=prior==null?0:Math.max(0,Math.min(.1,t-prior));if(key==='store:0')WH.lastT=t;else T.lastT=t;
  const X=typeof SPX!=='undefined'?SPX.cur:null;if(X&&X.id===id&&!X.out&&X.piled)X.piled.length=0;// spoils loads go straight onto the pallets
  whSync(T,s);whStep(T,dt);
  whArtLoad();
  add(R.y+6,()=>{if(!WH_ART.ok&&!WH_ART.failed){if(typeof veilMiss==='function')veilMiss('warehouse','wh_kit');return;}// t283: the hand-drawn look only if the kit truly fails, never as a placeholder that is then swapped
    const S=whDev(g),open=lv===0,hx=G.halls,art=!!whArt('back0');
    for(let f=0;f<G.F;f++){const yf=whFloorY(G,f);
      if(art){for(const x0 of hx)whArtDraw(g,open?'pad':f?'backU':'back0',x0,yf);if(f>0&&hx.length>1)whArtDraw(g,'land',hx[0]+WH.HW,yf);}
      else{for(const x0 of hx){if(!open)whDrawWall(g,G,f,x0,x0+WH.HW);whDrawFloor(g,G,f,x0,x0+WH.HW,open);}
      if(f>0&&hx.length>1)whDrawFloor(g,G,f,hx[0]+WH.HW,hx[1],false);}
      for(const p of G.pal){if(p.f!==f)continue;const pl=T.P[p.i];if(!pl)continue;const c=whPallet(pl.k,pl.n,S);g.drawImage(c,p.px-c._ox,p.py-c._oy,c.width/S,c.height/S);}
      for(const j of T.jobs)if(j.f===f)whDrawWorker(g,j,S);whDrawReceiving(g,scene,R,f);for(const fn of scene.storageDraws?.get(f===0?R.k:R.k+':'+f)||[])fn();
      if(f<G.F-1&&hx.length>1){if(!art||!whArtDraw(g,f%2?'stairL':'stairR',G.stairX[f%2],yf))whDrawStairs(g,G,f);for(const j of T.jobs)if(j.f===f+.5)whDrawWorker(g,j,S);for(const fn of scene.storageDraws?.get(R.k+':'+(f+.5))||[])fn();}
      for(const x0 of hx)whFront(g,G,f,x0,x0+WH.HW,art,open);}
    if(!open){for(const x0 of hx){if(art)whArtDraw(g,'roof',x0,whFloorY(G,G.F));else{whDrawRoof(g,G,x0,x0+WH.HW);whDrawPosts(g,G,x0,x0+WH.HW);}}
      if(R.construction&&lv<3){const yt=whFloorY(G,G.F)-2;g.strokeStyle='rgba(120,96,50,.8)';g.lineWidth=1;for(const x0 of hx){for(const x of [x0,x0+WH.HW/2,x0+WH.HW]){g.beginPath();g.moveTo(x,yt);g.lineTo(x,yt-WH.FH);g.stroke();}g.beginPath();g.moveTo(x0,yt-WH.FH*.5);g.lineTo(x0+WH.HW,yt-WH.FH*.5);g.stroke();}}}});
  if(R.model==='granary')add(R.y+7,()=>{g.fillStyle='#4f3826';g.fillRect(R.x-29,R.y-49,58,16);g.strokeStyle='#bda477';g.lineWidth=1;g.strokeRect(R.x-29,R.y-49,58,16);g.fillStyle='#ead9ae';g.textAlign='center';g.font='bold 11px serif';g.fillText(Tz('粮仓','Granary'),R.x,R.y-37);});
  for(const j of T.jobs)if(j.f===-1)add(j.y,()=>{if(WH_ART.ok||WH_ART.failed)whDrawWorker(g,j,whDev(g));});
  for(const p of G.pal){const pl=T.P[p.i];if(!pl)continue;const v=Math.floor(s.st[pl.k]||0);CVIL.hot.push({r:[p.px-2,p.py-WH.PT-WH.L*WH.H-3*WH.DP,p.px+3*WH.C+3*WH.SK,p.py+2],t:`${vcName(pl.k)} ${v}\n${pl.n} ${Ts('垛','blocks')} × ${WH.UPB}${T.over[pl.k]?` · ${Ts('仓满','store full')} +${T.over[pl.k]}`:''}`});}
  CVIL.hot.push({r:[R.x-150,R.y-WH.FH*G.F-20,R.x+150,R.y+12],t:`${R.model==='granary'?Ts('粮仓','Granary'):Ts('仓廒','Storehouse')} · ${R.model==='granary'?grainCap(id)+' '+Ts('粮','grain')+' · ':''}${Ts(['露天货场','两座仓房','两层仓楼','三层仓楼'][lv],['open yard','two halls','two floors','three floors'][lv])}\n${Ts('每垛','one block =')} ${WH.UPB} · ${Ts('每托盘','per pallet')} ${WH.BPP}`});}
townStocks=function(add,g,scene,s){for(const r of scene.stock)whDraw(add,g,scene,s,r.k);if(scene.byKey['dev:granary']?.built)whDraw(add,g,scene,s,'dev:granary');const arm=scene.byKey.armoury,kit=EQ.filter(k=>s.eq[k]>0);if(arm&&kit.length)add(arm.y-8,()=>kit.slice(0,12).forEach((k,i)=>songGoods(g,k,arm.x-80+i%4*45,arm.y-72+Math.floor(i/4)*23,.5,true)));};
{const old=townBuilding;townBuilding=function(add,g,r,s,t){if(r.model==='store'||r.model==='granary'){if(r.construction&&!r.built)add(r.y,()=>townFoundation(g,r,t));return;}return old.apply(this,arguments);};}
window.__wh={WH,WH_ART,WH_KIT,whArt,whBlkKey,whTown,whShown,whTarget,whGeom,whLevel,whBuild,whSync,whStep,whSlot,whBlockSprite,whPallet,V:WH.V};

// Village carriers use the same pallet coordinates and aisles as the warehouse renderer.
function whBay(r){return {dock:{x:r.x,y:r.y+24},feet:{x:r.x+18,y:r.y+8},goods:{x:r.x-4,y:r.y-10}};}
function whCarrierTarget(scene,r,k,pickup=false){
 const state=CG.T[scene.id],lv=state.bld[warehouseBldKey(r.k)]||0,G=whGeom(r,lv);let T=whTown(scene.id,r.k);
 if(!T||T.sig!==whSignature(scene.id)||T.lv!==lv||T.G.R.x!==r.x||T.G.R.y!==r.y)T=whBuild(scene.id,state,G);
 const reserved=scene.jobs.filter(j=>j.state!=='done'&&j.storageTo?.k===r.k&&j.storageTarget),same=whOf(T,k);
 let i=pickup?same.slice().reverse().find(i=>T.P[i].n>0):same.find(i=>T.P[i].n+reserved.filter(j=>j.storageTarget.i===i).length<WH.BPP);
 if(i==null&&!pickup)i=whOrder(T.G).find(i=>!T.P[i]&&!reserved.some(j=>j.storageTarget.i===i&&j.k!==k));
 if(i==null&&same.length)i=same.at(-1);if(i==null)return null;
 const pallet=T.G.pal[i],n=T.P[i]?.n||0,slot=pickup||!(whPendingSpx(scene.id)[k]>0)?Math.max(0,n-1):Math.min(WH.BPP-1,n+reserved.filter(j=>j.storageTarget.i===i).length);
 return {i,f:pallet.f,pallet,slot,goods:whSlotXY(pallet.px,pallet.py,slot),feet:{x:pallet.sx,y:pallet.sy},G:T.G};
}
function whInsidePath(r,target,enter=true){const P=whPath(target.G,target.pallet,whBay(r).dock).map(p=>({...p,key:r.k}));return enter?P:P.reverse();}
function whStoragePath(from,to,source=null,dest=null){
 const head=source?whInsidePath(source.r,source.target,false):[{...from,f:-1}],tail=dest?whInsidePath(dest.r,dest.target):[{...to,f:-1}],route=villageRoute(head.at(-1),tail[0]);if(!route)return null;
 return [...head,...route.map(([x,y])=>({x,y,f:-1})),...tail];
}
function whBayPath(actor,r,enter=true,to=null){
 let target=actor.storageTarget;if(enter){target=whCarrierTarget(townScene(),r,actor.hold?.k||actor.job?.k,!!SPX.cur?.out);actor.storageTarget=target;}
 if(!target)return null;const P=whStoragePath(actor,to||target.feet,enter?null:{r,target},enter?{r,target}:null);actor.storageFloorPath=P;return P?.map(p=>[p.x,p.y])||null;
}
function whResourceBuilding(scene,k,point){const r=townStore(k);if(!r||!['store','granary'].includes(r.model))return null;return ['input','output'].some(kind=>{const p=townWarehousePoint(r,kind);return Math.hypot(point.x-p.x,point.y-p.y)<2;})?r:null;}
function whActorAdd(add,scene,actor,draw){
 const key=actor.storageKey||actor.storageTo?.k||actor.storageFrom?.k,r=scene.byKey[key],floor=actor.storageFloor;
 const inside=floor!=null?floor>=0:r&&actor.y<=r.y+14&&actor.y>=r.y-60&&Math.abs(actor.x-r.x)<(r.model==='granary'?215:150);
 if(r&&inside){const pass=(floor||0)===0?key:key+':'+floor;scene.storageDraws=scene.storageDraws||new Map();if(!scene.storageDraws.has(pass))scene.storageDraws.set(pass,[]);scene.storageDraws.get(pass).push(draw);}else add(actor.y,draw);
}
function whReceive(scene,r,k,n,target){scene.storageReceipts=scene.storageReceipts||[];scene.storageReceipts.push({key:r.k,k,n,t:CVIL.t,target});scene.storageReceipts=scene.storageReceipts.slice(-12);}
function whDrawReceiving(g,scene,r,f=0){for(const lot of (scene.storageReceipts||[]).filter(l=>l.key===r.k&&l.target?.f===f).slice(-3)){const T=whTown(scene.id,r.k),pl=T?.P[lot.target.i];if(!(CG.T[scene.id].st[lot.k]>0)||CVIL.t-lot.t>2||pl&&pl.k!==lot.k||pl?.k===lot.k&&pl.n>lot.target.slot)continue;whDrawBlock(g,lot.k,lot.target.goods.x,lot.target.goods.y,whDev(g));}}
function whConfigureStorage(scene,job){
 const from=job.storageFrom,to=job.storageTo,source=from&&whCarrierTarget(scene,from,job.k,true),dest=to&&whCarrierTarget(scene,to,job.k);
 if(from&&!source||to&&!dest)return false;
 const P=whStoragePath(job.originalFrom,job.originalTo,source?{r:from,target:source}:null,dest?{r:to,target:dest}:null);if(!P)return false;
 job.storageSource=source;job.storageTarget=dest;job.storageTravel=P;job.P=P.map(p=>[p.x,p.y]);job.L=vcLen(job.P);
 if(source){job.storagePickup=source.goods;job.from=source.feet;}if(dest){job.storageDrop=dest.goods;job.to=dest.feet;}
 job.storageWait=false;return true;
}
{const old=townJob;townJob=function(scene,options){const job=old.apply(this,arguments);if(!job)return job;
 job.storageTo=whResourceBuilding(scene,job.k,options.to);job.storageFrom=whResourceBuilding(scene,job.k,options.from);if(!job.storageTo&&!job.storageFrom)return job;
 job.originalFrom={...options.from};job.originalTo={...options.to};job.storageKey=(job.storageTo||job.storageFrom).k;
 job.storageWait=!whConfigureStorage(scene,job);const done=job.done;job.done=()=>{if(job.storageTo)whReceive(scene,job.storageTo,job.k,job.n,job.storageTarget);done?.();};return job;
};}
function whCarrierFloor(job){
 let P,d;if(job.state==='storageExit'){P=job.exitFloorPath;d=job.exitD;}else if(job.state==='approach'){P=job.storageApproachPath;d=job.approachDistance;}else if(['carry','return','unload'].includes(job.state)){P=job.storageTravel;d=job.d;}else if(job.state==='pickup'&&job.storageSource){job.storageFloor=job.storageSource.f;job.storageKey=job.storageFrom.k;return;}else{job.storageFloor=-1;return;}
 whPathFloor(job,P,d);
}
function whPathFloor(job,P,d){
 if(!P){job.storageFloor=-1;return;}let acc=0;for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],len=Math.hypot(b.x-a.x,b.y-a.y);if(acc+len>=d||i===P.length-1){const u=len?clamp((d-acc)/len,0,1):1;job.storageFloor=a.f===b.f?a.f:a.f<0||b.f<0?(u>=1?b.f:a.f):Math.min(a.f,b.f)+.5;job.storageKey=b.key||a.key||job.storageKey;return;}acc+=len;}
}
{const old=townJobStep;townJobStep=function(job,dt){
 if(job.storageWait&&!whConfigureStorage(townScene(),job))return;
 if(job.state==='storageExit'){job.exitD=Math.min(job.exitL,job.exitD+70*dt);const p=vcAlong(job.exitP,job.exitD);job.x=p.x;job.y=p.y;job.face=p.f;job.phase+=dt*2;if(job.worker){job.worker.x=p.x;job.worker.y=p.y;job.worker.resident.position={x:p.x,y:p.y};}whCarrierFloor(job);if(job.exitD>=job.exitL){job.state='done';if(job.worker)job.worker._busy=false;}return;}
 const result=old.apply(this,arguments);
 const handling=job.state==='pickup'?job.storagePickup:job.state==='unload'?job.storageDrop:null;if(handling){job.face=angLerp(job.face,Math.atan2(handling.y-job.y,handling.x-job.x),easeK(10,dt));if(job.worker)job.worker.f=job.face;}
 if(job.storageFrom&&job.state==='approach'&&!job.storageApproach){job.storageApproach=true;const P=whStoragePath(job.worker,job.from,null,{r:job.storageFrom,target:job.storageSource});if(P){job.storageApproachPath=P;job.approach=P.map(p=>[p.x,p.y]);job.approachLength=vcLen(job.approach);job.approachDistance=0;}}
 if(job.storageTo&&job.state==='return'){job.deliveryComplete=true;job.state='done';}
 const exitStorage=job.deliveryComplete?job.storageTo:job.storageFrom,target=job.deliveryComplete?job.storageTarget:job.storageSource;
 if(exitStorage&&target&&job.state==='done'){job.exitFloorPath=whInsidePath(exitStorage,target,false);job.exitP=job.exitFloorPath.map(p=>[p.x,p.y]);job.exitL=vcLen(job.exitP);job.exitD=0;job.state='storageExit';if(job.worker)job.worker._busy=true;}
 whCarrierFloor(job);return result;
};}

function whModelIcon(kind){const c=mkCanvas(500,210),paint=()=>{const g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);const R={x:250,y:182,model:kind==='granary'?'granary':'store'},G=whGeom(R,1);for(const x of G.halls)whArtDraw(g,'back0',x,R.y);for(const p of G.pal.slice(0,kind==='granary'?5:3)){const pal=whPallet(kind==='granary'?'grain':'timber',18,1);g.drawImage(pal,p.px-pal._ox,p.py-pal._oy,pal.width,pal.height);}for(const x of G.halls){whFront(g,G,0,x,x+WH.HW,true,false);whArtDraw(g,'roof',x,R.y-WH.FH);}};whArtLoad();if(WH_ART.ok)paint();else WH_ART.img?.addEventListener('load',paint,{once:true});return c;}
{const old=productionModelIcon;productionModelIcon=function(k){return k==='granary'||k==='store'?whModelIcon(k):old.apply(this,arguments);};}
