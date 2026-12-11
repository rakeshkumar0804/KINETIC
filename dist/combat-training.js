import {WEAPONS,configuredWeapon} from './operations.js?v=30.1';
import {COMBAT_WORLD} from './world-combat.js?v=30.1';

export const COMBAT_PRESSURE=Object.freeze({recruit:6,standard:8,veteran:10});
export const COMBAT_LIMITS=Object.freeze({refill:30,cache:20,pickups:24,pickupLife:45,respawn:3,protection:3});
const ROLES=['rifleman','rusher','rifleman','marksman','rusher','heavy','rifleman','marksman'];
export const combatCanFight=g=>!g.combat||g.combat.state==='fighting';
export function formatCombatTime(seconds){const s=Math.max(0,Math.floor(seconds)),m=Math.floor(s/60),h=Math.floor(m/60);return(h?String(h).padStart(2,'0')+':':'')+String(m%60).padStart(2,'0')+':'+String(s%60).padStart(2,'0');}
export const nearCombatExit=g=>!!g.combat&&!g.combat.result&&g.combat.state!=='respawning'&&Math.hypot(g.player.x-COMBAT_WORLD.EXIT.x,g.player.z-COMBAT_WORLD.EXIT.z,g.player.y)<2.1;

function restore(g){
 const p=g.player;Object.assign(p,{hp:100,medkits:3,smokes:2,frags:2,reload:0,reloadTotal:0,reloadShells:0,shellTimer:0,healing:0,fire:0,switching:0,throwCooldown:0,pumpCue:0,damageAgo:99,recoilPitch:0,recoilYaw:0,bloom:0,shotChain:0,lastShotAt:-99});
 for(const base of WEAPONS){const w=configuredWeapon(base.id,p.extendedMags);p.inventory[w.id]={ammo:w.magazine,reserve:w.maxReserve};}
 g.supplies=COMBAT_WORLD.SUPPLIES.map(s=>({...s,used:false,cooldown:0}));g.pickups=[];g.grenades=[];g.smokes=[];g.triggerHeld=false;g.triggerQueued=false;
}
function resetPosition(g){Object.assign(g.player,{...COMBAT_WORLD.PLAYER_SPAWN,y:0,yaw:0,pitch:0,eye:1.64,grounded:true,vx:0,vz:0,vy:0,lean:0,peek:0,dash:0,dashCooldown:0,ads:false,crouching:false,sprinting:false,sprintRecovery:0});g.jumpHeld=false;}
export function startCombatTraining(g){
 if(g.mapId!=='combat')return false;
 g.practice=true;g.phase='active';g.missionIndex=0;g.missionKills=0;g.missionSpawned=0;g.missionTime=0;g.results=[];g.events=[];g.enemies=[];g.barrels=[];g.nextAttackAt=g.time+4;
 g.combat={state:'countdown',timer:4,elapsed:0,deaths:0,streak:0,bestStreak:0,refillCooldown:0,protection:0,reinforce:0,plan:{name:'Endless combat',target:Infinity,cap:COMBAT_PRESSURE[g.difficulty]||8,roles:ROLES,focus:{x:0,z:-5}},result:null};
 resetPosition(g);for(const key of Object.keys(g.stats))g.stats[key]=0;restore(g);return true;
}
// A knockout resets the encounter, never the session or its counters.
export function downCombatPlayer(g){
 const c=g.combat;if(!c||c.result||c.state!=='fighting')return false;
 c.deaths++;c.streak=0;c.state='respawning';c.timer=COMBAT_LIMITS.respawn;c.protection=0;
 Object.assign(g.player,{hp:0,vx:0,vz:0,vy:0,healing:0,reload:0,lean:0,peek:0,dash:0});g.triggerHeld=false;g.triggerQueued=false;g.enemies=[];g.grenades=[];g.smokes=[];g.pickups=[];
 g.events.push({type:'combatDown'});return true;
}
export function recordCombatKill(g){if(!g.combat)return;g.combat.streak++;g.combat.bestStreak=Math.max(g.combat.bestStreak,g.combat.streak);}
export function refillCombatTraining(g){
 const c=g.combat,p=g.player;if(!c||c.result||c.state!=='fighting')return false;
 if(c.refillCooldown>0){g.events.push({type:'notice',message:`FIELD REFILL READY IN ${Math.ceil(c.refillCooldown)}s`});return false;}
 if(p.medkits>=3&&p.smokes>=2&&p.frags>=2&&WEAPONS.every(w=>p.inventory[w.id].reserve>=w.maxReserve)){g.events.push({type:'notice',message:'SUPPLIES FULL · R TO RELOAD / H TO HEAL'});return false;}
 for(const w of WEAPONS)p.inventory[w.id].reserve=w.maxReserve;
 p.medkits=3;p.smokes=2;p.frags=2;c.refillCooldown=COMBAT_LIMITS.refill;
 g.events.push({type:'resupply',name:'FIELD REFILL'});return true;
}
// Only an explicit leave action ends an endless session.
export function finishCombatTraining(g){
 const c=g.combat;if(!c||c.result)return false;
 c.state='complete';c.timer=0;g.phase='trainingComplete';
 Object.assign(g.player,{vx:0,vz:0,healing:0,reload:0,lean:0,peek:0,dash:0});g.triggerHeld=false;g.triggerQueued=false;
 c.result={kills:g.stats.kills,deaths:c.deaths,bestStreak:c.bestStreak,headshots:g.stats.headshots,accuracy:g.stats.shots?Math.min(100,Math.round(g.stats.hits/g.stats.shots*100)):0,seconds:c.elapsed,damage:Math.round(g.stats.damage),difficulty:g.difficulty};
 g.events.push({type:'combatComplete',result:c.result});return true;
}
export function updateCombatTraining(g,dt,spawn,updateEnemies){
 const c=g.combat;if(!c||c.result||g.phase!=='active')return;
 c.elapsed+=dt;c.refillCooldown=Math.max(0,c.refillCooldown-dt);c.protection=Math.max(0,c.protection-dt);
 for(const s of g.supplies)if(s.used){s.cooldown=Math.max(0,(s.cooldown||0)-dt);if(!s.cooldown)s.used=false;}
 if(c.state==='countdown'||c.state==='respawning'){
  c.timer=Math.max(0,c.timer-dt);if(c.timer>0)return;
  const respawning=c.state==='respawning';if(respawning)resetPosition(g);
  restore(g);c.state='fighting';c.reinforce=.8;g.nextAttackAt=g.time+1;c.protection=respawning?COMBAT_LIMITS.protection:0;
  for(let i=0;i<c.plan.cap;i++)if(!spawn(g,true))break;
  g.events.push({type:respawning?'combatRespawn':'combatStart',cap:c.plan.cap});return;
 }
 updateEnemies(g,dt);if(c.state!=='fighting')return;
 // Bound long-session resources; active smoke and projectiles have their own lifetimes.
 g.enemies=g.enemies.filter(e=>e.hp>0||e.deadFor<3);
 g.pickups=g.pickups.filter(p=>p.active&&g.time-(p.createdAt??g.time)<COMBAT_LIMITS.pickupLife).slice(-COMBAT_LIMITS.pickups);
 c.reinforce-=dt;
 if(c.reinforce<=0&&g.enemies.filter(e=>e.hp>0).length<c.plan.cap)c.reinforce=spawn(g)?1.2:.8;
}
