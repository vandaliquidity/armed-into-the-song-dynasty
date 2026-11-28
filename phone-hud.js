'use strict';
// v0.75 phone battle HUD. The battle HUD was laid out for a desktop screen: on a 390 px phone the squad panel, the
// modern-supplies panel, the objective box, the strength line and the DOM objective card all sat on top of each
// other along the top edge. On narrow screens (VW < 600) the top band is re-laid out: objective full width, the
// strength line under it, the status line, then a compact squad list with the supplies folded under it on the left
// (the tactical panel keeps the right). Taps on the squad rows follow the new layout. Desktop is unchanged.
const HPH={V:'t268',base:null,orig:null,rows:[]};
function hphOn(){return MODE==='battle'&&!!B&&VW<600;}
function hphFit(s,x,y,sz,col,al,b,maxW){ctx.font=`${b||''}${sz}px "Segoe UI","Microsoft YaHei",sans-serif`;let t=String(s);
  if(ctx.measureText(t).width>maxW){while(t.length>1&&ctx.measureText(t+'…').width>maxW)t=t.slice(0,-1);t+='…';}txt(t,x,y,sz,col,al,b);}
(function(){let src=null;for(const s of document.scripts){if(s.src)continue;const t=s.textContent,i=t.indexOf('function drawHUD(){');if(i>=0){src=t.slice(i,t.indexOf('\nfunction ',i+10));break;}}
  if(!src){console.warn('phone-hud: drawHUD source not found');return;}
  const cut=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<0)throw new Error('phone-hud cut '+a);return s.slice(0,i)+s.slice(j);};
  const rep=(s,a,b)=>{if(s.indexOf(a)<0)throw new Error('phone-hud rep '+a.slice(0,40));return s.replace(a,b);};
  try{let s=src.replace('function drawHUD(){','function hphBaseHUD(){');
    s=cut(s,'  // squad','  // modern supplies');s=cut(s,'  // modern supplies','  // objective');
    s=rep(s,"const ow=Math.min(560,VW-540);panel(VW/2-ow/2,8,ow,46);txt(Tz(ch.zh,ch.en),VW/2,25,14,'#f4d27a','center','bold ');txt(Tz(ch.goal.zh,ch.goal.en),VW/2,43,12,'#eee','center');",
      "panel(8,8,VW-16,46);hphFit(Tz(ch.zh,ch.en),VW/2,25,14,'#f4d27a','center','bold ',VW-32);hphFit(Tz(ch.goal.zh,ch.goal.en),VW/2,43,12,'#eee','center','',VW-32);");
    s=rep(s,"txt(st,VW/2,70,12,'#ffd8a0','center');","hphFit(st,VW/2,B.N?96:72,12,'#ffd8a0','center','',VW-24);");
    s=rep(s,"const w=330;panel(VW/2-w/2,46,w,26,.8);txt(","panel(8,58,VW-16,24,.8);hphFit(");
    s=rep(s,"${Tz('人',' men')}`,VW/2,63,12,'#ffe8b0','center','bold ');}","${Tz('人',' men')}`,VW/2,74,11,'#ffe8b0','center','bold ',VW-28);}");
    // centre announcements (say) sat at VH*.2, under the squad list on a phone: drop them below it and keep them on screen
    s=rep(s,"const y=VH*.2;ctx.font='bold 24px serif';const w=Math.max(ctx.measureText(m.zh).width,m.en.length*7.5)+40;","const y=Math.max(VH*.46,330);ctx.font='bold 24px serif';const w=Math.min(VW-12,Math.max(ctx.measureText(m.zh).width,m.en.length*7.5)+40);");
    s=rep(s,"if(LANG!=='en')txt(m.zh,VW/2,y,22,'#ffe9b0','center','bold ');if(LANG!=='zh')txt(m.en,VW/2,LANG==='en'?y:y+18,LANG==='en'?18:13,'#ffe9b0','center');","if(LANG!=='en')hphFit(m.zh,VW/2,y,20,'#ffe9b0','center','bold ',VW-28);if(LANG!=='zh')hphFit(m.en,VW/2,LANG==='en'?y:y+18,LANG==='en'?16:12,'#ffe9b0','center','',VW-28);");
    (0,eval)(s);HPH.base=hphBaseHUD;}catch(e){console.error(e);}})();
// compact squad + supplies on the left under the top band
function hphSquad(){const n=B.squad.length,x=8,y0=B.N?104:82,w=166,rh=24;HPH.rows=[];
  panel(x,y0,w,20+n*rh);txt(Tz(LORE.team.zh,LORE.team.en),x+8,y0+14,11,'#f4d27a','left','bold ');
  B.squad.forEach((u,i)=>{const y=y0+20+i*rh;HPH.rows.push({i,y});if(B.selU.has(u)){ctx.fillStyle='rgba(120,255,160,.2)';ctx.fillRect(x+2,y,w-4,rh-2);ctx.strokeStyle='rgba(110,255,140,.7)';ctx.lineWidth=1;ctx.strokeRect(x+2.5,y+.5,w-5,rh-3);}
    ctx.drawImage(unitIcon(u.spr,20),x+4,y+1);hphFit(Tz(u.sd.zh,u.sd.en),x+28,y+10,11,u.dead?'#888':'#fff','left','bold ',86);
    const f=clamp(u.hp/u.maxhp,0,1);ctx.fillStyle='#101e1b';ctx.fillRect(x+28,y+14,96,6);ctx.fillStyle=u.dead?'#575757':f<.3?'#e38f6d':'#72d59d';ctx.fillRect(x+28,y+14,96*f,6);
    const cd=u.skE>0?u.skE/u.sd.skE.cd:0;ctx.fillStyle='#222';ctx.fillRect(x+128,y+8,32,7);ctx.fillStyle=cd>0?'#6a5a3a':'#e0b040';ctx.fillRect(x+128,y+8,32*(1-cd),7);
    const ot=u.ord&&u.ord.type;if(ot==='attack')txt(u.ord.gun?'🔫':'⚔',x+w-6,y+21,9,'#fff','right');});
  const sy=y0+24+n*rh;panel(x,sy,w,36);const m=B.mod,c=(v,cl)=>v<=0?'#f55':cl;
  txt(`${Tz('弹药','Ammo')}`,x+8,sy+15,10,'#ddd');txt(String(m.ammo),x+76,sy+15,11,c(m.ammo,'#ffd060'),'right','bold ');txt(`${Tz('手雷','Gren.')}`,x+86,sy+15,10,'#ddd');txt(String(m.gren),x+w-8,sy+15,11,c(m.gren,'#9fe080'),'right','bold ');
  txt(`${Tz('燃油','Fuel')}`,x+8,sy+30,10,'#ddd');txt(String(Math.round(m.fuel)),x+76,sy+30,11,c(m.fuel,'#ff9a60'),'right','bold ');txt(`${Tz('拒马','Barr.')}`,x+86,sy+30,10,'#ddd');txt(String(m.juma),x+w-8,sy+30,11,c(m.juma,'#d8c090'),'right','bold ');}
// the phone chain: patched base, then what the other HUD wrappers add (battlefields card, service officers' names)
function hphHUD(){HPH.base();try{battlefieldHUD();}catch(e){}
  if(B?.skirm&&typeof serviceName==='function')for(const u of B.units)if(u.serviceOfficer&&!u.dead){const p=w2s(u.x,u.y);ctx.save();txt(serviceName(u.serviceOfficer),p.x,p.y-32*CAM.z,11,'#ffe5a5','center','bold ');ctx.restore();}
  if(!(B.paused&&!HELP_ON)&&!HELP_ON)hphSquad();}
if(HPH.base){HPH.orig=drawHUD;drawHUD=function(){if(hphOn())return hphHUD();return HPH.orig.apply(this,arguments);};}
{const old=hudHit;hudHit=function(sx,sy){if(!HPH.base||!hphOn())return old.apply(this,arguments);
  const ab=typeof abilHit==='function'&&abilHit(sx,sy);if(ab)return{k:'ab',id:ab};
  for(const r of HPH.rows)if(sx>=8&&sx<=174&&sy>=r.y&&sy<=r.y+22)return{k:'sq',i:r.i};
  const sq=B.squad;B.squad=[];try{return old.apply(this,arguments);}finally{B.squad=sq;}};}
(function(){if(document.getElementById('hphCss'))return;const st=document.createElement('style');st.id='hphCss';st.textContent='@media (max-width:599px){#battleObjectiveCard{display:none!important}}';document.head.appendChild(st);})();
window.__hph=HPH;
