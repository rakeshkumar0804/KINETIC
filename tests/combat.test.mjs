import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step,combatSight,eye,worldDistance} from '../dist/engine.js';

const advance=(g,seconds)=>{for(let t=0;t<seconds;t+=1/120)step(g,{},1/120);};
function encounter(difficulty='standard'){
 const g=createGame({seed:12,difficulty});g.practice=true;g.phase='active';g.events=[];
 Object.assign(g.player,{x:40,z:45});g.enemies=g.enemies.slice(0,1);
 Object.assign(g.enemies[0],{x:40,z:30,y:0,cooldown:0,alert:0,yaw:Math.PI});return g;
}
test('An exposed player faces telegraphed bursts; difficulty changes the danger',()=>{
 const results=[];
 for(const difficulty of ['recruit','standard','veteran']){
  const g=encounter(difficulty);let firstShot=null,warned=false;
  for(let i=0;i<120*90&&g.phase==='active';i++){
   step(g,{},1/120);if(g.enemies[0].state==='aiming')warned=true;
   if(firstShot===null&&g.events.some(e=>e.type==='enemyShot')){firstShot=g.time;assert.ok(warned,'a visible aiming warning precedes the shot');}
   g.events=[];
  }
  if(difficulty!=='recruit')assert.equal(g.phase,'lost');else assert.ok(g.stats.damage>0);
  assert.ok(firstShot<2.5);results.push({firstShot,death:g.time});
 }
 assert.ok(results[0].firstShot>results[1].firstShot&&results[1].firstShot>results[2].firstShot);
 assert.ok(results[0].death>results[1].death&&results[1].death>results[2].death);
});
test('A spotter shares the last seen position with a nearby squadmate without tracking through walls',()=>{
 const g=encounter();Object.assign(g.player,{x:-16,z:33});const scout=g.enemies[0];Object.assign(scout,{x:-16,z:32,cooldown:10});
 const ally={...scout,id:2,x:-16,z:23,lastSeen:null,path:[],radio:0};g.enemies.push(ally);
 assert.equal(combatSight(g,{x:ally.x,y:1.45,z:ally.z},eye(g.player)),false);
 step(g,{},.05);assert.deepEqual(ally.lastSeen,{x:-16,z:32});assert.ok(ally.alert>=.5);assert.equal(ally.burst,0);
 g.enemies=[ally];Object.assign(g.player,{x:-17,z:35});advance(g,.15);
 assert.deepEqual(ally.lastSeen,{x:-16,z:32});assert.equal(g.player.hp,100);
});
test('Rushers choose a wide flank, while wounded riflemen seek solid cover',()=>{
 const g=encounter();const r=g.enemies[0];Object.assign(r,{role:'rusher',cooldown:4});step(g,{},.05);
 assert.equal(r.state,'flanking');assert.ok(Math.abs(r.tacticGoal.x-g.player.x)>=5);assert.ok(r.path.length>0);
 const h=encounter(),e=h.enemies[0];Object.assign(h.player,{x:0,z:22});Object.assign(e,{x:-10,z:22,hp:40,maxHp:100,cooldown:4,alert:1});step(h,{},.05);
 assert.equal(e.state,'retreating');assert.ok(e.path.length>0);assert.equal(combatSight(h,{...e.defendGoal,y:1.4},eye(h.player)),false);const before=Math.hypot(e.x-e.defendGoal.x,e.z-e.defendGoal.z);advance(h,.5);assert.ok(Math.hypot(e.x-e.defendGoal.x,e.z-e.defendGoal.z)<before);assert.equal(e.aim,0);assert.equal(e.burst,0);
});
test('Wrecked trucks stop bullets and player movement at the rendered cover bounds',()=>{
 assert.ok(Math.abs(worldDistance({x:24,y:1.4,z:50},{x:0,y:0,z:-1},10)-2.5)<.001);
 const g=createGame({practice:true});Object.assign(g.player,{x:24,z:50,yaw:0});for(let i=0;i<120;i++)step(g,{forward:1},1/120);
 assert.ok(g.player.z>=47.81&&g.player.z<48);
});
