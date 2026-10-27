import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step} from '../dist/engine.js';
import {ENEMY_PROFILES} from '../dist/enemy-profiles.js';

// A fixed clear firing lane isolates weapon cadence and slot fairness from routing.
function firingLane(difficulty='recruit',count=6){
 const g=createGame({difficulty,seed:12});g.practice=true;g.phase='active';g.events=[];
 Object.assign(g.player,{x:40,z:46});const base=g.enemies[0];
 g.enemies=Array.from({length:count},(_,i)=>({...base,id:i+1,x:35+i*2,z:31,y:0,role:'rifleman',hp:100,maxHp:100,deploy:0,alert:1,cooldown:0,aim:0,burst:0,path:[],lastSeen:null}));return g;
}
const maxGap=times=>Math.max(0,...times.slice(1).map((t,i)=>t-times[i]));
test('Every exposed rifleman participates with short gaps, including the last agent in the squad',()=>{
 for(const difficulty of ['recruit','standard','veteran']){
  const g=firingLane(difficulty),shots=Array.from({length:6},()=>[]);let peak=0,reloads=0;
  for(let i=0;i<120*30;i++){
   g.player.hp=100; // Keep the controlled target alive for the entire measurement.
   for(let n=0;n<g.enemies.length;n++)Object.assign(g.enemies[n],{x:35+n*2,z:31,y:0});
   step(g,{},1/120);peak=Math.max(peak,g.enemies.filter(e=>e.aim>0||e.burst>0).length);
   for(const event of g.events){if(event.type==='enemyShot')shots[event.id-1].push(g.time);if(event.type==='enemyReload')reloads++;}g.events=[];
  }
  assert.ok(shots.every(s=>s.length>=28),`${difficulty}: no idle or starved agents: ${shots.map(s=>s.length)}`);
  assert.ok(shots.every(s=>s[0]<4),`${difficulty}: the full squad joins promptly`);
  assert.ok(Math.max(...shots.map(maxGap))<4,`${difficulty}: repeat attacks do not stall for ten seconds`);
  assert.ok(Math.max(...shots.map(s=>s.length))-Math.min(...shots.map(s=>s.length))<=8,`${difficulty}: slots rotate fairly`);
  assert.equal(peak,{recruit:2,standard:3,veteran:4}[difficulty]);assert.ok(reloads>=6,'all guns retain reload breaks');
 }
});
test('A partial magazine limits the next burst and the agent resumes after a real reload',()=>{
 for(const [role,profile]of Object.entries(ENEMY_PROFILES)){
  const g=firingLane('standard',1),e=g.enemies[0];e.role=role;e.roundsFired=profile.magazine-1;let beforeReload=0,reloaded=false,resumed=false;
  for(let i=0;i<120*8;i++){
   g.player.hp=100;Object.assign(e,{x:40,z:31,y:0});step(g,{},1/120);
   assert.ok(e.roundsFired<=profile.magazine,`${role}: no extra rounds`);
   for(const event of g.events){if(event.type==='enemyShot'){if(!reloaded)beforeReload++;else resumed=true;}if(event.type==='enemyReload')reloaded=true;}g.events=[];
  }
  assert.equal(beforeReload,1,role);assert.ok(reloaded&&resumed,role+' reloads and re-engages');
 }
});
