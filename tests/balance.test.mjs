import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step,shoot,switchWeapon,RULES} from '../dist/engine.js';
import {stoppingTime,handlingFor} from '../dist/combat-feel.js';

const advance=(g,seconds,input={})=>{for(let t=0;t<seconds;t+=1/60)step(g,input,1/60);};

test('P1: first hit interrupts but no longer deletes the reply',()=>{
 assert.ok(stoppingTime({id:'rifle'},'rifleman')<.25);
 assert.ok(stoppingTime({id:'rifle'},'heavy')<stoppingTime({id:'rifle'},'rifleman'));
 assert.ok(stoppingTime({id:'lmg'},'rifleman')>0);
 // Player is faster than a rifleman, not twice as fast.
 assert.ok(RULES.speed<7.2&&RULES.sprint<10);
 assert.ok(RULES.regenCap<=55&&RULES.regenDelay>=6);
});

test('P1: LMG has its own heavy handling instead of borrowing the rifle',()=>{
 assert.ok(handlingFor('lmg').weight>handlingFor('rifle').weight);
 assert.ok(handlingFor('lmg').sprintOut>handlingFor('rifle').sprintOut);
});

test('P1: an unalerted enemy cannot see a player behind it',()=>{
 const base=createGame().enemies[0];
 const behind=createGame({practice:true});
 Object.assign(behind.player,{x:40,z:45,yaw:0});
 // Enemy at z=30 facing -z (yaw 0 faces -z), player behind it at z=45.
 behind.enemies=[{...base,id:201,x:40,z:30,y:0,yaw:0,alert:0,lastSeen:null,contactAge:99,searchGoal:{x:40,z:20},patrolRoute:[{x:40,z:20}]}];
 advance(behind,.5);
 assert.ok(behind.enemies[0].alert<.2,'enemy behind-facing should stay unalerted');

 const front=createGame({practice:true});
 Object.assign(front.player,{x:40,z:45,yaw:0});
 front.enemies=[{...base,id:202,x:40,z:30,y:0,yaw:Math.PI,alert:0,lastSeen:null,contactAge:99,searchGoal:{x:40,z:45},patrolRoute:[{x:40,z:45}]}];
 advance(front,.5);
 assert.ok(front.enemies[0].alert>.5,'enemy facing the player should alert');
});

test('P1: suppressed sidearm is heard in a much smaller radius than the rifle',()=>{
 const base=createGame().enemies[0];
 const heard=weapon=>{
  const g=createGame({practice:true});
  Object.assign(g.player,{x:40,z:45,yaw:Math.PI});
  g.enemies=[{...base,id:203,x:40,z:25,y:0,alert:0,lastSeen:null,contactAge:99}];
  if(weapon!=='rifle')switchWeapon(g,weapon),advance(g,.4);
  shoot(g,{perfect:true});
  return g.enemies[0].alert;
 };
 assert.ok(heard('rifle')>=.55,'rifle shot at 20m alerts');
 assert.equal(heard('sidearm'),0,'suppressed shot at 20m does not alert');
});
