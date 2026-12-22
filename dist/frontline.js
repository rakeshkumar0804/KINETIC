import {WEAPONS,configuredWeapon} from './operations.js?v=32.5';
import {PLAYER_SPAWN,floorHeight} from './world.js?v=31.6';
import {FRONTLINE_ZONES} from './frontline-zones.js?v=31.6';
export const FRONTLINE_LIMITS=Object.freeze({zoneTime:75,pressureTime:90,hold:15,cache:30,pickups:24,pickupLife:45,maxEnemies:10});
const BASE_CAP={recruit:4,standard:5,veteran:6};
const SQUADS=[{name:'Mixed squad',roles:['rifleman','rusher','rifleman','marksman','heavy']},{name:'Assault squad',roles:['rusher','breacher','grenadier','heavy','rifleman']},{name:'Long-range squad',roles:['rifleman','marksman','grenadier','heavy','marksman']}];
export const utcDay=(date=new Date())=>date.toISOString().slice(0,10);
export function dailySeed(map,difficulty,day=utcDay()){let seed=2166136261;for(const c of `frontline-v1/${map}/${difficulty}/${day}`)seed=Math.imul(seed^c.charCodeAt(0),16777619);return seed>>>0;}
function random(f){f.seed=(Math.imul(f.seed,1664525)+1013904223)>>>0;return f.seed/4294967296;}
export function frontlineZone(g){return g.frontline?.zone||null;}
function rotateZone(g){
 const f=g.frontline,zones=FRONTLINE_ZONES[g.mapId];
 if(!f.order.length){f.order=zones.map((_,i)=>i);for(let i=f.order.length-1;i>0;i--){const j=Math.floor(random(f)*(i+1));[f.order[i],f.order[j]]=[f.order[j],f.order[i]];}if(f.order[0]===f.zoneIndex)[f.order[0],f.order[1]]=[f.order[1],f.order[0]];}
 f.zoneIndex=f.order.shift();f.zone={...zones[f.zoneIndex],number:++f.round};f.zoneLeft=FRONTLINE_LIMITS.zoneTime;f.held=0;f.rewarded=false;f.squad=SQUADS[Math.floor(random(f)*SQUADS.length)];f.plan.focus={x:f.zone.x,z:f.zone.z};f.plan.roles=f.squad.roles;f.plan.tasks=[f.zone];
 Object.assign(g.objectives,{index:0,progress:0,engaged:false,contested:false,stage:'field'});
 for(const e of g.enemies){e.searchGoal={...f.zone};e.patrolRoute=[{...f.zone}];e.patrolIndex=0;if(!e.lastSeen)e.pathTimer=0;}
 g.events.push({type:'frontlineZone',label:f.zone.label,round:f.round,squad:f.squad.name});
}
export function startFrontline(g,{daily=false,wave=false,day=utcDay(),seed=g.seed}={}){
 if(!FRONTLINE_ZONES[g.mapId])return false;
 if(daily)seed=dailySeed(g.mapId,g.difficulty,day);
 g.seed=seed>>>0;g.practice=false;g.phase='active';g.missionIndex=0;g.missionKills=0;g.missionSpawned=0;g.missionTime=0;g.results=[];g.events=[];g.enemies=[];g.pickups=[];g.grenades=[];g.smokes=[];g.nextAttackAt=g.time+5;
 g.frontline={state:'countdown',timer:4,elapsed:0,tier:1,round:0,zoneIndex:-1,order:[],seed:g.seed,daily,wave:!!wave,waveNumber:1,waveTarget:9,waveKilled:0,waveSpawned:0,waveBreak:0,bossSpawned:false,day,initialSeed:g.seed,held:0,zones:0,streak:0,bestStreak:0,streakLeft:0,multiplier:1,reinforce:0,zoneScore:0,result:null,plan:{name:wave?'Wave Defense':'Frontline',target:Infinity,cap:BASE_CAP[g.difficulty],roles:wave?['rifleman','rusher','rifleman']:SQUADS[0].roles,focus:{x:0,z:0},tasks:[],spawn:PLAYER_SPAWN}};
 Object.assign(g.player,{...PLAYER_SPAWN,y:floorHeight(PLAYER_SPAWN.x,PLAYER_SPAWN.z),yaw:0,pitch:0,hp:100,medkits:3,frags:2,smokes:2});
 for(const base of WEAPONS){const w=configuredWeapon(base.id,g.player.extendedMags);g.player.inventory[w.id]={ammo:w.magazine,reserve:w.maxReserve};}
 for(const key of Object.keys(g.stats))g.stats[key]=0;
 for(const s of g.supplies){s.used=false;s.cooldown=0;}
 rotateZone(g);if(wave)g.frontline.plan.roles=['rifleman','rusher','rifleman'];return true;
}
export function recordFrontlineKill(g,base){
 const f=g.frontline;if(!f||f.state!=='fighting')return base;
 if(f.wave)f.waveKilled++;
 f.streak++;f.bestStreak=Math.max(f.bestStreak,f.streak);f.streakLeft=10;f.multiplier=f.streak>=10?3:f.streak>=6?2:f.streak>=3?1.5:1;
 const p=g.player;
 if(f.streak===3){const w=configuredWeapon(p.weapon,p.extendedMags),a=p.inventory[w.id];a.reserve=Math.min(w.maxReserve,a.reserve+w.magazine);g.events.push({type:'frontlineStreak',streak:3,reward:'AMMO RESUPPLY'});}
 else if(f.streak===6){p.frags=Math.min(2,p.frags+1);p.smokes=Math.min(2,p.smokes+1);g.events.push({type:'frontlineStreak',streak:6,reward:'ORDNANCE DROP'});}
 else if(f.streak===10){p.medkits=Math.min(3,p.medkits+1);p.hp=Math.min(100,p.hp+25);g.events.push({type:'frontlineStreak',streak:10,reward:'FIELD MEDKIT'});}
 return Math.round(base*f.multiplier);
}
function fieldReward(g){
 const f=g.frontline,p=g.player;f.rewarded=true;f.zones++;g.stats.score+=250;
 for(const base of WEAPONS){const w=configuredWeapon(base.id,p.extendedMags),a=p.inventory[w.id];a.reserve=Math.min(w.maxReserve,a.reserve+w.magazine*2);}
 p.medkits=Math.min(3,p.medkits+1);p.frags=Math.min(2,p.frags+1);p.smokes=Math.min(2,p.smokes+1);
 g.events.push({type:'frontlineSecured',label:f.zone.label,score:250});
}
export function finishFrontline(g,reason='banked'){
 const f=g.frontline;if(!f||f.result)return false;
 f.state='complete';g.phase='frontlineComplete';Object.assign(g.player,{vx:0,vz:0,healing:0,reload:0,lean:0,peek:0,dash:0});g.triggerHeld=false;g.triggerQueued=false;
 f.result={reason,score:Math.floor(g.stats.score),seconds:f.elapsed,kills:g.stats.kills,headshots:g.stats.headshots,zones:f.zones,tier:f.tier,bestStreak:f.bestStreak,accuracy:g.stats.shots?Math.min(100,Math.round(g.stats.hits/g.stats.shots*100)):0,map:g.mapId,difficulty:g.difficulty,daily:f.daily,wave:!!f.wave,day:f.day,seed:f.initialSeed};
 g.events.push({type:'frontlineComplete',result:f.result});return true;
}
export function updateFrontline(g,dt,spawn,updateEnemies,sight){
 const f=g.frontline;if(!f||f.result||g.phase!=='active')return;
 if(f.state==='countdown'){f.timer=Math.max(0,f.timer-dt);if(f.timer>0)return;f.state='fighting';g.nextAttackAt=g.time+.8;for(let i=0;i<f.plan.cap;i++){if(f.wave&&f.waveSpawned>=f.waveTarget)break;if(!spawn(g,true))break;if(f.wave)f.waveSpawned++;}f.reinforce=1.5;g.events.push({type:'frontlineStart',cap:f.plan.cap});return;}
 f.elapsed+=dt;f.streakLeft=Math.max(0,f.streakLeft-dt);if(!f.streakLeft){f.streak=0;f.multiplier=1;}
 if(f.wave){
  for(const s of g.supplies)if(s.used){s.cooldown=Math.max(0,(s.cooldown||0)-dt);if(!s.cooldown)s.used=false;}
  if(f.waveBreak>0){
   f.waveBreak=Math.max(0,f.waveBreak-dt);updateEnemies(g,dt);
   if(f.waveBreak===0){
    f.waveNumber++;f.tier=f.waveNumber;f.waveKilled=0;f.waveSpawned=0;f.bossSpawned=false;f.waveTarget=6+f.waveNumber*3;
    f.plan.cap=Math.min(FRONTLINE_LIMITS.maxEnemies,BASE_CAP[g.difficulty]+f.waveNumber-1);
    f.plan.roles=f.waveNumber>=3?['rifleman','breacher','grenadier','heavy','marksman']:['rifleman','rusher','breacher','grenadier'];
    g.player.hp=Math.min(100,g.player.hp+35);
    for(const base of WEAPONS){const w=configuredWeapon(base.id,g.player.extendedMags),a=g.player.inventory[w.id];a.reserve=Math.min(w.maxReserve,a.reserve+w.magazine);}
    g.events.push({type:'frontlineWave',wave:f.waveNumber,target:f.waveTarget,boss:f.waveNumber%5===0});
   }
   return;
  }
  updateEnemies(g,dt);if(f.result)return;
  const alive=g.enemies.filter(e=>e.hp>0).length;
  if(f.waveKilled>=f.waveTarget&&alive===0){f.waveBreak=5;f.zones++;g.stats.score+=300;g.events.push({type:'frontlineWaveClear',wave:f.waveNumber});return;}
  f.reinforce-=dt;if(f.reinforce<=0&&alive<f.plan.cap&&f.waveSpawned<f.waveTarget){if(spawn(g)){f.waveSpawned++;f.reinforce=Math.max(.8,1.5-f.waveNumber*.08);}else f.reinforce=.6;}
  g.enemies=g.enemies.filter(e=>e.hp>0||e.deadFor<3);g.pickups=g.pickups.filter(p=>p.active&&g.time-(p.createdAt??g.time)<FRONTLINE_LIMITS.pickupLife).slice(-FRONTLINE_LIMITS.pickups);
  return;
 }
 const tier=1+Math.floor(f.elapsed/FRONTLINE_LIMITS.pressureTime);if(tier!==f.tier){f.tier=tier;f.plan.cap=Math.min(FRONTLINE_LIMITS.maxEnemies,BASE_CAP[g.difficulty]+tier-1);g.events.push({type:'frontlinePressure',tier,cap:f.plan.cap});}
 f.zoneLeft-=dt;if(f.zoneLeft<=0)rotateZone(g);
 for(const s of g.supplies)if(s.used){s.cooldown=Math.max(0,(s.cooldown||0)-dt);if(!s.cooldown)s.used=false;}
 updateEnemies(g,dt);if(f.result)return;
 const zone=f.zone,p=g.player,center={x:zone.x,y:zone.y+.9,z:zone.z};
 const inside=Math.hypot(p.x-zone.x,p.z-zone.z)<=zone.radius&&Math.abs(p.y-zone.y)<1.2&&sight({x:p.x,y:p.y+p.eye,z:p.z},center);
 const contested=g.enemies.some(e=>e.hp>0&&Math.hypot(e.x-zone.x,e.z-zone.z)<zone.radius+1&&Math.abs(e.y-zone.y)<1.5&&sight(center,{x:e.x,y:e.y+1,z:e.z}));
 Object.assign(g.objectives,{engaged:inside&&!contested,contested});
 if(inside&&!contested){f.held+=dt;f.zoneScore+=dt*10;const points=Math.floor(f.zoneScore+1e-8);if(points){g.stats.score+=points;f.zoneScore-=points;}if(f.held>=FRONTLINE_LIMITS.hold&&!f.rewarded)fieldReward(g);}
 g.objectives.progress=Math.min(FRONTLINE_LIMITS.hold,f.held);
 g.enemies=g.enemies.filter(e=>e.hp>0||e.deadFor<3);g.pickups=g.pickups.filter(p=>p.active&&g.time-(p.createdAt??g.time)<FRONTLINE_LIMITS.pickupLife).slice(-FRONTLINE_LIMITS.pickups);
 f.reinforce-=dt;if(f.reinforce<=0&&g.enemies.filter(e=>e.hp>0).length<f.plan.cap)f.reinforce=spawn(g)?Math.max(1,1.8-f.tier*.1):.8;
}
