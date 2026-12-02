'use strict';
// v0.70 (t267) Painted resource nodes. Blender-rendered in the map-icon scene (art/map_nodes.py, same camera, sun and ink as the
// settlement icons): grain fields with a farmhouse, a timber camp with a sawpit, a stepped stone quarry, an iron adit with a furnace,
// salt pans with a brine derrick, a horse pasture with corrals. Unclaimed nodes use the muted '_u' variant and a neutral pennant;
// claimed ones the full-colour art and Qinghe's banner. Posts wrap the node: back half (o_Nb) under it, front half (o_Nf) over it.
// Sprite keys: n_<kind>, n_<kind>_u, o_1b/o_1f (outpost), o_2b/o_2f (stockade), o_3b/o_3f (fort). Anchor = node centre.
const NA_META={"P":0.5,"S":1.0,"k":{"n_grain":[248.5,133.5,120.5,76.0],"n_timber":[251.0,159.0,122.5,96.5],"n_stone":[264.5,180.0,131.5,122.0],"n_iron":[232.0,155.0,109.0,102.0],"n_salt":[232.5,125.0,111.5,66.0],"n_horse":[258.5,122.0,124.5,60.5],"n_tea":[257.5,152.0,123.5,96.0],"n_coal":[214.5,160.5,106.5,100.5],"n_sheep":[255.5,125.0,123.0,66.5],"n_grain_u":[248.5,133.5,120.5,76.0],"n_timber_u":[251.0,159.0,122.5,96.5],"n_stone_u":[264.5,180.0,131.5,122.0],"n_iron_u":[232.0,155.0,109.0,102.0],"n_salt_u":[232.5,125.0,111.5,66.0],"n_horse_u":[258.5,122.0,124.5,60.5],"n_tea_u":[257.5,152.0,123.5,96.0],"n_coal_u":[214.5,160.5,106.5,100.5],"n_sheep_u":[255.5,125.0,123.0,66.5],"o_1b":[57.0,52.0,-45.0,78.5],"o_1f":[51.5,42.5,96.0,-0.5],"o_2b":[224.5,82.0,109.0,80.0],"o_2f":[222.5,78.0,107.5,19.0],"o_3b":[252.5,100.5,117.5,101.5],"o_3f":[251.0,92.0,117.5,20.0]},"t":{"hi":{"s":0.7,"r":{"n_grain":[0,0,348,187],"n_timber":[350,0,351,223],"n_stone":[703,0,370,252],"n_iron":[1075,0,325,217],"n_salt":[1402,0,326,175],"n_horse":[0,254,362,171],"n_tea":[364,254,360,213],"n_coal":[726,254,300,225],"n_sheep":[1028,254,358,175],"n_grain_u":[1388,254,348,187],"n_timber_u":[0,481,351,223],"n_stone_u":[353,481,370,252],"n_iron_u":[725,481,325,217],"n_salt_u":[1052,481,326,175],"n_horse_u":[1380,481,362,171],"n_tea_u":[0,735,360,213],"n_coal_u":[362,735,300,225],"n_sheep_u":[664,735,358,175],"o_1b":[1024,735,80,73],"o_1f":[1106,735,72,59],"o_2b":[1180,735,314,115],"o_2f":[1496,735,312,109],"o_3b":[0,962,354,141],"o_3f":[356,962,351,129]},"w":2048,"h":1103},"md":{"s":0.36,"r":{"n_grain":[0,0,179,96],"n_timber":[181,0,181,114],"n_stone":[364,0,190,130],"n_iron":[556,0,167,112],"n_salt":[725,0,167,90],"n_horse":[0,132,186,88],"n_tea":[188,132,185,109],"n_coal":[375,132,154,116],"n_sheep":[531,132,184,90],"n_grain_u":[717,132,179,96],"n_timber_u":[0,250,181,114],"n_stone_u":[183,250,190,130],"n_iron_u":[375,250,167,112],"n_salt_u":[544,250,167,90],"n_horse_u":[713,250,186,88],"n_tea_u":[0,382,185,109],"n_coal_u":[187,382,154,116],"n_sheep_u":[343,382,184,90],"o_1b":[529,382,41,37],"o_1f":[572,382,37,31],"o_2b":[611,382,162,59],"o_2f":[775,382,160,56],"o_3b":[0,500,182,72],"o_3f":[184,500,181,66]},"w":1024,"h":572},"lo":{"s":0.2,"r":{"n_grain":[0,0,99,53],"n_timber":[101,0,100,64],"n_stone":[203,0,106,72],"n_iron":[311,0,93,62],"n_salt":[406,0,93,50],"n_horse":[501,0,103,49],"n_tea":[606,0,103,61],"n_coal":[711,0,86,64],"n_sheep":[799,0,102,50],"n_grain_u":[903,0,99,53],"n_timber_u":[0,74,100,64],"n_stone_u":[102,74,106,72],"n_iron_u":[210,74,93,62],"n_salt_u":[305,74,93,50],"n_horse_u":[400,74,103,49],"n_tea_u":[505,74,103,61],"n_coal_u":[610,74,86,64],"n_sheep_u":[698,74,102,50],"o_1b":[802,74,23,21],"o_1f":[827,74,21,17],"o_2b":[850,74,90,33],"o_2f":[0,148,89,31],"o_3b":[91,148,101,40],"o_3f":[194,148,100,37]},"w":1024,"h":188}},"v":{"hi":"e044c80b","md":"ee80e423","lo":"f27d9c57"}};
const NA={img:null,tier:null,C:{},F:.17,ALIAS:{copper:'iron',nitre:'salt',fish:'grain',hide:'horse'}};
for(const [k,src] of[['n_gold','n_iron'],['n_gold_u','n_iron_u']]){NA_META.k[k]=NA_META.k[src];for(const t of['hi','md','lo'])if(NA_META.t[t].r[src])NA_META.t[t].r[k]=NA_META.t[t].r[src];}
function naLoad(){const t=(typeof GFX!=='undefined'&&GFX.hi)?'hi':((typeof GFX!=='undefined'&&GFX.tier)||'md');if(NA.tier===t)return;NA.tier=t;NA.img=null;NA.failed=false;NA.C={};
 const im=new Image();im.decoding='async';im.onload=()=>{if(NA.tier===t){NA.img=im;NA.C={};try{if(typeof MP!=='undefined')MP.ver++;}catch(e){}}};im.onerror=()=>{if(NA.tier===t)NA.failed=true;};im.src=`${typeof ART_BASE!=='undefined'?ART_BASE:'assets/'}${t}/nodeicons.webp?v=${NA_META.v[t]}`;}
function naReady(){if(typeof mtFlag==='function'&&!mtFlag())return false;naLoad();return !!NA.img;}
function naPaintGold(w,h,muted){
  const c=document.createElement('canvas');c.width=w;c.height=h;const q=c.getContext('2d');
  q.imageSmoothingEnabled=true;q.imageSmoothingQuality='high';
  q.save();q.scale(w/232,h/155);
  const TAU=Math.PI*2;
  const ell=(x,y,rx,ry,fill,stroke,lw)=>{q.beginPath();q.ellipse(x,y,rx,ry,0,0,TAU);if(fill){q.fillStyle=fill;q.fill();}if(stroke){q.strokeStyle=stroke;q.lineWidth=lw||1;q.stroke();}};
  const ink='rgba(36,28,16,.9)';
  // packed-earth yard around the anchor (109, 102)
  const yg=q.createRadialGradient(110,112,8,118,118,78);
  yg.addColorStop(0,'#d2c09a');yg.addColorStop(.6,'#c3ad84');yg.addColorStop(1,'rgba(176,154,112,0)');
  ell(118,116,86,42,yg);
  // one mountain mass with an uneven ridgeline, soft rock shade
  function hillPath(){
    q.beginPath();
    q.moveTo(18,92);
    q.bezierCurveTo(22,70,38,42,70,36);
    q.bezierCurveTo(88,32,100,28,118,30);
    q.bezierCurveTo(142,33,158,28,178,38);
    q.bezierCurveTo(198,46,214,62,220,86);
    q.bezierCurveTo(222,96,200,102,176,98);
    q.bezierCurveTo(150,104,120,100,96,98);
    q.bezierCurveTo(70,102,40,104,18,92);
    q.closePath();
  }
  const hg=q.createLinearGradient(40,30,200,100);
  hg.addColorStop(0,'#cfc4aa');hg.addColorStop(.35,'#b3a68c');hg.addColorStop(.7,'#8c7f68');hg.addColorStop(1,'#5e5444');
  hillPath();q.fillStyle=hg;q.fill();q.strokeStyle=ink;q.lineWidth=1.3;q.stroke();
  // soft rock blotches
  q.globalAlpha=.28;
  ell(70,58,28,16,'#8a7c64');ell(130,48,34,18,'#d8cbb0');ell(170,62,24,14,'#6e6454');ell(100,70,22,12,'#9a8c74');
  q.globalAlpha=1;
  // rock facets / cracks
  q.strokeStyle='rgba(50,42,32,.35)';q.lineWidth=.8;
  q.beginPath();q.moveTo(50,70);q.quadraticCurveTo(70,50,100,58);q.stroke();
  q.beginPath();q.moveTo(110,42);q.quadraticCurveTo(140,48,170,64);q.stroke();
  // gold-bearing veins and nuggets on the face
  function vein(x0,y0,x1,y1){
    q.strokeStyle='rgba(80,60,24,.55)';q.lineWidth=2.4;q.beginPath();q.moveTo(x0,y0);q.quadraticCurveTo((x0+x1)/2+4,(y0+y1)/2-6,x1,y1);q.stroke();
    q.strokeStyle='#d4b24a';q.lineWidth=1.3;q.beginPath();q.moveTo(x0,y0);q.quadraticCurveTo((x0+x1)/2+4,(y0+y1)/2-6,x1,y1);q.stroke();
    q.strokeStyle='rgba(255,230,140,.55)';q.lineWidth=.5;q.beginPath();q.moveTo(x0+1,y0-1);q.quadraticCurveTo((x0+x1)/2+3,(y0+y1)/2-7,x1,y1-1);q.stroke();
  }
  vein(48,66,88,54);vein(96,48,138,62);vein(150,52,186,70);vein(64,78,98,70);
  function nugget(x,y,s){
    ell(x,y,s,s*.7,'#e8c85a',ink,.5);
    ell(x-s*.25,y-s*.2,s*.35,s*.25,'rgba(255,245,180,.7)');
  }
  nugget(72,60,3.2);nugget(118,52,2.6);nugget(158,58,3.0);nugget(92,72,2.4);nugget(176,68,2.2);
  // a few ridge pines
  function miniPine(x,y,s){
    q.fillStyle='#5a4030';q.fillRect(x-s*.05,y-s*.15,s*.1,s*.18);
    for(const[yo,rx,ry,col]of [[.72,.22,.22,'#2f3c1c'],[.48,.28,.24,'#3d4e28'],[.26,.32,.26,'#4a5c2c']]){
      q.beginPath();q.ellipse(x,y-s*yo,rx*s,ry*s,0,0,TAU);q.fillStyle=ink;q.fill();
      q.beginPath();q.ellipse(x,y-s*yo,rx*s*.86,ry*s*.86,0,0,TAU);q.fillStyle=col;q.fill();
      q.fillStyle='rgba(200,215,120,.22)';q.beginPath();q.ellipse(x-rx*s*.25,y-s*yo-ry*s*.15,rx*s*.28,ry*s*.2,0,0,TAU);q.fill();
    }
  }
  miniPine(46,48,16);miniPine(168,44,14);miniPine(198,58,12);
  // timber-framed adit cut into the lower face, slightly left of centre
  const ax=96,ay=86;
  // recess / cut
  q.fillStyle='#3d3428';q.beginPath();q.moveTo(ax-22,ay-2);q.lineTo(ax+22,ay-2);q.lineTo(ax+18,ay+14);q.lineTo(ax-18,ay+14);q.closePath();q.fill();
  // dark mouth
  const mouth=q.createLinearGradient(ax,ay-2,ax,ay+16);
  mouth.addColorStop(0,'#1a1410');mouth.addColorStop(.6,'#0c0a08');mouth.addColorStop(1,'#050403');
  q.fillStyle=mouth;q.beginPath();q.moveTo(ax-14,ay+1);q.lineTo(ax+14,ay+1);q.lineTo(ax+12,ay+13);q.lineTo(ax-12,ay+13);q.closePath();q.fill();
  q.strokeStyle=ink;q.lineWidth=1;q.stroke();
  // gold glint in the dark
  q.fillStyle='rgba(220,180,60,.35)';ell(ax-2,ay+8,3,1.6);
  // timber posts + lintel
  function wood(x,y,bw,bh){
    q.fillStyle='#6b4a30';q.strokeStyle='#3a2a18';q.lineWidth=.8;
    q.fillRect(x,y,bw,bh);q.strokeRect(x,y,bw,bh);
    q.strokeStyle='rgba(40,28,16,.35)';q.lineWidth=.4;
    q.beginPath();q.moveTo(x+bw*.3,y+1);q.lineTo(x+bw*.3,y+bh-1);q.stroke();
  }
  wood(ax-17,ay-4,5,20);wood(ax+12,ay-4,5,20);wood(ax-19,ay-7,38,5);
  // threshold plank
  wood(ax-16,ay+13,32,3.5);
  // gold-bearing spoil heap
  function heap(x,y,s,cols){
    ell(x,y,s*1.1,s*.55,cols[0],ink,.8);
    ell(x-s*.25,y-s*.15,s*.7,s*.4,cols[1]);
    ell(x+s*.2,y-s*.05,s*.55,s*.3,cols[2]);
    for(let i=0;i<7;i++)nugget(x-s*.5+i*s*.18,y-s*.12+(i%3-1)*s*.08,1.5+((i*3)%4)*.3);
  }
  heap(156,108,18,['#b08a4a','#c9a056','#d8b66a']);
  heap(178,96,10,['#8a7a60','#a09070','#c4b48a']);
  // sluice: wooden trough running down-right from the adit, with water and riffles
  q.save();q.translate(118,100);q.rotate(.42);
  const slW=54,slH=11;
  q.fillStyle='#6b4a30';q.strokeStyle='#3a2a18';q.lineWidth=1;
  q.beginPath();q.moveTo(-2,-slH/2-2);q.lineTo(slW,-slH/2);q.lineTo(slW+3,slH/2);q.lineTo(-2,slH/2+2);q.closePath();q.fill();q.stroke();
  // side boards
  q.fillStyle='#5a3e28';q.fillRect(-2,-slH/2-2,slW+2,2.4);q.fillRect(-2,slH/2-1,slW+2,2.6);
  // water
  const wat=q.createLinearGradient(0,-3,0,4);
  wat.addColorStop(0,'#8eb8c8');wat.addColorStop(.5,'#6a9aae');wat.addColorStop(1,'#3e6e82');
  q.fillStyle=wat;q.fillRect(2,-3.2,slW-8,6.4);
  // riffle bars
  q.strokeStyle='rgba(50,36,20,.7)';q.lineWidth=.7;
  for(let i=6;i<slW-8;i+=7){q.beginPath();q.moveTo(i,-3.2);q.lineTo(i,3.2);q.stroke();}
  // gold flakes in the riffles
  q.fillStyle='#e8c85a';
  for(const[fx,fy]of [[8,.8],[15,-.6],[22,1],[29,-.4],[36,.6],[43,-.8]]){q.beginPath();q.ellipse(fx,fy,1.1,.55,0,0,TAU);q.fill();}
  q.restore();
  // wooden ore cart with two wheels, left-front of the adit
  function cart(cx,cy,s){
    // wheels
    for(const wx of [cx-s*.55,cx+s*.55]){
      ell(wx,cy+s*.35,s*.28,s*.28,'#3a2a1c',ink,.8);
      ell(wx,cy+s*.35,s*.1,s*.1,'#6b4a30',ink,.5);
    }
    // box
    q.fillStyle='#6b4a30';q.strokeStyle='#3a2a18';q.lineWidth=1;
    q.beginPath();q.moveTo(cx-s*.85,cy-s*.15);q.lineTo(cx+s*.85,cy-s*.15);q.lineTo(cx+s*.7,cy+s*.35);q.lineTo(cx-s*.7,cy+s*.35);q.closePath();q.fill();q.stroke();
    // ore in the box
    ell(cx,cy-s*.05,s*.55,s*.22,'#8a6a40');
    nugget(cx-s*.2,cy-s*.12,2.2);nugget(cx+s*.15,cy-s*.08,1.8);nugget(cx,cy-s*.18,1.6);
    // shaft
    q.strokeStyle='#5a3e28';q.lineWidth=1.6;q.beginPath();q.moveTo(cx+s*.8,cy);q.lineTo(cx+s*1.45,cy-s*.15);q.stroke();
  }
  cart(64,118,14);
  // scattered rocks at the hill foot
  ell(48,100,7,5,'#8a8070',ink,.7);ell(44,98,3,2,'#a89e8c');
  ell(200,100,8,5.5,'#7a7060',ink,.7);nugget(198,99,1.8);
  q.restore();
  if(muted){
    const im=q.getImageData(0,0,c.width,c.height),d=im.data;
    for(let i=0;i<d.length;i+=4){
      if(d[i+3]<8)continue;
      const r=d[i],g=d[i+1],b=d[i+2],L=.3*r+.59*g+.11*b;
      d[i]=Math.min(255,Math.round(r*.55+L*.45*.92+8));
      d[i+1]=Math.min(255,Math.round(g*.55+L*.45*.92+8));
      d[i+2]=Math.min(255,Math.round(b*.55+L*.45*.92+10));
    }
    q.putImageData(im,0,0);
  }
  return c;
}
function naCell(k,dev){const m=NA_META.k[k],e=NA_META.t[NA.tier];if(!m||!e)return null;
 const isG=k==='n_gold'||k==='n_gold_u';if(!isG&&(!e||!NA.img))return null;
 const want=m[0]*NA.F/NA_META.P*dev;
 const b=Math.pow(2,Math.round(Math.log2(Math.max(8,want))*4)/4),key=k+'@'+b;let c=NA.C[key];if(c)return c;
 const w=Math.max(1,Math.round(b)),h=Math.max(1,Math.round(b*m[1]/m[0]));
 if(isG)c=naPaintGold(w,h,k.endsWith('_u'));
 else{const r=e.r[k];c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(NA.img,r[0],r[1],r[2],r[3],0,0,w,h);}
 NA.C[key]=c;const n=Object.keys(NA.C);if(n.length>90)delete NA.C[n[0]];return c;}
function naDraw(g,k){const m=NA_META.k[k];if(!m||!NA.img)return false;const T=g.getTransform(),dev=Math.hypot(T.a,T.b),c=naCell(k,dev);if(!c)return false;const u=NA.F/NA_META.P;g.drawImage(c,-m[2]*u,-m[3]*u+6,m[0]*u,m[1]*u);return true;}
function naKind(k){return NA_META.k['n_'+k]?k:(NA.ALIAS[k]||'grain');}
function naNodeKeys(n){const k=naKind(n.k),lv=n.claimed?Math.max(1,n.lv||1):0;return {back:lv?`o_${lv}b`:null,node:`n_${k}${n.claimed?'':'_u'}`,front:lv?`o_${lv}f`:null};}
{const old=hdDrawNode;hdDrawNode=function(g,id,n){if(!naReady())return old.apply(this,arguments);const p=tPos(id),q=c2s(p.x,p.y),sc=iconScale();if(q.x<-110||q.x>VW+110||q.y<-110||q.y>VH+110)return;
 const K=NODEK[n.k]||NODEK.grain,sel=CSEL?.t===id,hov=CHOV?.t===id,ks=naNodeKeys(n);g.save();g.translate(q.x,q.y);g.scale(sc,sc);
 const halo=g.createRadialGradient(0,6,0,0,6,40);halo.addColorStop(0,sel?'rgba(219,177,67,.40)':'rgba(78,91,64,.14)');halo.addColorStop(1,'rgba(78,91,64,0)');g.fillStyle=halo;g.fillRect(-60,-44,120,92);
 if(ks.back)naDraw(g,ks.back);naDraw(g,ks.node);if(ks.front)naDraw(g,ks.front);
 if(sel||hov){g.strokeStyle=sel?'#caa44d':'#efe4bb';g.lineWidth=sel?2:1.2;g.beginPath();g.ellipse(0,10,40,21,0,0,TAU);g.stroke();}
 const fx=-40;g.strokeStyle='#6a6550';g.lineWidth=1.1;g.beginPath();g.moveTo(fx,4);g.lineTo(fx,-30);g.stroke();
 if(n.claimed){g.fillStyle=MAP_INK?.qh||'#d89a20';g.fillRect(fx,-30,13,15);g.strokeStyle='#d9cca3';g.strokeRect(fx,-30,13,15);g.font='bold 10px serif';g.textAlign='center';g.fillStyle='#fff0cd';g.fillText('清',fx+6.5,-19);}
 else{g.fillStyle='rgba(206,198,176,.95)';g.beginPath();g.moveTo(fx,-30);g.lineTo(fx+14,-25);g.lineTo(fx,-20);g.closePath();g.fill();g.strokeStyle='#8a826c';g.stroke();}
 const label=`${K.ic} ${Tz(K.zh,K.en)}${n.claimed?' · '+Tz(...HD.LV[n.lv]):''}`;g.font='bold 8.5px "Noto Serif SC",serif';g.textAlign='center';const w=g.measureText(label).width+10;
 g.fillStyle=n.claimed?'rgba(52,40,20,.86)':'rgba(246,239,214,.92)';g.beginPath();g.roundRect(-w/2,26,w,13,3);g.fill();g.fillStyle=n.claimed?'#ffe0a0':'#3e3a2c';g.fillText(label,0,36);g.restore();};}
window.__na={NA,NA_META,ready:naReady,keys:naNodeKeys,draw:naDraw};
