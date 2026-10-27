import {WEAPONS,configuredWeapon} from './operations.js?v=22.1';
import {RANGE_LANES,GRENADE_RINGS,TRAINING_STATIONS} from './world-training.js?v=22.1';

export const TRAINING_DRILLS=[
 {id:'precision',name:'Precision lanes',tag:'10 / 25 / 50 M',description:'Check damage, aim for the head, and control your recoil. Targets reset after each elimination.'},
 {id:'tracking',name:'Moving targets',tag:'TRACK + CONTROL',description:'Follow three strafing targets. Practise short bursts while moving and peeking.'},
 {id:'reflex',name:'Reflex drill',tag:'30 SECOND CHALLENGE',description:'One target at a time. Destroy it before it drops. Real weapon damage; headshots reward precision.'},
 {id:'grenade',name:'Grenade yard',tag:'FRAG + SMOKE',description:'Land a frag inside the marked rings. Learn bounces, distance and smoke placement. B refills equipment.'}
];
export const RANGE_SPEEDS={steady:{label:'Steady',speed:1.4,window:3},regular:{label:'Regular',speed:2.6,window:2},quick:{label:'Quick',speed:4.1,window:1.25}};
const emptyStats=()=>({shots:0,hits:0,targets:0,headshots:0,damage:0,missed:0,reactionTotal:0});
export function rangeRecordKey(weapon,speed){return weapon+':'+speed;}
export function cleanRangeRecords(raw){const result={};if(!raw||typeof raw!=='object')return result;for(const w of WEAPONS)for(const speed of Object.keys(RANGE_SPEEDS)){const key=rangeRecordKey(w.id,speed),r=raw[key];if(r&&Number.isFinite(r.score)&&r.score>=0&&Number.isFinite(r.targets)&&r.targets>=0&&Number.isFinite(r.accuracy)&&r.accuracy>=0&&r.accuracy<=100)result[key]={score:Math.round(r.score),targets:Math.floor(r.targets),accuracy:Math.round(r.accuracy)};}return result;}
export function saveRangeRecord(records,result){const next=cleanRangeRecords(records);if(!result||!result.complete)return next;const key=rangeRecordKey(result.weapon,result.speed),old=next[key];if(!old||result.score>old.score||result.score===old.score&&result.accuracy>old.accuracy)next[key]={score:result.score,targets:result.targets,accuracy:result.accuracy};return next;}
export function refillTraining(g){if(!g.training)return false;const p=g.player;for(const base of WEAPONS){const w=configuredWeapon(base.id,p.extendedMags);p.inventory[w.id].ammo=w.magazine;p.inventory[w.id].reserve=w.maxReserve;}p.hp=100;p.frags=2;p.smokes=2;p.medkits=3;p.reload=p.reloadShells=p.pumpCue=p.healing=0;g.events.push({type:'notice',message:'RANGE REFILL · ALL WEAPONS / FRAGS / SMOKE'});return true;}
function target(id,x,z){return{id,trainingTarget:true,x,z,y:0,homeX:x,homeZ:z,yaw:Math.PI,eye:1.62,hp:100,maxHp:100,state:'range',role:'rifleman',hit:0,aim:0,burst:0,vx:0,vz:0,respawn:0,shownAt:0};}
function reveal(g,e){e.hp=100;e.state='range';e.hit=0;e.shownAt=g.time;e.respawn=0;}
function nextReflex(g){const t=g.training;g.seed=(Math.imul(g.seed,1664525)+1013904223)>>>0;const next=(t.lastTarget+1+g.seed%(g.enemies.length-1))%g.enemies.length;t.lastTarget=next;reveal(g,g.enemies[next]);t.window=RANGE_SPEEDS[t.speed].window;t.gap=0;}
export function startTraining(g,drill='precision',options={}){
 if(g.mapId!=='training')return false;
 const id=TRAINING_DRILLS.some(d=>d.id===drill)?drill:'precision',speed=RANGE_SPEEDS[options.speed]?options.speed:'regular';
 const lane=RANGE_LANES.find(l=>l.distance===Number(options.distance))||RANGE_LANES[0];
 g.practice=true;g.phase='active';g.enemies=[];g.pickups=[];g.smokes=[];g.grenades=[];g.events=[];g.triggerHeld=g.triggerQueued=false;
 g.training={drill:id,speed,distance:lane.distance,infiniteAmmo:options.infiniteAmmo!==false,stats:emptyStats(),elapsed:0,remaining:id==='reflex'?30:0,countdown:id==='reflex'?3:0,active:id==='reflex',complete:false,window:0,gap:0,lastTarget:0,lastHit:null,lastBlast:null,weapon:g.player.weapon,result:null};
 const spawn=id==='precision'?{x:lane.x,z:18}:id==='grenade'?{x:20,z:-7}:{x:19,z:18};
 Object.assign(g.player,{...spawn,y:0,yaw:0,pitch:0,vx:0,vz:0,vy:0,eye:1.64,grounded:true,fire:0,switching:0,lean:0,peek:0,recoilPitch:0,recoilYaw:0,bloom:0,shotChain:0,lastShotAt:-99,dash:0,dashCooldown:0,sprintRecovery:0,sprinting:false,throwCooldown:0});
 refillTraining(g);g.events=[];
 if(id==='precision')g.enemies=RANGE_LANES.map((l,i)=>target(10001+i,l.x,l.z));
 if(id==='tracking')g.enemies=[11,20,29].map((x,i)=>target(10001+i,x,5));
 if(id==='reflex'){g.enemies=[7,13,19,25,31].map((x,i)=>({...target(10001+i,x,5),hp:0,state:'dead'}));}
 return true;
}
export function trainingCanShoot(g){return !g.training||!(g.training.drill==='reflex'&&(g.training.countdown>0||g.training.complete));}
export function recordTrainingShot(g,connected,totalDamage,head,distance){const t=g.training;if(!t)return;t.stats.shots++;if(connected){t.stats.hits++;t.stats.damage+=totalDamage;t.lastHit={damage:Math.round(totalDamage),head,distance:Math.round(distance),at:g.time};}}
export function trainingTargetDown(g,e,head){const t=g.training;e.hp=0;e.state='dead';e.respawn=1.2;t.stats.targets++;if(head)t.stats.headshots++;if(t.drill==='reflex'){t.stats.reactionTotal+=Math.max(0,g.time-e.shownAt);t.gap=.22;}g.events.push({type:'trainingTarget',head});}
export function trainingBlast(g,position){const t=g.training;if(!t||t.drill!=='grenade')return;let best=null;for(const ring of GRENADE_RINGS){const distance=Math.hypot(position.x-ring.x,position.z-ring.z,Math.max(0,position.y-.3));if(!best||distance<best.distance)best={distance,label:ring.label};}t.lastBlast={...best,score:best.distance<=1.5?100:best.distance<=3?60:best.distance<=5?25:0};g.events.push({type:'notice',message:`FRAG · ${best.distance.toFixed(1)} M FROM ${best.label} RING · ${t.lastBlast.score} PTS`});}
export function nearbyTrainingStation(g){return g.training?TRAINING_STATIONS.find(s=>Math.hypot(s.x-g.player.x,s.z-g.player.z,g.player.y)<2.6)||null:null;}
export function updateTraining(g,dt){const t=g.training;if(!t)return;
 for(const e of g.enemies)e.hit=Math.max(0,e.hit-dt);
 if(t.drill==='reflex'){
  if(t.complete)return;
  if(t.countdown>0){t.countdown=Math.max(0,t.countdown-dt);if(!t.countdown)nextReflex(g);return;}
  t.remaining=Math.max(0,t.remaining-dt);t.elapsed+=dt;
  if(t.remaining<=1e-7){t.remaining=0;t.active=false;t.complete=true;for(const e of g.enemies){e.hp=0;e.state='dead';}
   t.result={...t.stats,score:t.stats.targets*100+t.stats.headshots*50,accuracy:t.stats.shots?Math.round(t.stats.hits/t.stats.shots*100):0,weapon:t.weapon,speed:t.speed,complete:true};g.events.push({type:'trainingComplete',result:t.result});return;}
  const live=g.enemies.find(e=>e.hp>0);
  if(live){t.window-=dt;if(t.window<=0){live.hp=0;live.state='dead';t.stats.missed++;t.gap=.22;}}
  else{t.gap-=dt;if(t.gap<=0)nextReflex(g);}
 }else{
  t.elapsed+=dt;for(const e of g.enemies){if(e.hp<=0){e.respawn-=dt;if(e.respawn<=0)reveal(g,e);}
   if(t.drill==='tracking'){const before=e.x;e.x=e.homeX+Math.sin(t.elapsed*RANGE_SPEEDS[t.speed].speed/3.1+e.id)*3.1;e.vx=(e.x-before)/dt;}
  }
 }
}
