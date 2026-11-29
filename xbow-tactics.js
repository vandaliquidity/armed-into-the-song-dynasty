'use strict';
// v0.78 (t276) Qinghe crossbows keep a step of space if a foe reaches the ranks;
// the formation slot pull-back must not yank them back into the blades.
{const old=updTroop;updTroop=function(u,dt){
  old.apply(this,arguments);
  if(!u||u.dead||u.type!=='xbow'||u.team!==0)return;
  const t=alive(u.tgt)?u.tgt:null;if(!t)return;
  const dd=Math.hypot(t.x-u.x,t.y-u.y);
  if(dd<64){const a=angTo(t,u),nx=u.x+Math.cos(a)*4,ny=u.y+Math.sin(a)*4;if(!blockedPx(nx,ny,6,0)){u.x=nx;u.y=ny;}}
};}
