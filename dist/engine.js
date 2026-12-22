import {startStory,updateStory,finishStory,storyChapter,STORY_CHAPTERS} from './story.js?v=31.6';
import {FRAG,fragDamage} from './frag.js?v=31.6';
import {startFrontline,updateFrontline,recordFrontlineKill,finishFrontline,FRONTLINE_LIMITS} from './frontline.js?v=31.6';
import {startTraining,updateTraining,trainingCanShoot,recordTrainingShot,trainingTargetDown,trainingBlast} from './training.js?v=31.6';
import {startCombatTraining,updateCombatTraining,downCombatPlayer,recordCombatKill,COMBAT_LIMITS,combatCanFight} from './combat-training.js?v=31.6';
// Fixed-step combat simulation. Metres; yaw 0 faces north (-Z).
import {MAP,ARENA,PLAYER_SPAWN,ZONES,zoneAt,COVER,PLATFORMS,RAMPS,ROOFS,SUPPLIES,BARRELS,SPAWNS,floorHeight} from './world.js?v=31.6';
export {ARENA,PLAYER_SPAWN,ZONES,zoneAt,COVER,PLATFORMS,RAMPS,ROOFS,SUPPLIES,BARRELS,SPAWNS,floorHeight};
import { MISSIONS, WEAPONS, weaponById, configuredWeapon, missionAt, DIFFICULTIES } from './operations.js?v=31.6';
import {recoilKick,handlingFor,settleWeapon,playerBulletDamage,stoppingTime} from './combat-feel.js?v=31.9';
import {polygonPlanes,overlapsSolid,rayPrism} from './rock-shape.js?v=31.6';
import {enemyProfile} from './enemy-profiles.js?v=31.6';
import {SMOKE,smokeObscures} from './smoke.js?v=31.6';
import {PATROLS} from './world.js?v=31.6';
import {rampPlane,coverVolumes} from './terrain.js?v=31.6';
import {createObjectives,objectiveGoal,objectiveInRange,updateObjectives} from './objectives.js?v=31.6';
export {objectiveGoal,objectiveInRange};
export { MISSIONS, WEAPONS, weaponById, missionAt, DIFFICULTIES };
export const RULES=Object.freeze({speed:6.9,sprint:9.6,crouchSpeed:3.5,radius:.32,eye:1.64,crouchEye:1.08,gravity:23,jump:7.8,magazine:30,reserve:150,fireInterval:.105,reload:1.85,damage:34,headDamage:100,dashCooldown:6,dashTime:.17,dashSpeed:23,rounds:8,healTime:2.6,healAmount:55,maxMedkits:3,regenDelay:6,regenCap:55,regenRate:8,peekDistance:.62,smokeTime:SMOKE.duration,smokeRadius:SMOKE.radius});
const canFight=g=>combatCanFight(g)&&(!g.frontline||g.frontline.state==='fighting')&&(!g.story||g.story.state==='fighting');
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const len=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function random(g){g.seed=(Math.imul(g.seed,1664525)+1013904223)>>>0;return g.seed/4294967296;}
export function direction(yaw,pitch=0){return{x:-Math.sin(yaw)*Math.cos(pitch),y:Math.sin(pitch),z:-Math.cos(yaw)*Math.cos(pitch)};}
export function eye(p){const offset=p.peek||0;return{x:p.x+Math.cos(p.yaw)*offset,y:p.y+p.eye-Math.abs(p.lean||0)*.065,z:p.z-Math.sin(p.yaw)*offset};}
export function rayBox(origin,dir,b,max=160){
 let low=0,high=max;
 for(const axis of ['x','y','z']){const a=b[axis+'0'],c=b[axis+'1'];if(Math.abs(dir[axis])<1e-8){if(origin[axis]<a||origin[axis]>c)return Infinity;continue;}let t0=(a-origin[axis])/dir[axis],t1=(c-origin[axis])/dir[axis];if(t0>t1)[t0,t1]=[t1,t0];low=Math.max(low,t0);high=Math.min(high,t1);if(low>high)return Infinity;}
 return low>=0&&low<=max?low:Infinity;
}
export const SOLIDS=[...COVER.flatMap(coverVolumes).map(c=>({x0:c.x-c.w/2,x1:c.x+c.w/2,y0:c.y||0,y1:(c.y||0)+c.h,z0:c.z-c.d/2,z1:c.z+c.d/2,...(c.polygon?{planes:polygonPlanes(c.polygon)}:{}),surface:['cargo','machine','reactor','tank','wreck','furnace','support'].includes(c.kind)?'metal':'concrete'})),...PLATFORMS.map(p=>({...p,y0:0,y1:p.h,terrain:true})),...ROOFS.map(p=>({x0:p.x-p.w/2,x1:p.x+p.w/2,z0:p.z-p.d/2,z1:p.z+p.d/2,y0:p.y-(p.thickness||.3)/2,y1:p.y+(p.thickness||.3)/2,surface:'metal'}))];
const WALLS=[{x0:ARENA.x0-1,x1:ARENA.x0,y0:-1,y1:12,z0:ARENA.z0-1,z1:ARENA.z1+1},{x0:ARENA.x1,x1:ARENA.x1+1,y0:-1,y1:12,z0:ARENA.z0-1,z1:ARENA.z1+1},{x0:ARENA.x0-1,x1:ARENA.x1+1,y0:-1,y1:12,z0:ARENA.z0-1,z1:ARENA.z0},{x0:ARENA.x0-1,x1:ARENA.x1+1,y0:-1,y1:12,z0:ARENA.z1,z1:ARENA.z1+1},{x0:ARENA.x0-1,x1:ARENA.x1+1,y0:-1,y1:0,z0:ARENA.z0-1,z1:ARENA.z1+1}];
const SHOT_SOLIDS=[...SOLIDS,...WALLS];
function raySolid(o,d,b,max){const broad=rayBox(o,d,b,max);return broad===Infinity?broad:b.planes?rayPrism(o,d,b,max):broad;}
// Clip the ray against the six half-spaces of a solid ramp wedge.
function rayRamp(o,d,r,max){let lo=0,hi=max;const {axis,slope,intercept}=rampPlane(r);for(const [nx,ny,nz,c] of [[1,0,0,r.x1],[-1,0,0,-r.x0],[0,0,1,r.z1],[0,0,-1,-r.z0],[0,-1,0,0],[axis==='x'?-slope:0,1,axis==='z'?-slope:0,intercept]]){const q=nx*o.x+ny*o.y+nz*o.z-c,v=nx*d.x+ny*d.y+nz*d.z;if(Math.abs(v)<1e-8){if(q>0)return Infinity;continue;}const t=-q/v;if(v>0)hi=Math.min(hi,t);else lo=Math.max(lo,t);if(lo>hi)return Infinity;}return lo>=0&&lo<=max?lo:Infinity;}
export function worldDistance(origin,dir,max=160){let d=max;for(const b of SHOT_SOLIDS)d=Math.min(d,raySolid(origin,dir,b,d));for(const r of RAMPS)d=Math.min(d,rayRamp(origin,dir,r,d));return d;}
export function worldImpact(origin,dir,max=160){
 let distance=max,solid=null,ramp=null;
 for(const b of SHOT_SOLIDS){const d=raySolid(origin,dir,b,distance);if(d<distance){distance=d;solid=b;ramp=null;}}
 for(const r of RAMPS){const d=rayRamp(origin,dir,r,distance);if(d<distance){distance=d;ramp=r;solid=null;}}
 if(!solid&&!ramp)return null;
 const point={x:origin.x+dir.x*distance,y:origin.y+dir.y*distance,z:origin.z+dir.z*distance};let normal={x:0,y:1,z:0};
 if(solid?.planes){let gap=Math.abs(point.y-solid.y1);normal={x:0,y:1,z:0};if(Math.abs(point.y-solid.y0)<gap){gap=Math.abs(point.y-solid.y0);normal={x:0,y:-1,z:0};}for(const p of solid.planes){const v=Math.abs(p.nx*point.x+p.nz*point.z-p.c);if(v<gap){gap=v;normal={x:p.nx,y:0,z:p.nz};}}}
 else if(solid){let gap=Infinity;for(const axis of ['x','y','z'])for(const side of [0,1]){const v=Math.abs(point[axis]-solid[axis+side]);if(v<gap){gap=v;normal={x:0,y:0,z:0};normal[axis]=side?1:-1;}}}
 else{const {axis,slope}=rampPlane(ramp),length=Math.hypot(1,slope);normal={x:axis==='x'?-slope/length:0,y:1/length,z:axis==='z'?-slope/length:0};if(Math.abs(point.x-ramp.x0)<.001)normal={x:-1,y:0,z:0};else if(Math.abs(point.x-ramp.x1)<.001)normal={x:1,y:0,z:0};else if(Math.abs(point.z-ramp.z0)<.001)normal={x:0,y:0,z:-1};else if(Math.abs(point.z-ramp.z1)<.001)normal={x:0,y:0,z:1};}
 return {distance,point,normal,material:solid?.surface||'concrete'};
}
export function lineOfSight(a,b){const d=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);return d<.01||worldDistance(a,{x:(b.x-a.x)/d,y:(b.y-a.y)/d,z:(b.z-a.z)/d},d)>=d-.02;}
export function smokeBlocks(g,a,b){return smokeObscures(g.smokes,a,b);}
export function combatSight(g,a,b){return lineOfSight(a,b)&&!smokeBlocks(g,a,b);}
function personHit(origin,dir,p,max=160){const e=eye(p),bodyTop=e.y-.20,offset=(p.peek||0)*.55,cx=p.x+Math.cos(p.yaw)*offset,cz=p.z-Math.sin(p.yaw)*offset;const head=rayBox(origin,dir,{x0:e.x-.245,x1:e.x+.245,z0:e.z-.245,z1:e.z+.245,y0:e.y-.22,y1:e.y+.22},max);const body=rayBox(origin,dir,{x0:cx-.34,x1:cx+.34,z0:cz-.28,z1:cz+.28,y0:p.y+.05,y1:bodyTop},max);return head<=body?{distance:head,head:true}:{distance:body,head:false};}
export function traceShot(g,origin,dir){const surface=worldImpact(origin,dir);let distance=surface?.distance??160,enemy=null,head=false,barrel=null;for(const e of g.enemies){if(e.hp<=0)continue;const hit=personHit(origin,dir,e,distance);if(hit.distance<distance){distance=hit.distance;enemy=e;head=hit.head;}}
 for(const b of g.barrels){if(b.hp<=0)continue;const d=rayBox(origin,dir,{x0:b.x-.4,x1:b.x+.4,z0:b.z-.4,z1:b.z+.4,y0:b.y,y1:b.y+1.15},distance);if(d<distance){distance=d;enemy=null;head=false;barrel=b;}}
 return{distance,enemy,head,barrel,surface:enemy||barrel?null:surface,point:{x:origin.x+dir.x*distance,y:origin.y+dir.y*distance,z:origin.z+dir.z*distance}};
}
export function currentWeapon(g){return configuredWeapon(g.player.weapon,g.player.extendedMags);}
export function currentMission(g){return g.story?.plan||g.frontline?.plan||g.combat?.plan||missionAt(g.missionIndex);}
export function createGame({difficulty='standard',seed=Date.now()>>>0,practice=false,missionIndex=0,weapon='rifle',extendedMags=false,practiceArea='deployment',runMode='campaign',daily=false,wave=false,day,runSeed=seed,storyCheckpoint=null}={}){
 practice=practice||MAP.training===true||MAP.combatTraining===true;
 const index=practice?0:clamp(Math.floor(Number(missionIndex)||0),0,MISSIONS.length-1);
 const player={...PLAYER_SPAWN,y:0,yaw:0,pitch:0,vx:0,vz:0,vy:0,eye:RULES.eye,grounded:true,hp:100,weapon:weaponById(weapon).id,inventory:Object.fromEntries(WEAPONS.map(w=>[w.id,{ammo:w.magazine,reserve:w.reserve}])),reload:0,fire:0,switching:0,dash:0,dashCooldown:0,damageAgo:99,ads:false,crouching:false,lean:0,peek:0,medkits:2,healing:0,smokes:2};
 Object.assign(player,{extendedMags:!!extendedMags,shotChain:0,lastShotAt:-99,reloadTotal:0,shellTimer:0,reloadShells:0,reloadCue:0,recoilPitch:0,recoilYaw:0,bloom:0,sprintRecovery:0,sprinting:false});
 Object.defineProperties(player,{ammo:{enumerable:true,get(){return this.inventory[this.weapon].ammo;},set(n){this.inventory[this.weapon].ammo=n;}},reserve:{enumerable:true,get(){return this.inventory[this.weapon].reserve;},set(n){this.inventory[this.weapon].reserve=n;}}});
 const g={seed,difficulty:DIFFICULTIES[difficulty]?difficulty:'standard',practice,time:0,round:index+1,missionIndex:index,missionKills:0,missionSpawned:0,missionTime:0,phase:'ready',phaseTime:3,reinforcementTime:2,player,enemies:[],pickups:[],supplies:[],barrels:[],smokes:[],events:[],stats:{kills:0,headshots:0,shots:0,hits:0,damage:0,score:0,distance:0,healed:0,medkitsUsed:0,barrelKills:0},jumpHeld:false,triggerHeld:false,serial:0,results:[]};
 g.mapId=MAP.id;g.practiceArea=practiceArea;prepareMission(g);if(practice){g.phase='active';g.enemies=[];g.events=[];if(practiceArea==='foundry'&&MAP.id==='district')Object.assign(g.player,{x:-34,z:-10.5,y:0,yaw:0});}if(MAP.training)startTraining(g);if(MAP.combatTraining)startCombatTraining(g);if(runMode==='frontline'&&!practice)startFrontline(g,{daily,wave,day,seed:runSeed});if(runMode==='story'&&!practice)startStory(g,storyCheckpoint);return g;
}
function prepareMission(g){
 const m=currentMission(g),p=g.player;Object.assign(p,{...m.spawn,y:floorHeight(m.spawn.x,m.spawn.z),pitch:0,vx:0,vz:0,vy:0,hp:100,medkits:2,smokes:2,reload:0,healing:0,fire:0,switching:0,lean:0,peek:0,dash:0,dashCooldown:0,eye:RULES.eye,grounded:true,damageAgo:99,shotChain:0,lastShotAt:-99,reloadTotal:0,shellTimer:0,reloadShells:0,reloadCue:0,recoilPitch:0,recoilYaw:0,bloom:0,sprintRecovery:0,sprinting:false});
 for(const base of WEAPONS){const w=configuredWeapon(base.id,p.extendedMags);p.inventory[w.id]={ammo:w.magazine,reserve:w.reserve};}
 g.phase='ready';g.phaseTime=3;g.round=g.missionIndex+1;g.missionKills=0;g.missionSpawned=0;g.missionTime=0;g.reinforcementTime=2;g.nextAttackAt=g.time;g.missionStart={...g.stats};g.readyDistance=g.stats.distance;g.triggerHeld=false;g.triggerQueued=false;g.enemies=[];g.pickups=[];g.smokes=[];
 g.supplies=SUPPLIES.map(s=>({...s,used:false}));g.barrels=BARRELS.map((b,i)=>({...b,y:floorHeight(b.x,b.z),id:i,hp:60}));
 g.objectives=createObjectives();g.grenades=[];p.frags=2;p.throwCooldown=0;p.pumpCue=0;
 if(!g.practice)for(let n=0;n<m.cap;n++)spawnHostile(g,true);
 g.events.push({type:'missionStart',index:g.missionIndex});
}
function spawnHostile(g,initial=false){
 const m=currentMission(g),p=g.player;if(g.missionSpawned>=m.target)return false;
 const entries=g.story?(storyChapter(g.story.mapId||g.mapId)||STORY_CHAPTERS.district).stages[g.story.stage].entries:SPAWNS;
 const pool=entries.filter(s=>len(s,p)>18&&!blocked(s.x,s.z,.42)&&!g.enemies.some(e=>e.hp>0&&len(e,s)<3));
 const hidden=pool.filter(s=>!lineOfSight(eye(p),{x:s.x,y:floorHeight(s.x,s.z)+1.62,z:s.z}));
 const choices=hidden.length?hidden:pool.filter(s=>initial||len(s,p)>34);if(!choices.length)return false;
 choices.sort((a,b)=>(len(a,p)+len(a,m.focus)*.35)-(len(b,p)+len(b,m.focus)*.35));
 const spawn=choices[Math.min(choices.length-1,Math.floor(random(g)*Math.min(3,choices.length)))],n=g.missionSpawned++,slot=g.combat||g.frontline||g.story?n%m.cap:n;
 const bossWave=g.frontline?.wave&&g.frontline.waveNumber%5===0&&!g.frontline.bossSpawned;
 const role=bossWave?(g.frontline.bossSpawned=true,'juggernaut'):g.combat||g.frontline||g.story?m.roles[n%m.roles.length]:g.missionIndex>=3&&n%7===6?'breacher':g.missionIndex>=3&&n%5===4?'heavy':g.missionIndex>=2&&n%6===5?'grenadier':g.missionIndex>=2&&n%4===3?'marksman':n%3===1?'rusher':'rifleman';
 const hp={rifleman:100,rusher:90,marksman:100,heavy:200,grenadier:115,breacher:140,juggernaut:450}[role];
 const e={id:++g.serial,x:spawn.x,y:floorHeight(spawn.x,spawn.z),z:spawn.z,eye:1.62,hp,maxHp:hp,yaw:0,vx:0,vz:0,state:'patrol',role,alert:0,aim:0,cooldown:initial?.6+slot*.12:.65,deploy:initial?0:1.2,burst:0,shotTimer:0,strife:n%2?1:-1,lastAttackAt:-1,fireReady:false,decision:.3+slot*.2,path:[],pathTimer:0,flank:n%2?1:-1,hit:0,deadFor:0};
 const patrols=[...PATROLS].sort((a,b)=>len(a,spawn)-len(b,spawn));
 Object.assign(e,{lastSeen:null,contactAge:99,radio:0,tacticTime:0,tacticGoal:null,searchGoal:{...patrols[0]},patrolRoute:patrols.slice(0,3),patrolIndex:0,patrolWait:0,reposition:0,stepTravel:0,roundsFired:0,reloadTime:0,stagger:0,staggerCooldown:0,stance:0,aimPitch:0,reloadTotal:0});
 if(g.combat){e.lastSeen={x:p.x,z:p.z};e.contactAge=0;e.searchGoal={x:p.x,z:p.z};e.alert=.6;e.deploy=1.2;}
 if(g.frontline||g.story){e.searchGoal={...m.focus};e.patrolRoute=[{...m.focus}];e.deploy=initial?0:1.2;}
 e.yaw=Math.atan2(-(e.searchGoal.x-e.x),-(e.searchGoal.z-e.z));
 g.enemies.push(e);if(!initial)g.events.push({type:'reinforcement',id:e.id});return true;
}
function finishMission(g){
 if(g.practice||g.phase!=='active'||g.missionKills<currentMission(g).target||!g.objectives.extracted)return false;
 const base=g.missionStart,bonus=Math.max(100,Math.round(500-g.missionTime+g.player.hp*2));g.stats.score+=bonus;
 const result={index:g.missionIndex,kills:g.missionKills,seconds:g.missionTime,score:g.stats.score-base.score,shots:g.stats.shots-base.shots,hits:g.stats.hits-base.hits,headshots:g.stats.headshots-base.headshots,health:g.player.hp,objectives:g.objectives.index,extracted:true};
 g.results.push(result);g.phase=g.missionIndex===MISSIONS.length-1?'won':'missionComplete';Object.assign(g.player,{vx:0,vz:0,healing:0,reload:0,lean:0,peek:0,dash:0});g.events.push({type:'missionComplete',result,final:g.phase==='won'});return true;
}
export function advanceMission(g){if(g.phase!=='missionComplete')return false;g.missionIndex++;prepareMission(g);return true;}
export function switchWeapon(g,id){if(g.training?.active){g.events.push({type:'notice',message:'TIMED DRILL · finish or stop with T before switching guns'});return false;}const p=g.player,w=WEAPONS.find(w=>w.id===id);if(!w||w.id===p.weapon||!['ready','countdown','active'].includes(g.phase))return false;cancelHeal(g);p.reload=0;p.reloadShells=0;p.pumpCue=0;p.shotChain=0;p.lastShotAt=-99;p.recoilPitch=p.recoilYaw=p.bloom=0;g.triggerQueued=false;p.weapon=w.id;p.switching=.25;p.fire=Math.max(p.fire,.25);g.events.push({type:'weapon',weapon:w.id});return true;}
function replenishAmmo(p,mags){for(const base of WEAPONS){const w=configuredWeapon(base.id,p.extendedMags),ammo=p.inventory[w.id];ammo.reserve=Math.min(w.maxReserve,ammo.reserve+w.magazine*mags);}}
function ammoFull(p){return WEAPONS.every(w=>p.inventory[w.id].reserve>=w.maxReserve);}

export function cancelHeal(g,reason='Healing cancelled'){if(!g.player.healing)return false;g.player.healing=0;g.events.push({type:'healCancel',reason});return true;}
export function heal(g){const p=g.player;if(!canFight(g))return false;if(p.healing)return cancelHeal(g);if(!['active','ready','countdown'].includes(g.phase))return false;if(p.hp>=100||p.medkits<=0){g.events.push({type:'notice',message:p.hp>=100?'HEALTH IS FULL':'NO MEDKITS · FIND A FIELD CACHE'});return false;}p.reload=0;p.healing=RULES.healTime;g.events.push({type:'healStart'});return true;}
export function reload(g){const p=g.player,w=currentWeapon(g);if(g.phase!=='active'||p.reload>0||p.switching>0||p.ammo>=w.magazine||p.reserve<=0)return false;cancelHeal(g);p.reloadShells=w.shellTime?Math.min(w.magazine-p.ammo,p.reserve):0;p.shellTimer=w.shellTime?w.reloadStart+w.shellTime:0;p.reloadTotal=w.shellTime?w.reloadStart+p.reloadShells*w.shellTime+w.reloadEnd:w.reload;p.reload=p.reloadTotal;p.reloadCue=0;g.events.push({type:'reload',weapon:w.id});return true;}
export function dash(g,input={}){const p=g.player;if(g.phase!=='active'||!canFight(g)||p.dashCooldown>0)return false;cancelHeal(g);let f=input.forward??1,s=input.strafe??0;if(f===0&&s===0)f=1;const n=Math.hypot(f,s),a=direction(p.yaw);p.dashVX=(a.x*f+Math.cos(p.yaw)*s)/n*RULES.dashSpeed;p.dashVZ=(a.z*f-Math.sin(p.yaw)*s)/n*RULES.dashSpeed;p.dash=RULES.dashTime;p.dashCooldown=RULES.dashCooldown;g.events.push({type:'dash'});return true;}
export function nearbySupply(g){return g.supplies.find(s=>!s.used&&Math.hypot(s.x-g.player.x,s.z-g.player.z,(s.y||0)-g.player.y)<2.6&&lineOfSight(eye(g.player),{x:s.x,y:(s.y||0)+.8,z:s.z}))||null;}
export function resupply(g){const s=nearbySupply(g),p=g.player;if(!s||!['active','ready','countdown'].includes(g.phase))return false;if(p.medkits>=3&&ammoFull(p)&&p.smokes>=2&&p.frags>=2){g.events.push({type:'notice',message:'SUPPLIES ALREADY FULL'});return false;}s.used=true;if(g.combat||g.frontline)s.cooldown=g.frontline?FRONTLINE_LIMITS.cache:COMBAT_LIMITS.cache;p.medkits=Math.min(3,p.medkits+1);replenishAmmo(p,2);p.smokes=Math.min(2,p.smokes+1);p.frags=Math.min(2,p.frags+1);g.events.push({type:'resupply',name:s.name});return true;}
export function throwSmoke(g){
 const p=g.player;if(g.phase!=='active'||!canFight(g))return false;if(g.training?.active){g.events.push({type:'notice',message:'TIMED DRILL · bullets only. T opens practice settings.'});return false;}if(g.training&&g.smokes.length>=3){g.events.push({type:'notice',message:'THREE CLOUDS ACTIVE · wait for smoke to clear'});return false;}
 if(p.smokes<=0){g.events.push({type:'notice',message:'NO SMOKE · RESUPPLY AT A FIELD CACHE'});return false;}
 cancelHeal(g);p.smokes--;
 const o=eye(p),d=direction(p.yaw,p.pitch),hit=worldImpact(o,d,14);
 // Never force a minimum throw past a nearby wall. Looking down gives a short drop.
 const distance=hit?Math.max(0,hit.distance-.35):14;
 const x=clamp(o.x+d.x*distance,ARENA.x0+.4,ARENA.x1-.4),z=clamp(o.z+d.z*distance,ARENA.z0+.4,ARENA.z1-.4);
 const start={x,y:Math.max(.02,o.y+d.y*distance),z};
 const landing=worldImpact(start,{x:0,y:-1,z:0},Math.max(30,start.y+1));
 const y=landing?.point.y??floorHeight(x,z);
 g.smokes.push({id:++g.serial,x,z,y,age:0,life:RULES.smokeTime});
 g.events.push({type:'smoke',x,y:y+1,z});return true;
}
export function nearbyObjective(g){const goal=objectiveGoal(g);return goal&&goal.stage==='field'&&goal.kind!=='hold'&&objectiveInRange(g,goal)&&lineOfSight(eye(g.player),{x:goal.x,y:(goal.y||0)+.9,z:goal.z})?goal:null;}
export function throwFrag(g){
 if(g.training?.active){g.events.push({type:'notice',message:'TIMED DRILL · bullets only. T opens practice settings.'});return false;}
 const p=g.player;if(g.phase!=='active'||!canFight(g)||p.frags<=0||p.throwCooldown>0||p.switching>0)return false;
 cancelHeal(g);p.reload=0;p.frags--;p.throwCooldown=.75;p.fire=Math.max(p.fire,.45);
 const o=eye(p),d=direction(p.yaw,clamp(p.pitch+.18,-.7,1.1)),offset=Math.max(0,Math.min(.45,worldDistance(o,d,.6)-.16));
 const b={id:++g.serial,x:o.x+d.x*offset,y:o.y+d.y*offset,z:o.z+d.z*offset,vx:d.x*15,vy:d.y*15+2.5,vz:d.z*15,fuse:2.4,bounces:0};
 g.grenades.push(b);g.events.push({type:'fragThrow'});return true;
}
export function explodeFrag(g,b){
 trainingBlast(g,b);const origin={x:b.x,y:b.y+.12,z:b.z};g.events.push({type:'explosion',...origin});
 if(!b.fromEnemy)for(const e of g.enemies){const d=Math.hypot(e.x-b.x,e.z-b.z,e.y+.8-b.y);if(e.hp<=0||d>=FRAG.radius||!lineOfSight(origin,{x:e.x,y:e.y+1,z:e.z}))continue;const damage=fragDamage(d);e.hp-=damage;e.hit=.25;e.lastSeen={x:g.player.x,z:g.player.z};e.contactAge=0;e.alert=1;e.stagger=.4;e.aim=0;e.burst=0;g.events.push({type:'hit',head:false,armored:e.role==='heavy',damage,x:e.x,y:e.y+1,z:e.z});if(e.hp<=0)kill(g,e,false);}
 const p=g.player,d=Math.hypot(p.x-b.x,p.z-b.z,p.y+.8-b.y);if(d<FRAG.radius&&lineOfSight(origin,eye(p)))damagePlayer(g,fragDamage(d,true),b);
 for(const barrel of g.barrels)if(barrel.hp>0&&len(barrel,b)<5&&lineOfSight(origin,{x:barrel.x,y:barrel.y+.7,z:barrel.z}))detonate(g,barrel);
}
function updateGrenades(g,dt){
 for(const b of g.grenades){
  b.fuse-=dt;b.vy-=18*dt;const speed=Math.hypot(b.vx,b.vy,b.vz),dir={x:b.vx/speed,y:b.vy/speed,z:b.vz/speed},travel=speed*dt;
  const hit=worldImpact(b,dir,travel+.13);
  if(hit){const n=hit.normal,dot=b.vx*n.x+b.vy*n.y+b.vz*n.z;Object.assign(b,{x:hit.point.x+n.x*.14,y:hit.point.y+n.y*.14,z:hit.point.z+n.z*.14});b.vx=(b.vx-1.48*dot*n.x)*.77;b.vy=(b.vy-1.48*dot*n.y)*.77;b.vz=(b.vz-1.48*dot*n.z)*.77;if(speed>2&&b.bounces++<5)g.events.push({type:'fragBounce',x:b.x,y:b.y,z:b.z});}
  else{b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;}
  if(b.fuse<=0)explodeFrag(g,b);
 }
 g.grenades=g.grenades.filter(b=>b.fuse>0);
}
function kill(g,e,head){if(e.state==='dead')return;if(e.trainingTarget){trainingTargetDown(g,e,head);return;}e.hp=0;e.state='dead';e.aim=0;g.stats.kills++;recordCombatKill(g);if(!g.practice&&!g.frontline&&!g.story)g.missionKills++;if(head)g.stats.headshots++;const score=recordFrontlineKill(g,e.role==='juggernaut'?500:head?150:100);g.stats.score+=score;g.events.push({type:'kill',id:e.id,role:e.role,head,score,x:e.x,y:e.y+1,z:e.z});g.pickups.push({id:e.id,x:e.x,y:e.y,z:e.z,type:e.role==='juggernaut'||g.stats.kills%2===0?'medkit':'ammo',active:true,createdAt:g.time});if(e.role==='juggernaut')g.pickups.push({id:e.id+0.5,x:e.x+.6,y:e.y,z:e.z,type:'ammo',active:true,createdAt:g.time});if((g.combat||g.frontline)&&g.pickups.length>COMBAT_LIMITS.pickups)g.pickups.splice(0,g.pickups.length-COMBAT_LIMITS.pickups);}
export function damagePlayer(g,amount,source){if(g.training||!canFight(g)||g.combat?.protection>0)return;if(!(amount>0))return;const p=g.player;if(['won','lost','missionComplete','trainingComplete','frontlineComplete','storyComplete'].includes(g.phase))return;cancelHeal(g,'Hit taken · healing interrupted');p.hp=Math.max(0,p.hp-amount);p.damageAgo=0;g.stats.damage+=amount;g.events.push({type:'damage',x:source.x,z:source.z,amount});if(p.hp===0){if(g.story)finishStory(g,'defeated');else if(g.frontline)finishFrontline(g,'defeated');else if(g.combat)downCombatPlayer(g);else{g.phase='lost';g.events.push({type:'lost'});}}}
function detonate(g,b){if(b.hp<0)return;b.hp=-1;const origin={x:b.x,y:b.y+.7,z:b.z};g.events.push({type:'explosion',...origin});for(const e of g.enemies){const d=Math.hypot(e.x-b.x,e.z-b.z,e.y-b.y);if(e.hp<=0||d>=7||!lineOfSight(origin,{x:e.x,y:e.y+1,z:e.z}))continue;e.hp-=Math.round(150*(1-d/7));e.hit=.2;e.alert=1;if(e.hp<=0){kill(g,e,false);g.stats.barrelKills++;}}
 const p=g.player,d=Math.hypot(p.x-b.x,p.z-b.z,p.y-b.y);if(d<7&&lineOfSight(origin,eye(p)))damagePlayer(g,Math.round(90*(1-d/7)),b);for(const other of g.barrels)if(other.hp>0&&len(b,other)<4&&lineOfSight(origin,{x:other.x,y:other.y+.7,z:other.z}))detonate(g,other);
}
export function shoot(g,{ads=false,moving=false,perfect=false}={}){
 const p=g.player,w=currentWeapon(g);if(!trainingCanShoot(g)||!canFight(g)||g.phase!=='active'||p.fire>0||p.switching>0||p.sprintRecovery>0)return null;
 if(p.reload>0){if(w.shellTime&&p.ammo>0){p.reload=0;p.reloadShells=0;p.fire=.08;g.events.push({type:'reloadCancel'});}return null;}
 cancelHeal(g);if(p.ammo<=0){reload(g);return null;}if(!g.training?.infiniteAmmo)p.ammo--;p.fire=w.interval;g.stats.shots++;if(g.time-p.lastShotAt>.32)p.shotChain=0;const kick=recoilKick(w,p.shotChain++,ads,p.crouching);p.lastShotAt=g.time;if(w.id==='shotgun')p.pumpCue=.16;
 // Nearby opponents investigate an approximate gunshot location, even out of sight.
 for(const e of g.enemies)if(e.hp>0&&len(e,p)<(w.id==='sidearm'?12:34)){e.lastSeen={x:Math.round(p.x/3)*3,z:Math.round(p.z/3)*3};e.contactAge=0;e.alert=Math.max(e.alert||0,.55);}
 const origin=eye(p),spread=perfect?0:((ads?w.adsSpread:w.spread)+(moving?w.moveSpread*(ads?.4:1):0)+(p.bloom||0)*handlingFor(w).bloom)*(p.crouching?.82:1),hits=[];let connected=false,representative=null,totalDamage=0,headHit=false,hitDistance=0;
 const pelletRotation=w.pellets>1?random(g)*Math.PI*2:0;
 for(let n=0;n<w.pellets;n++){
  const angle=w.pellets>1?pelletRotation+n*2.399963:random(g)*Math.PI*2,radius=w.pellets>1?Math.sqrt((n+.3)/w.pellets)*spread:Math.sqrt(random(g))*spread,dy=w.pellets>1?Math.sin(angle)*radius:(random(g)-.5)*spread*2,dx=w.pellets>1?Math.cos(angle)*radius:(random(g)-.5)*spread*2;
  const d=direction(p.yaw+dx+(perfect?0:p.recoilYaw||0),p.pitch+dy+(perfect?0:p.recoilPitch||0)),hit=traceShot(g,origin,d);hits.push(hit);representative??=hit;
  const falloff=clamp(1-Math.max(0,hit.distance-w.falloff)/(w.falloff*2),w.minDamage,1);
  if(hit.enemy){connected=true;if(!representative.enemy)representative=hit;const damage=playerBulletDamage(w,hit.head,hit.distance,hit.enemy.role);totalDamage+=damage;headHit||=hit.head;hitDistance=hit.distance;hit.enemy.hp-=damage;hit.enemy.hit=.16;hit.enemy.alert=1;hit.enemy.reposition=1;hit.enemy.lastSeen={x:p.x,z:p.z};hit.enemy.contactAge=0;if(!(hit.enemy.staggerCooldown>0)){hit.enemy.stagger=stoppingTime(w,hit.enemy.role);hit.enemy.staggerCooldown=2;hit.enemy.aim=0;hit.enemy.burst=0;}g.events.push({type:'hit',head:hit.head,armored:hit.enemy.role==='heavy',damage:Math.round(damage),...hit.point});if(hit.enemy.hp<=0)kill(g,hit.enemy,hit.head);}
  if(hit.barrel){hit.barrel.hp-=w.damage*falloff;if(hit.barrel.hp<=0){hit.barrel.hp=0;detonate(g,hit.barrel);}}
 }
 recordTrainingShot(g,connected,totalDamage,headHit,hitDistance);if(connected)g.stats.hits++;p.recoilPitch=clamp((p.recoilPitch||0)+kick.pitch,0,.11);p.recoilYaw=clamp((p.recoilYaw||0)+kick.yaw,-.035,.035);p.bloom=Math.min(1,(p.bloom||0)+.14);g.events.push({type:'shot',weapon:w.id,origin,point:representative.point,points:hits.map(h=>h.point),impacts:hits.map(h=>h.surface).filter(Boolean),kick,hit:connected,damage:Math.round(totalDamage),headHit});return representative;
}
function blocked(x,z,r=.35){if(x<ARENA.x0+r||x>ARENA.x1-r||z<ARENA.z0+r||z>ARENA.z1-r)return true;const y=floorHeight(x,z);return SOLIDS.some(b=>y<b.y1-.03&&y+1.8>b.y0&&overlapsSolid(b,x,z,r));}
// Routes use the inside of ramps. Edge nodes can cut diagonally across a raised
// side before a character has actually reached the slope.
function rampEdge(x,z){return RAMPS.some(r=>{if(x<r.x0||x>r.x1||z<r.z0||z>r.z1||floorHeight(x,z)<.01)return false;const axis=r.axis==='x'?'z':'x',v=axis==='x'?x:z;return v-r[axis+'0']<.45||r[axis+'1']-v<.45;});}
const NODES=new Map();for(let z=ARENA.z0+1;z<ARENA.z1;z++)for(let x=ARENA.x0+1;x<ARENA.x1;x++)if(!blocked(x,z,.40)&&!rampEdge(x,z))NODES.set(`${x},${z}`,{x,z,y:floorHeight(x,z)});
function nearestNode(p){const ground=floorHeight(p.x,p.z),sameLevel=n=>n&&Math.abs(n.y-ground)<=.42;let n=NODES.get(`${Math.round(p.x)},${Math.round(p.z)}`);if(sameLevel(n))return n;let best=null,d=Infinity;for(let r=1;r<=5;r++){for(let z=Math.round(p.z)-r;z<=Math.round(p.z)+r;z++)for(let x=Math.round(p.x)-r;x<=Math.round(p.x)+r;x++){n=NODES.get(`${x},${z}`);if(sameLevel(n)){const s=(n.x-p.x)**2+(n.z-p.z)**2;if(s<d){best=n;d=s;}}}if(best)return best;}for(const v of NODES.values()){const s=(v.x-p.x)**2+(v.z-p.z)**2;if(s<d){d=s;best=v;}}return best;}
class Heap{constructor(){this.a=[];}push(v){const a=this.a;let i=a.length;a.push(v);while(i){const p=(i-1)>>1;if(a[p].f<=v.f)break;a[i]=a[p];i=p;}a[i]=v;}pop(){const a=this.a,first=a[0],v=a.pop();if(a.length){let i=0;while(i*2+1<a.length){let c=i*2+1;if(c+1<a.length&&a[c+1].f<a[c].f)c++;if(a[c].f>=v.f)break;a[i]=a[c];i=c;}a[i]=v;}return first;}}
export function findPath(from,to,{maxVisited=Infinity,maxSteps=Infinity}={}){let visited=0;const a=nearestNode(from),b=nearestNode(to);if(!a||!b)return[];const key=p=>`${p.x},${p.z}`,start=key(a),goal=key(b),open=new Heap(),cost=new Map([[start,0]]),came=new Map([[start,null]]);open.push({n:a,g:0,f:0});while(open.a.length&&visited++<maxVisited){const {n,g}=open.pop(),k=key(n);if(g!==cost.get(k))continue;if(k===goal)break;if(g>=maxSteps)continue;for(const [dx,dz]of [[0,1],[1,0],[0,-1],[-1,0]]){const nk=`${n.x+dx},${n.z+dz}`,v=NODES.get(nk);if(!v||Math.abs(n.y-v.y)>.4)continue;const ng=g+1;if(ng>=(cost.get(nk)??Infinity))continue;cost.set(nk,ng);came.set(nk,k);open.push({n:v,g:ng,f:ng+Math.abs(v.x-b.x)+Math.abs(v.z-b.z)});}}
 if(!came.has(goal))return[];const path=[];let k=goal;while(k!==start){path.push(NODES.get(k));k=came.get(k);}path.reverse();if(len(from,a)>.18)path.unshift(a);return path;}
function supportHeight(x,z){return Math.max(floorHeight(x,z),floorHeight(x-.18,z),floorHeight(x+.18,z),floorHeight(x,z-.18),floorHeight(x,z+.18));}
function moveBody(p,dx,dz,r){const moveAxis=(axis,delta)=>{const old=p[axis],oldY=p.y;p[axis]+=delta;p.x=clamp(p.x,ARENA.x0+r,ARENA.x1-r);p.z=clamp(p.z,ARENA.z0+r,ARENA.z1-r);const floor=supportHeight(p.x,p.z);if(floor>p.y+.42){p[axis]=old;return;}if(p.grounded!==false&&floor>p.y)p.y=floor;for(const b of SOLIDS){if(p.y>=b.y1-(b.terrain?.42:.03)||p.y+(p.eye||1.64)+.16<=b.y0)continue;if(overlapsSolid(b,p.x,p.z,r)){if(b.planes){const end=p[axis];let lo=0,hi=1;for(let i=0;i<12;i++){const t=(lo+hi)/2,x=axis==='x'?old+(end-old)*t:p.x,z=axis==='z'?old+(end-old)*t:p.z;if(overlapsSolid(b,x,z,r))hi=t;else lo=t;}p[axis]=old+(end-old)*lo;}else if(axis==='x')p.x=delta>0?b.x0-r:b.x1+r;else p.z=delta>0?b.z0-r:b.z1+r;p.y=oldY;}}};if(dx)moveAxis('x',dx);if(dz)moveAxis('z',dz);}
function updatePlayer(g,input,dt){const p=g.player;p.fire=Math.max(0,p.fire-dt);p.switching=Math.max(0,p.switching-dt);p.dashCooldown=Math.max(0,p.dashCooldown-dt);p.throwCooldown=Math.max(0,p.throwCooldown-dt);p.damageAgo+=dt;settleWeapon(p,currentWeapon(g),g.time,dt);if(p.pumpCue>0){p.pumpCue=Math.max(0,p.pumpCue-dt);if(!p.pumpCue&&p.weapon==='shotgun'&&!p.reload)g.events.push({type:'shotgunPump'});}
 if(p.healing&&(input.shoot||input.sprint||input.jump||p.dash>0))cancelHeal(g,'Action interrupted healing');
 if(p.healing){p.healing=Math.max(0,p.healing-dt);if(!p.healing){const amount=Math.min(RULES.healAmount,100-p.hp);p.hp+=amount;p.medkits--;g.stats.healed+=amount;g.stats.medkitsUsed++;g.events.push({type:'healed',amount});}}
 if(p.reload>0){const w=currentWeapon(g);p.reload=Math.max(0,p.reload-dt);
  if(w.shellTime){p.shellTimer-=dt;if(p.shellTimer<=1e-8&&p.reloadShells>0){p.ammo++;p.reserve--;p.reloadShells--;p.shellTimer+=w.shellTime;g.events.push({type:'shellLoaded'});}}
  else if(p.reloadCue===0&&p.reload<p.reloadTotal*.4){p.reloadCue=1;g.events.push({type:'magInserted'});}
  if(!p.reload){if(!w.shellTime){const n=Math.min(w.magazine-p.ammo,p.reserve);p.ammo+=n;p.reserve-=n;}g.events.push({type:'loaded',weapon:w.id});}
 }
 p.ads=!!input.ads&&!p.healing&&!p.reload;p.crouching=!!input.crouch&&p.grounded;p.eye+=((p.crouching?RULES.crouchEye:RULES.eye)-p.eye)*Math.min(1,dt*14);
 const leanTarget=input.sprint||p.dash>0||p.healing?0:clamp(input.peek||0,-1,1);p.lean+=(leanTarget-p.lean)*(1-Math.exp(-dt*14));
 p.sprinting=!!input.sprint&&!input.shoot&&!input.ads&&!p.crouching&&!p.healing&&Math.hypot(input.forward||0,input.strafe||0)>0;
 p.sprintRecovery=p.sprinting?handlingFor(currentWeapon(g)).sprintOut:Math.max(0,(p.sprintRecovery||0)-dt);
 const speed=p.healing?2.1:p.crouching?RULES.crouchSpeed:input.sprint&&!p.ads&&!input.shoot?RULES.sprint:p.ads||Math.abs(p.lean)>.2?3.6:RULES.speed;
 let f=input.forward||0,s=input.strafe||0;const length=Math.max(1,Math.hypot(f,s));f/=length;s/=length;const v=direction(p.yaw);let vx=(v.x*f+Math.cos(p.yaw)*s)*speed,vz=(v.z*f-Math.sin(p.yaw)*s)*speed;
 if(p.dash>0){vx=p.dashVX;vz=p.dashVZ;p.dash=Math.max(0,p.dash-dt);}const bx=p.x,bz=p.z;moveBody(p,vx*dt,vz*dt,RULES.radius);p.vx=(p.x-bx)/dt;p.vz=(p.z-bz)/dt;g.stats.distance+=Math.hypot(p.x-bx,p.z-bz);
 const wasGrounded=p.grounded;
 if(input.jump&&!g.jumpHeld&&p.grounded){p.vy=RULES.jump;p.grounded=false;g.events.push({type:'jump'});}g.jumpHeld=!!input.jump;
 const prevY=p.y;p.vy-=RULES.gravity*dt;p.y+=p.vy*dt;let floor=supportHeight(p.x,p.z);for(const b of SOLIDS)if(overlapsSolid(b,p.x,p.z,.2)&&prevY>=b.y1-.04)floor=Math.max(floor,b.y1);if(p.y<=floor||(wasGrounded&&p.grounded&&p.vy<=0&&p.y-floor<=.65)){if(!p.grounded&&p.vy<-5)g.events.push({type:'land'});p.y=floor;p.vy=0;p.grounded=true;}else p.grounded=false;
 const amount=Math.abs(p.lean)*RULES.peekDistance,sign=Math.sign(p.lean),side={x:Math.cos(p.yaw)*sign,y:0,z:-Math.sin(p.yaw)*sign};p.peek=sign*Math.max(0,Math.min(amount,worldDistance({x:p.x,y:p.y+p.eye,z:p.z},side,amount+.12)-.12));
 const pressed=!!input.shoot&&!g.triggerHeld,semi=currentWeapon(g).mode==='SEMI';if(!input.shoot)g.triggerQueued=false;else if(semi&&pressed&&p.sprintRecovery>0)g.triggerQueued=true;
 if(input.shoot&&(!semi||pressed||g.triggerQueued&&!p.sprintRecovery)){if(shoot(g,{ads:p.ads,moving:Math.hypot(vx,vz)>1}))g.triggerQueued=false;}g.triggerHeld=!!input.shoot;
 for(const item of g.pickups){if(!item.active||Math.hypot(p.x-item.x,p.z-item.z,p.y-(item.y||0))>1.3)continue;if(item.type==='medkit'&&p.medkits>=3||item.type==='ammo'&&ammoFull(p))continue;if(item.type==='health'&&p.hp>=100)continue;item.active=false;if(item.type==='medkit')p.medkits++;else if(item.type==='health')p.hp=Math.min(100,p.hp+35);else replenishAmmo(p,1);g.events.push({type:'pickup',item:item.type});}
 if(p.damageAgo>=RULES.regenDelay&&p.hp>0&&p.hp<RULES.regenCap&&!p.healing){const amount=Math.min(RULES.regenCap-p.hp,dt*RULES.regenRate);p.hp+=amount;g.stats.healed+=amount;}
}
function enemyTarget(g,e){const p=g.player,origin={x:e.x,y:e.y+(e.eye||1.62)-.17,z:e.z},body={x:p.x,y:p.y+p.eye*.72,z:p.z},head=eye(p);
 // Vision cone: an unalerted enemy cannot see behind itself, so flanking and
 // the suppressed sidearm have a job. Engaged enemies track normally.
 const dx=p.x-e.x,dz=p.z-e.z,dist=Math.hypot(dx,dz),facing=dist<6||e.alert>=1||(e.contactAge??99)<2||(-Math.sin(e.yaw)*dx-Math.cos(e.yaw)*dz)/Math.max(.01,dist)>.42;
 if(!facing)return null;
 if(combatSight(g,origin,body))return body;if(combatSight(g,origin,head))return head;return null;}
export function enemyBulletDamage(g,e,distance=0){
 const profile=enemyProfile(e.role),base=profile.damage;
 const falloff=clamp(1-Math.max(0,distance-profile.falloff)/100,.65,1);
 return Math.max(1,Math.round(base*DIFFICULTIES[g.difficulty].damage*falloff));
}
function enemyFire(g,e,target){
 const p=g.player,profile=enemyProfile(e.role),forward=direction(e.yaw),origin={x:e.x+forward.x*profile.muzzle+Math.cos(e.yaw)*.18,y:e.y+(e.eye||1.62)-.39,z:e.z+forward.z*profile.muzzle-Math.sin(e.yaw)*.18};
 if(!lineOfSight({x:e.x,y:e.y+(e.eye||1.62)-.22,z:e.z},origin))return;
 const dx=target.x-origin.x,dy=target.y-origin.y,dz=target.z-origin.z,dist=Math.hypot(dx,dy,dz);
 const accuracy=.042*DIFFICULTIES[g.difficulty].accuracy*profile.accuracy*(1+Math.min(3,Math.hypot(e.vx,e.vz))*.18)/(1+g.missionIndex*.09);
 const yaw=Math.atan2(-dx,-dz)+(random(g)-.5)*accuracy*2,pitch=Math.atan2(dy,Math.hypot(dx,dz))+(random(g)-.5)*accuracy*1.4,dir=direction(yaw,pitch);
 const wall=worldDistance(origin,dir),hit=personHit(origin,dir,p,wall),didHit=hit.distance<wall,distance=didHit?hit.distance:Math.min(wall,dist+3),point={x:origin.x+dir.x*distance,y:origin.y+dir.y*distance,z:origin.z+dir.z*distance};
 e.roundsFired=(e.roundsFired||0)+1;g.events.push({type:'enemyShot',id:e.id,weapon:profile.weapon,origin,point,impact:!didHit&&wall<=dist+3?worldImpact(origin,dir,wall+.01):null});
 if(didHit)damagePlayer(g,enemyBulletDamage(g,e,dist),e);
}
function shareContact(g,e){
 for(const ally of g.enemies){
  if(ally===e||ally.hp<=0||len(ally,e)>22)continue;
  // Radio shares the observed location; it never follows a player behind cover.
  ally.lastSeen={x:Math.round(e.lastSeen.x/4)*4,z:Math.round(e.lastSeen.z/4)*4};ally.contactAge=0;ally.alert=Math.max(ally.alert,.55);
 }
 e.radio=1.25;
}
function chooseCombatPosition(g,e,contact,retreat=false){
 const d=Math.max(1,len(e,contact)),dx=(contact.x-e.x)/d,dz=(contact.z-e.z)/d;
 if(retreat){
  let best=null,score=Infinity;
  for(const c of COVER){
   if(Math.hypot(c.x-e.x,c.z-e.z)>11||c.h<1.6||(c.y||0)>e.y+.4)continue;
   for(const [x,z] of [[c.x-c.w/2-.85,c.z],[c.x+c.w/2+.85,c.z],[c.x,c.z-c.d/2-.85],[c.x,c.z+c.d/2+.85]]){
    if(blocked(x,z,.42)||Math.hypot(x-contact.x,z-contact.z)<7)continue;
    const point={x,z,y:floorHeight(x,z)+1.35};
    if(lineOfSight({x:contact.x,z:contact.z,y:e.y+1.4},point))continue;
    const cost=Math.hypot(x-e.x,z-e.z);if(cost<score){score=cost;best={x,z};}
   }
  }
  if(best)return best;
 }
 // Rushers swing wide; the other roles keep standoff distance and crossfire angles.
 const side=e.role==='rusher'?9:6,range=e.role==='marksman'?25:e.role==='heavy'?15:e.role==='rusher'?4:11;
 const wanted={x:clamp(contact.x-dx*range+dz*e.flank*side,ARENA.x0+1,ARENA.x1-1),z:clamp(contact.z-dz*range-dx*e.flank*side,ARENA.z0+1,ARENA.z1-1)};
 const node=nearestNode(wanted);return node?{x:node.x,z:node.z}:{...contact};
}
// Defensive decisions run before aiming and bursts. Perception is sampled and
// remembers only the last visible grenade position, never hidden player motion.
export function planGrenadeEscape(e,threat){
 const start=nearestNode(e);if(!start)return null;
 const key=n=>`${n.x},${n.z}`,queue=[{node:start,parent:-1,depth:0}],seen=new Set([key(start)]);
 let best=-1,bestScore=-Infinity,visited=0;
 // One bounded local flood replaces twelve independent A* searches per agent.
 for(let index=0;index<queue.length&&index<420;index++){
  const entry=queue[index],node=entry.node;visited++;
  const safe=len(node,threat),upperScore=safe+5-entry.depth*.28;
  if(entry.depth>=3&&safe>len(e,threat)+1.5&&upperScore>bestScore){
   const sheltered=!lineOfSight({x:threat.x,y:threat.y+.15,z:threat.z},{x:node.x,y:node.y+1,z:node.z});
   const score=safe+(sheltered?5:0)-entry.depth*.28;if(score>bestScore){bestScore=score;best=index;}
  }
  if(entry.depth>=11)continue;
  for(const [dx,dz]of [[0,1],[1,0],[0,-1],[-1,0]]){
   const id=`${node.x+dx},${node.z+dz}`,next=NODES.get(id);
   if(!next||seen.has(id)||Math.abs(node.y-next.y)>.4||queue.length>=420)continue;
   seen.add(id);queue.push({node:next,parent:index,depth:entry.depth+1});
  }
 }
 if(best<0)return null;
 const goal=queue[best].node,path=[];for(let index=best;queue[index].parent>=0;index=queue[index].parent)path.push(queue[index].node);
 return {goal:{x:goal.x,z:goal.z},path:path.reverse(),visited};
}
function beginEnemyReload(g,e){
 const profile=enemyProfile(e.role);e.reloadTotal=e.reloadTime=profile.reload;e.aim=e.burst=0;e.state='reloading';
 g.events.push({type:'enemyReload',id:e.id,x:e.x,y:e.y+1.2,z:e.z});
 if(!e.lastSeen)return;
 const goal=chooseCombatPosition(g,e,e.lastSeen,true);
 if(len(e,goal)>11||len(e,goal)<.8||lineOfSight({x:e.lastSeen.x,y:e.y+1.4,z:e.lastSeen.z},{x:goal.x,y:floorHeight(goal.x,goal.z)+1.3,z:goal.z}))return;
 const path=findPath(e,goal,{maxVisited:350,maxSteps:17});
 if(path.length){e.path=path;e.defendGoal=goal;e.defendUntil=g.time+e.reloadTime;e.defendKind='reloading';}
}
function strafeBurst(e,dt){
 const speed=e.role==='rusher'?1.0:e.role==='rifleman'?.55:0;if(!speed)return;
 const oldX=e.x,oldZ=e.z;moveBody(e,Math.cos(e.yaw)*e.strife*speed*dt,-Math.sin(e.yaw)*e.strife*speed*dt,.36);
 e.y=supportHeight(e.x,e.z);e.vx=(e.x-oldX)/dt;e.vz=(e.z-oldZ)/dt;
}
function moveDefensively(g,e,dt){
 if(g.time>=(e.senseAt||0)){
  e.senseAt=g.time+.12;
  const threat=g.grenades.find(b=>b.fuse>.18&&len(e,b)<10&&Math.abs(b.y-e.y)<5&&lineOfSight({x:e.x,y:e.y+1.45,z:e.z},{x:b.x,y:b.y+.12,z:b.z}));
  if(threat&&e.threatId!==threat.id){e.threatId=threat.id;e.threat={x:threat.x,y:threat.y,z:threat.z};e.reactAt=g.time+(e.role==='heavy'?.35:.22)*DIFFICULTIES[g.difficulty].reaction;e.dangerUntil=g.time+threat.fuse+.25;e.escapePicked=false;e.escapeReplanned=false;}
  else if(threat&&e.threat&&len(e.threat,threat)>2.5&&!e.escapeReplanned){Object.assign(e.threat,{x:threat.x,y:threat.y,z:threat.z});e.escapePicked=false;e.escapeReplanned=true;}
 }
 if(e.threat&&g.time>e.dangerUntil){e.threat=null;e.defendUntil=0;e.escapeReplanned=false;}
 if(e.threat&&g.time>=e.reactAt&&!e.escapePicked){
  e.escapePicked=true;const escape=planGrenadeEscape(e,e.threat);
  if(escape){e.defendGoal=escape.goal;e.path=escape.path;e.defendUntil=e.dangerUntil;e.defendKind='evading';e.burst=e.aim=0;}
 }
 if(!e.threat&&e.hp<e.maxHp*.45&&e.lastSeen&&g.time>=(e.retreatReadyAt||0)&&g.time>=(e.defendUntil||0)){
  e.retreatReadyAt=g.time+9;const goal=chooseCombatPosition(g,e,e.lastSeen,true),path=findPath(e,goal);
  if(len(e,goal)>1.5&&path.length&&path.length<18){e.defendGoal=goal;e.path=path;e.defendUntil=g.time+3.3;e.defendKind='retreating';e.burst=e.aim=0;}
 }
 if(!(e.defendUntil>g.time))return false;
 e.state=e.defendKind;e.burst=e.aim=0;e.cooldown=Math.max(e.cooldown,.35);
 // A defensive move can finish an already-started reload without extra shots.
 if(e.reloadTime>0){e.reloadTime=Math.max(0,e.reloadTime-dt);if(!e.reloadTime)e.roundsFired=0;}
 while(e.path.length&&len(e,e.path[0])<.28)e.path.shift();
 const next=e.path[0];if(next){
  const distance=Math.max(.01,len(e,next)),speed=e.defendKind==='reloading'?3.2:e.role==='heavy'?3.2:5.1,oldX=e.x,oldZ=e.z;
  moveBody(e,(next.x-e.x)/distance*speed*dt,(next.z-e.z)/distance*speed*dt,.36);e.y=supportHeight(e.x,e.z);e.vx=(e.x-oldX)/dt;e.vz=(e.z-oldZ)/dt;
  e.yaw=Math.atan2(-e.vx,-e.vz);
 }else if(e.defendKind==='retreating')e.defendUntil=Math.min(e.defendUntil,g.time+.45);
 e.stepTravel=(e.stepTravel||0)+Math.hypot(e.vx,e.vz)*dt;
 if(e.stepTravel>=1.55){e.stepTravel=0;g.events.push({type:'enemyStep',x:e.x,y:e.y+.12,z:e.z,surface:MAP.id==='quarry'?'sand':e.y>.3?'metal':'concrete',heavy:e.role==='heavy'});}
 return true;
}
function updateEnemies(g,dt){
 const p=g.player,tuning=DIFFICULTIES[g.difficulty];
 for(const e of g.enemies){
  e.fireReady=false;e.hit=Math.max(0,e.hit-dt);e.staggerCooldown=Math.max(0,(e.staggerCooldown||0)-dt);if(e.hp<=0){e.deadFor+=dt;continue;}if(g.phase!=='active'||!canFight(g))break;
  const profile=enemyProfile(e.role),reloadMoving=e.defendKind==='reloading'&&e.defendUntil>g.time&&e.path?.length;
  e.stance=(e.stance||0)+((e.reloadTime>0&&!reloadMoving?1:0)-(e.stance||0))*(1-Math.exp(-dt*10));e.eye=1.62-e.stance*.4;
  if(e.deploy>0){e.deploy=Math.max(0,e.deploy-dt);e.vx=e.vz=0;continue;}
  const distance=len(e,p),target=distance<profile.range?enemyTarget(g,e):null,canSee=!!target;
  if(target)e.aimPitch=Math.atan2(target.y-(e.y+e.eye-.39),Math.max(.1,distance));
  e.cooldown=Math.max(0,e.cooldown-dt);e.pathTimer-=dt;e.decision-=dt;e.radio=Math.max(0,(e.radio||0)-dt);e.contactAge=(e.contactAge??99)+dt;e.tacticTime=Math.max(0,(e.tacticTime||0)-dt);e.vx=e.vz=0;
  if(canSee){e.alert=Math.min(1,e.alert+dt*1.8/tuning.reaction);e.lastSeen={x:p.x,z:p.z};e.contactAge=0;if(!e.radio)shareContact(g,e);}
  else{e.alert=Math.max(0,e.alert-dt*.12);if(e.contactAge>10)e.lastSeen=null;}
  const contact=e.lastSeen||e.searchGoal||currentMission(g).focus;
  e.yaw=Math.atan2(-(contact.x-e.x),-(contact.z-e.z));
  if(e.stagger>0){e.stagger=Math.max(0,e.stagger-dt);e.state='staggered';e.aim=0;e.burst=0;e.cooldown=Math.max(e.cooldown,.15);continue;}
  if(moveDefensively(g,e,dt))continue;
  if(e.reloadTime>0){e.state='reloading';e.reloadTime=Math.max(0,e.reloadTime-dt);e.aim=0;if(!e.reloadTime){e.roundsFired=0;e.cooldown=Math.max(e.cooldown,.3);}continue;}
  if(e.burst>0){
   e.state='firing';e.shotTimer-=dt;if(canSee)strafeBurst(e,dt);
   if(!canSee){e.burst=0;e.cooldown=.2;}
   else if(e.shotTimer<=0){enemyFire(g,e,target);e.burst--;e.shotTimer=profile.interval;if(!e.burst){e.cooldown=Math.max(.4,profile.recovery-g.missionIndex*.035)*tuning.reaction+random(g)*.15;e.reposition=1;if(e.roundsFired>=profile.magazine)beginEnemyReload(g,e);}}
   continue;
  }
  // Rotate firing slots by last engagement, so an early array entry cannot
  // repeatedly jump the queue. Readiness from later agents is at most one tick old.
  if(e.role==='grenadier'&&canSee&&e.alert>=1&&distance>=9&&distance<=28&&g.time>=(e.grenadeAt??4)&&e.aim===0&&e.cooldown<=0){
   e.grenadeAt=g.time+(profile.grenadeCooldown||12);e.cooldown=Math.max(e.cooldown,1.1);
   const o={x:e.x,y:e.y+e.eye-.2,z:e.z},dx=p.x-o.x,dz=p.z-o.z,horiz=Math.max(1,Math.hypot(dx,dz)),speed=Math.min(18,Math.max(8,horiz*1.05));
   g.grenades.push({id:++g.serial,x:o.x,y:o.y,z:o.z,vx:dx/horiz*speed,vy:Math.max(4.5,horiz*.28+(p.y-o.y)*.5),vz:dz/horiz*speed,fuse:2.6,bounces:0,fromEnemy:true});
   g.events.push({type:'enemyGrenade',id:e.id,x:e.x,y:e.y+1.4,z:e.z});
  }
  e.fireReady=canSee&&e.alert>=1&&e.cooldown<=0&&e.aim===0;
  const attackers=g.enemies.filter(ally=>ally!==e&&ally.hp>0&&(ally.burst>0||ally.aim>0)).length;
  const hasPriority=!g.enemies.some(ally=>ally!==e&&ally.hp>0&&ally.fireReady&&((ally.lastAttackAt??-1)<(e.lastAttackAt??-1)||((ally.lastAttackAt??-1)===(e.lastAttackAt??-1)&&ally.id<e.id)));
  if(canSee&&e.alert>=1&&e.cooldown<=0&&(e.aim>0||hasPriority&&attackers<tuning.attackers&&g.time>=(g.nextAttackAt||0))){
   if(e.aim===0){g.nextAttackAt=g.time+tuning.attackSpacing;e.lastAttackAt=g.time;e.fireReady=false;}
   e.state='aiming';e.aim+=dt;
   const windup=Math.max(.35,profile.windup-g.missionIndex*.045)*tuning.reaction;
   if(e.aim>=windup){e.aim=0;e.burst=Math.min(profile.burst,profile.magazine-(e.roundsFired||0));e.shotTimer=0;}
   continue;
  }
  e.aim=0;
  if(e.lastSeen&&(e.reposition||!e.tacticTime)){
   const retreat=e.role!=='rusher'&&e.hp<e.maxHp*.65;
   e.tacticGoal=chooseCombatPosition(g,e,contact,retreat);e.tacticTime=retreat?2.2:2.8+random(g);e.pathTimer=0;e.reposition=0;
  }
  const flanking=e.lastSeen&&(e.role==='rusher'||e.id%3===0||e.hp<e.maxHp*.65||!canSee);
  const coveredPush=e.role==='rusher'&&e.lastSeen&&e.contactAge<3&&g.enemies.some(a=>a!==e&&a.hp>0&&len(a,e)<28&&(a.aim>0||a.burst>0));
  e.state=coveredPush?'pushing':flanking?'flanking':canSee?'hunting':'searching';
  if(canSee&&!flanking&&distance<34&&Math.abs(e.y-p.y)<.5){
   if(e.decision<=0){e.strife=random(g)>.5?1:-1;e.decision=.65+random(g)*1.2;}
   const desired=profile.preferred,away=distance<desired-4?-1:distance>desired+3?.7:0,n=Math.max(.1,distance);
   e.vx=(p.x-e.x)/n*away*2.7+(p.z-e.z)/n*e.strife*1.5;e.vz=(p.z-e.z)/n*away*2.7-(p.x-e.x)/n*e.strife*1.5;
  }else{
   if(!e.lastSeen&&e.patrolRoute?.length&&len(e,contact)<1.3){e.patrolWait=(e.patrolWait||0)+dt;if(e.patrolWait>1.2){e.patrolIndex=(e.patrolIndex+1)%e.patrolRoute.length;e.searchGoal={...e.patrolRoute[e.patrolIndex]};e.patrolWait=0;e.pathTimer=0;}else continue;}
   let goal=e.lastSeen?(e.tacticTime>0?e.tacticGoal:contact):e.searchGoal||contact;
   // Reaching an empty firing angle triggers a search of the last observed position.
   if(goal&&len(e,goal)<1&&!canSee)goal=contact;
   if(e.pathTimer<=0){e.path=findPath(e,goal||contact);e.pathTimer=.75+random(g)*.5;}
   while(e.path.length&&len(e,e.path[0])<.22)e.path.shift();
   if(e.path.length){const n=e.path[0],d=Math.max(.01,len(e,n)),speed=(e.role==='rusher'?(coveredPush?5.35:4.9):e.role==='heavy'?2.65:e.role==='marksman'?3.0:3.7)+g.missionIndex*.12;e.vx=(n.x-e.x)/d*speed;e.vz=(n.z-e.z)/d*speed;}
  }
  // Separation prevents a squad from standing inside one another at a corner.
  for(const ally of g.enemies){if(ally===e||ally.hp<=0)continue;const d=len(e,ally);if(d>.01&&d<.85){e.vx+=(e.x-ally.x)/d*(.85-d)*3;e.vz+=(e.z-ally.z)/d*(.85-d)*3;}}
  const oldX=e.x,oldZ=e.z;moveBody(e,e.vx*dt,e.vz*dt,.36);e.y=supportHeight(e.x,e.z);e.vx=(e.x-oldX)/dt;e.vz=(e.z-oldZ)/dt;
  e.stepTravel=(e.stepTravel||0)+Math.hypot(e.x-oldX,e.z-oldZ);if(e.stepTravel>=1.55){e.stepTravel%=1.55;g.events.push({type:'enemyStep',x:e.x,y:e.y+.12,z:e.z,surface:MAP.id==='quarry'?'sand':e.y>.3?'metal':'concrete',heavy:e.role==='heavy'});}
  const separation=len(e,p);if(separation<.85&&separation>.001)moveBody(e,(e.x-p.x)/separation*(.85-separation),(e.z-p.z)/separation*(.85-separation),.36);
 }
}
function tick(g,input,dt){
 if(['won','lost','missionComplete','trainingComplete','frontlineComplete','storyComplete'].includes(g.phase))return;
 for(const smoke of g.smokes){smoke.life=Math.max(0,smoke.life-dt);smoke.age=(smoke.age??SMOKE.bloom)+dt;}g.smokes=g.smokes.filter(s=>s.life>0);
 if(g.phase==='ready'){updatePlayer(g,{...input,shoot:false},dt);if(g.stats.distance-g.readyDistance>=1.5){g.phase='countdown';g.phaseTime=3;g.events.push({type:'ready'});}return;}
 if(g.phase==='countdown'){g.phaseTime=Math.max(0,g.phaseTime-dt);updatePlayer(g,{...input,shoot:false},dt);if(!g.phaseTime){g.phase='active';g.events.push({type:'fight',round:g.round});}return;}
 g.time+=dt;g.missionTime+=dt;if(g.combat?.state!=='respawning')updatePlayer(g,input,dt);updateGrenades(g,dt);if(g.training){updateTraining(g,dt);return;}if(g.combat){updateCombatTraining(g,dt,spawnHostile,updateEnemies);return;}if(g.frontline){updateFrontline(g,dt,spawnHostile,updateEnemies,lineOfSight);return;}if(g.story){updateStory(g,input,dt,spawnHostile,updateEnemies,lineOfSight);return;}if(g.phase!=='active')return;updateEnemies(g,dt);if(g.phase!=='active')return;updateObjectives(g,input,dt,lineOfSight);if(finishMission(g))return;
 if(!g.practice){g.enemies=g.enemies.filter(e=>e.hp>0||e.deadFor<5);g.reinforcementTime-=dt;const m=currentMission(g);if(g.reinforcementTime<=0&&g.enemies.filter(e=>e.hp>0).length<m.cap&&g.missionSpawned<m.target){spawnHostile(g);g.reinforcementTime=2.3-g.missionIndex*.25;}}
}
export function step(g,input={},delta=1/60){let left=Math.min(.1,Math.max(0,delta));while(left>1e-8){const dt=Math.min(left,1/120);tick(g,input,dt);left-=dt;}}
