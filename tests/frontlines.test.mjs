import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step,currentMission,objectiveGoal,objectiveInRange,nearbyObjective,damagePlayer,throwFrag,explodeFrag,shoot,resupply,WEAPONS} from '../dist/engine.js';
import {rampHeight,rampPlane,rampVertices} from '../dist/terrain.js';
import {keyCode} from '../dist/input.js';
const advance=(g,s,input={})=>{for(let t=0;t<s-1e-7;t+=1/120)step(g,input,1/120);};
function field(index=0){const g=createGame({missionIndex:index,seed:31});g.phase='active';g.enemies=[];g.missionSpawned=currentMission(g).target;return g;}
function at(g,p){Object.assign(g.player,{x:p.x,z:p.z,y:p.y||0,vx:0,vz:0,vy:0,grounded:true});}
test('A kill target alone cannot clear a mission; intel and a continuous extraction are required',()=>{
 const g=field();g.missionKills=currentMission(g).target;advance(g,10);assert.equal(g.phase,'active');assert.equal(g.results.length,0);
 const task=objectiveGoal(g);at(g,task);assert.equal(nearbyObjective(g).label,task.label);advance(g,task.seconds+.1,{interact:true});assert.equal(g.objectives.index,1);assert.equal(g.stats.score,250);assert.equal(g.phase,'active');assert.equal(objectiveGoal(g).kind,'extract');
 at(g,objectiveGoal(g));advance(g,1.5);assert.equal(g.phase,'active');g.player.x+=5;advance(g,.1);assert.equal(g.objectives.extractionTime,0);at(g,objectiveGoal(g));advance(g,3.1);assert.equal(g.phase,'missionComplete');assert.equal(g.results[0].extracted,true);assert.equal(g.results[0].objectives,1);
});
test('Intel interaction needs range, line of sight and held input; damage and actions cancel progress',()=>{
 const g=field(),goal=objectiveGoal(g);advance(g,5,{interact:true});assert.equal(g.objectives.index,0);at(g,goal);advance(g,1,{interact:true});assert.ok(g.objectives.progress>.9);advance(g,.1);assert.equal(g.objectives.progress,0);
 advance(g,1,{interact:true});damagePlayer(g,4,{x:10,z:0});advance(g,.1,{interact:true});assert.equal(g.objectives.progress,0);advance(g,.3);advance(g,1,{interact:true});advance(g,.1,{interact:true,shoot:true});assert.equal(g.objectives.progress,0);assert.equal(g.objectives.index,0);
 advance(g,1,{interact:true});const beforeZeroHit=g.objectives.progress;damagePlayer(g,0,{x:10,z:0});assert.equal(g.objectives.progress,beforeZeroHit);assert.ok(throwFrag(g));advance(g,.2,{interact:true});assert.equal(g.objectives.progress,0);
 at(g,{...goal,z:-5});assert.equal(nearbyObjective(g),null);assert.equal(objectiveInRange(g),false);
});
test('Hold zones pause outside their radius, detect contesting enemies and still require the kill target',()=>{
 const g=field(2);g.objectives.index=1;const goal=objectiveGoal(g);at(g,goal);advance(g,2);const before=g.objectives.progress;g.player.z+=8;advance(g,1);assert.equal(g.objectives.progress,before);
 at(g,goal);const e={...createGame().enemies[0],x:goal.x+1,z:goal.z,y:0,deploy:99,hp:100};g.enemies=[e];advance(g,1);assert.ok(g.objectives.contested);assert.equal(g.objectives.progress,before);e.hp=0;advance(g,goal.seconds);assert.equal(g.objectives.index,2);assert.equal(g.phase,'active');assert.equal(objectiveGoal(g),null);assert.equal(g.objectives.stage,'clear');
});
test('Training never advances field objectives or saves an extraction',()=>{const g=createGame({practice:true});assert.equal(objectiveGoal(g),null);advance(g,20,{interact:true});assert.equal(g.objectives.index,0);assert.equal(g.results.length,0);});
test('Frag grenades have finite inventory, a throw cooldown and a visible 2.4-second fuse',()=>{
 const g=createGame({practice:true});Object.assign(g.player,{x:40,z:45,yaw:0});assert.equal(keyCode({key:'v'}),'KeyV');assert.ok(throwFrag(g));assert.equal(g.player.frags,1);assert.equal(throwFrag(g),false);advance(g,2.3);assert.equal(g.grenades.length,1);assert.ok(!g.events.some(e=>e.type==='explosion'));advance(g,.2);assert.equal(g.grenades.length,0);assert.ok(g.events.some(e=>e.type==='explosion'));assert.ok(throwFrag(g));advance(g,.8);assert.equal(throwFrag(g),false);assert.equal(g.player.frags,0);
 const waiting=createGame();assert.equal(throwFrag(waiting),false);assert.equal(waiting.player.frags,2);
});
test('Thrown frags bounce off solid cargo instead of passing through it',()=>{
 const g=createGame({practice:true});Object.assign(g.player,{x:-16,z:33,yaw:0,pitch:0});throwFrag(g);let bounced=false;for(let i=0;i<120;i++){step(g,{},1/120);const b=g.grenades[0];assert.ok(b.z>29.7,'grenade crossed the cargo wall');bounced ||= g.events.some(e=>e.type==='fragBounce');g.events=[];}assert.ok(bounced);
});
test('Frag damage respects solid cover, counts eliminations once and leaves bullet accuracy unchanged',()=>{
 const g=createGame({practice:true});Object.assign(g.player,{x:5,z:32});const base=createGame().enemies[0];g.barrels=[];g.enemies=[{...base,id:101,x:-14,z:32,y:0,hp:90},{...base,id:102,x:-16,z:25.8,y:0,hp:90}];explodeFrag(g,{x:-16,y:.2,z:31});assert.equal(g.enemies[0].hp,0);assert.equal(g.enemies[1].hp,90);assert.equal(g.stats.kills,1);assert.equal(g.stats.shots,0);assert.equal(g.stats.hits,0);explodeFrag(g,{x:-16,y:.2,z:31});assert.equal(g.stats.kills,1);
});
test('Caches replenish a missing frag and never exceed its two-grenade capacity',()=>{
 const g=createGame({practice:true});Object.assign(g.player,{x:-5,z:47,medkits:3,smokes:2,frags:1});for(const w of WEAPONS)g.player.inventory[w.id].reserve=w.maxReserve;assert.ok(resupply(g));assert.equal(g.player.frags,2);g.supplies[0].used=false;assert.equal(resupply(g),false);assert.equal(g.supplies[0].used,false);
});
test('A hit interrupts an incoming burst, but repeated hits cannot permanently stagger an enemy',()=>{
 const g=createGame({practice:true});Object.assign(g.player,{x:40,z:45,yaw:0});const e={...createGame().enemies[0],x:40,z:30,y:0,hp:1000,maxHp:1000,burst:3,aim:1,alert:1,cooldown:0};g.enemies=[e];shoot(g,{perfect:true});assert.ok(e.stagger>0);assert.equal(e.burst,0);assert.equal(e.aim,0);advance(g,.5);assert.equal(e.stagger,0);g.player.fire=0;shoot(g,{perfect:true});assert.equal(e.stagger,0);assert.ok(e.staggerCooldown>0);
});
test('East-west and reverse ramps have matching visual vertices and collision planes',()=>{
 for(const r of [{x0:0,x1:12,z0:0,z1:5,h:3,axis:'x',high:'max'},{x0:0,x1:5,z0:0,z1:20,h:5,high:'max'}]){const axis=r.axis||'z',low={x:(r.x0+r.x1)/2,z:(r.z0+r.z1)/2};low[axis]=r[axis+'0'];const high={...low,[axis]:r[axis+'1']};assert.equal(rampHeight(r,low.x,low.z),0);assert.equal(rampHeight(r,high.x,high.z),r.h);const p=rampPlane(r);assert.equal(p.slope*high[axis]+p.intercept,r.h);const vertices=rampVertices(r);assert.ok(vertices.every(Number.isFinite));assert.ok(vertices.some((n,i)=>i%3===1&&n===r.h));}
});
