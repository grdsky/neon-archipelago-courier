'use strict';
/* Neon Archipelago — original game built for Starfield Labs Ultimate AI Game Hackathon.
   In-game AI: (1) harbour-master memory model classifying play style,
   (2) procedural mission generator adapting distance/reward/patrols,
   (3) patrol boats with seek + separation steering. No external assets/APIs. */
const W=960,H=540;
const HARBOURS=[{name:'Sunda Quay',x:110,y:110},{name:'Banda Lights',x:850,y:100},{name:'Coral Market',x:480,y:270},{name:'Tide Chapel',x:130,y:450},{name:'Ember Port',x:840,y:450}];
function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function classifyStyle(stats){ // pure, unit-tested
  if(stats.deliveries===0)return 'newcomer';
  const reckless=stats.hits/Math.max(1,stats.deliveries);
  if(reckless>=1)return 'reckless';
  if(stats.avgSeconds>0&&stats.avgSeconds<25)return 'swift';
  return 'careful';
}
function makeMission(rng,style,fromIdx){ // pure, unit-tested; rng: ()=>0..1
  let to=Math.floor(rng()*HARBOURS.length); if(to===fromIdx)to=(to+1)%HARBOURS.length;
  const d=dist(HARBOURS[fromIdx],HARBOURS[to]);
  const base=Math.round(d/4);
  const mult=style==='swift'?1.4:style==='reckless'?1.2:style==='careful'?1.0:1.1;
  const patrols=style==='reckless'?4:style==='swift'?3:2;
  return {from:fromIdx,to,reward:Math.round(base*mult),patrols,
    cargo:['spice crates','solar lamps','fresh water','medicine','seed packets'][Math.floor(rng()*5)]};
}
function dialogueFor(style,harbour,mission){ // pure, unit-tested
  const lines={
    newcomer:`${harbour}: "First run, courier? Take ${mission.cargo} to ${HARBOURS[mission.to].name}. Mind the patrols."`,
    swift:`${harbour}: "Fast hands! Harder route, better pay: ${mission.cargo} to ${HARBOURS[mission.to].name} for ${mission.reward}."`,
    careful:`${harbour}: "Steady as the tide. ${mission.cargo} to ${HARBOURS[mission.to].name}, no heroics needed."`,
    reckless:`${harbour}: "You dent boats for fun, eh? Extra patrols are watching. ${mission.cargo} to ${HARBOURS[mission.to].name} — intact, please."`};
  return lines[style]||lines.newcomer;
}
if(typeof module!=='undefined')module.exports={HARBOURS,dist,classifyStyle,makeMission,dialogueFor};

if(typeof document!=='undefined'){
const cv=document.getElementById('game'),ctx=cv.getContext('2d');
const $=id=>document.getElementById(id);
let keys={},player,patrols,mission,stats,score,tide,carrying,missionStart,last;
function reset(){player={x:480,y:430,vx:0,vy:0,r:14};score=0;tide=0;carrying=false;
  stats={deliveries:0,hits:0,avgSeconds:0};mission=makeMission(Math.random,'newcomer',2);missionStart=performance.now();
  spawnPatrols(mission.patrols);say(dialogueFor('newcomer',HARBOURS[mission.from].name,mission));}
function spawnPatrols(n){patrols=Array.from({length:n},(_,i)=>({x:150+i*180,y:200+((i*97)%220),vx:0,vy:0,r:13}));}
function say(t){$('dialogue').textContent=t;}
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;
  if(e.key.toLowerCase()==='e'){const h=HARBOURS.findIndex(x=>dist(player,x)<55);
    if(h>=0)say(dialogueFor(classifyStyle(stats),HARBOURS[h].name,mission));}});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
let touch=null;cv.addEventListener('pointerdown',e=>touch=e);cv.addEventListener('pointermove',e=>touch=e);
cv.addEventListener('pointerup',()=>touch=null);
$('restart').onclick=reset;
function step(t){const dt=Math.min(0.033,(t-last)/1000||0.016);last=t;
  tide=Math.min(100,tide+dt*0.55);
  const sp=230;let ax=0,ay=0;
  if(keys.a||keys.arrowleft)ax-=1;if(keys.d||keys.arrowright)ax+=1;
  if(keys.w||keys.arrowup)ay-=1;if(keys.s||keys.arrowdown)ay+=1;
  if(touch){const r=cv.getBoundingClientRect();
    const tx=(touch.clientX-r.left)*W/r.width,ty=(touch.clientY-r.top)*H/r.height;
    ax=Math.sign(tx-player.x);ay=Math.sign(ty-player.y);}
  player.vx+=ax*900*dt;player.vy+=ay*900*dt;player.vx*=0.92;player.vy*=0.92;
  player.x=Math.max(20,Math.min(W-20,player.x+player.vx*dt));
  player.y=Math.max(20,Math.min(H-20,player.y+player.vy*dt));
  // patrol AI: seek player when close, separate from each other, wander otherwise
  for(const p of patrols){const d=dist(p,player);
    let fx=d<260?(player.x-p.x)/d*70:Math.sin(t/900+p.x)*25;
    let fy=d<260?(player.y-p.y)/d*70:Math.cos(t/1100+p.y)*25;
    for(const q of patrols)if(q!==p&&dist(p,q)<60){fx+=(p.x-q.x);fy+=(p.y-q.y);}
    p.vx=(p.vx+fx*dt)*0.97;p.vy=(p.vy+fy*dt)*0.97;
    p.x=Math.max(20,Math.min(W-20,p.x+p.vx*dt*8));p.y=Math.max(20,Math.min(H-20,p.y+p.vy*dt*8));
    if(d<player.r+p.r){stats.hits++;score=Math.max(0,score-25);
      player.x=480;player.y=430;say('Patrol bump! Cargo shaken, -25. The harbour-masters are noting your style…');}}
  const from=HARBOURS[mission.from],to=HARBOURS[mission.to];
  if(!carrying&&dist(player,from)<45){carrying=true;say(`Loaded ${mission.cargo}. Sail to ${to.name}!`);}
  if(carrying&&dist(player,to)<45){carrying=false;score+=mission.reward;
    const secs=(performance.now()-missionStart)/1000;
    stats.avgSeconds=(stats.avgSeconds*stats.deliveries+secs)/(stats.deliveries+1);
    stats.deliveries++;const style=classifyStyle(stats);
    mission=makeMission(Math.random,style,mission.to);missionStart=performance.now();
    spawnPatrols(mission.patrols);
    say(`Delivered! +${mission.reward===0?0:''} Style read: ${style}. `+dialogueFor(style,HARBOURS[mission.from].name,mission));}
  if(tide>=100){say(`The tide wins this time. Final score ${score}, deliveries ${stats.deliveries}. Press Restart to sail again.`);tide=100;}
  draw();$('score').textContent='Score '+score;$('tide').textContent='Tide '+Math.floor(tide)+'%';
  $('mission').textContent=`Mission: ${carrying?'deliver':'pick up'} ${mission.cargo} → ${HARBOURS[carrying?mission.to:mission.from].name} (${mission.reward} pts)`;
  requestAnimationFrame(step);}
function draw(){ctx.clearRect(0,0,W,H);
  ctx.fillStyle='rgba(94,234,212,.08)';ctx.fillRect(0,H-(tide/100)*90,W,90);
  HARBOURS.forEach((h,i)=>{ctx.fillStyle=i===mission.to&&carrying?'#f59e0b':i===mission.from&&!carrying?'#5eead4':'#155e75';
    ctx.beginPath();ctx.arc(h.x,h.y,26,0,7);ctx.fill();
    ctx.fillStyle='#e8f4ff';ctx.font='13px system-ui';ctx.textAlign='center';ctx.fillText(h.name,h.x,h.y-34);});
  for(const p of patrols){ctx.fillStyle='#ef4444';ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill();
    ctx.fillStyle='#fff';ctx.fillText('!',p.x,p.y+4);}
  ctx.fillStyle=carrying?'#fbbf24':'#5eead4';ctx.beginPath();ctx.arc(player.x,player.y,player.r,0,7);ctx.fill();
  ctx.fillStyle='#06202e';ctx.font='bold 14px system-ui';ctx.fillText('⛵',player.x,player.y+5);}
reset();requestAnimationFrame(step);
}
