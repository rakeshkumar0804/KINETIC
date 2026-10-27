import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../dist/vendor/three.module.js';
import {createGame,step,planGrenadeEscape,lineOfSight,eye} from '../dist/engine.js';
import {ENEMY_PROFILES} from '../dist/enemy-profiles.js';
import {buildAgentModels} from '../dist/agents-view.js';
import {buildExplosionView} from '../dist/explosion-view.js';
import {FrameMeter} from '../dist/frame-meter.js';

const advance=(g,seconds)=>{for(let t=0;t<seconds-1e-7;t+=1/120)step(g,{},1/120);};
function encounter(role='rifleman'){
 const g=createGame({seed:12});g.practice=true;g.phase='active';g.events=[];
 Object.assign(g.player,{x:40,z:45});g.enemies=g.enemies.slice(0,1);
 Object.assign(g.enemies[0],{role,x:40,z:30,y:0,cooldown:0,alert:1,burst:ENEMY_PROFILES[role].burst,shotTimer:0});return g;
}
test('Each agent fires its own bounded burst and then leaves a recovery window',()=>{
 for(const [role,profile]of Object.entries(ENEMY_PROFILES)){
  const g=encounter(role);advance(g,(profile.burst-1)*profile.interval+.04);
  const shots=g.events.filter(e=>e.type==='enemyShot');assert.equal(shots.length,profile.burst,role);
  assert.ok(shots.every(e=>e.weapon===profile.weapon));assert.ok(g.player.hp>=100-profile.burst*profile.damage);
  g.events=[];advance(g,.25);assert.ok(!g.events.some(e=>e.type==='enemyShot'),role+' has a recovery window');
 }
});
test('Every agent has a finite magazine and cannot shoot during a reload',()=>{
 for(const [role,profile]of Object.entries(ENEMY_PROFILES)){
  const g=encounter(role),e=g.enemies[0];e.roundsFired=profile.magazine-1;e.burst=1;
  step(g,{},1/120);assert.ok(g.events.some(e=>e.type==='enemyReload'),role);
  assert.equal(e.reloadTotal,profile.reload);g.events=[];advance(g,profile.reload-.1);
  assert.ok(e.reloadTime>0);assert.ok(!g.events.some(e=>e.type==='enemyShot'),role);
  advance(g,.2);assert.equal(e.roundsFired,0);assert.equal(e.reloadTime,0);
 }
});
test('An empty rifle seeks reachable cover while reloading without shooting through it',()=>{
 const g=encounter(),e=g.enemies[0];Object.assign(g.player,{x:0,z:22});Object.assign(e,{x:-10,z:22,roundsFired:ENEMY_PROFILES.rifleman.magazine-1,burst:1});
 step(g,{},1/120);assert.equal(e.defendKind,'reloading');assert.ok(e.path.length>0);
 assert.equal(lineOfSight(eye(g.player),{...e.defendGoal,y:1.35}),false);
 const before=Math.hypot(e.x-e.defendGoal.x,e.z-e.defendGoal.z);g.events=[];advance(g,.6);
 assert.ok(Math.hypot(e.x-e.defendGoal.x,e.z-e.defendGoal.z)<before);assert.ok(!g.events.some(e=>e.type==='enemyShot'));
});
test('Local grenade evasion finds a safer traversable route with bounded work',()=>{
 const g=encounter(),e=g.enemies[0],threat={x:40,y:.1,z:31},escape=planGrenadeEscape(e,threat);
 assert.ok(escape);assert.ok(escape.visited<=420);assert.ok(escape.path.length<=11);
 assert.ok(Math.hypot(escape.goal.x-threat.x,escape.goal.z-threat.z)>Math.hypot(e.x-threat.x,e.z-threat.z)+1.5);
 let previous=e;for(const point of escape.path){assert.ok(Math.hypot(point.x-previous.x,point.z-previous.z)<=1.5);assert.ok(Math.abs(point.y-previous.y)<=.4);previous=point;}
});
test('Repeated and overlapping explosions never change lights or allocate new GPU resources',()=>{
 const scene=new THREE.Scene(),view=buildExplosionView({THREE,scene,floorHeight:()=>0});
 function resources(){const lights=[],geometries=new Set(),materials=new Set();scene.traverse(o=>{if(o.isLight)lights.push(o.uuid);if(o.isMesh){geometries.add(o.geometry.uuid);materials.add(o.material.uuid);}});return{lights,geometries:[...geometries].sort(),materials:[...materials].sort()};}
 const initial=resources();assert.equal(initial.lights.length,1);
 for(let i=0;i<40;i++){view.burst({x:i,y:.2,z:0});view.update(.025);assert.deepEqual(resources(),initial);}
 view.update(2);assert.equal(scene.getObjectByName('pooled-blast-light').intensity,0);
 view.clear();assert.deepEqual(resources(),initial);view.burst({x:0,y:.2,z:0});view.update(.02);assert.ok(scene.getObjectByName('pooled-blast-light').intensity>0);
 view.dispose();assert.equal(scene.children.length,0);
});
test('Agent reinforcements share GPU resources and retain complete articulated poses',()=>{
 const scene=new THREE.Scene(),models=buildAgentModels({THREE,scene}),camera=new THREE.PerspectiveCamera();camera.position.set(0,1.6,10);
 const agents=[];
 for(const role of Object.keys(ENEMY_PROFILES)){
  const e={id:1,role,x:0,y:0,z:0,yaw:0,hp:100,vx:2,vz:1,stance:0,reloadTime:0,aimPitch:.1,state:'hunting'};
  const a=models.create(e),b=models.create(e);agents.push(b);const aMeshes=[],bMeshes=[];a.root.traverse(o=>{if(o.isMesh)aMeshes.push(o);});b.root.traverse(o=>{if(o.isMesh)bMeshes.push(o);});
  assert.ok(a.head.children.length>=4,'face contains separate skin, hair and eye finishes');assert.ok(a.legs.every(Boolean)&&a.knees.every(Boolean));
  for(let i=0;i<aMeshes.length;i++){assert.equal(aMeshes[i].geometry,bMeshes[i].geometry);assert.equal(aMeshes[i].material,bMeshes[i].material);}
  let disposed=0;aMeshes[0].geometry.addEventListener('dispose',()=>disposed++);models.remove(a);assert.equal(disposed,0);assert.equal(b.root.parent,scene);
  models.update(b,e,.016,1,camera);const oldHand=b.leftHand.position.clone();e.reloadTime=1;e.reloadTotal=2;e.stance=1;models.update(b,e,.016,2,camera);
  assert.ok(b.upper.position.y<-.39);assert.ok(oldHand.distanceTo(b.leftHand.position)>.1);assert.ok(b.magazine.position.y<-.13);
  b.root.updateMatrixWorld(true);b.root.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
 }
 models.dispose();assert.ok(agents.every(a=>a.root.parent===null));assert.equal(scene.children.length,0);
});
test('The visible blast meter catches multi-second stalls even beyond its observation window',()=>{
 const meter=new FrameMeter();meter.beginBlast(100);meter.sample(2600,2500,true);assert.equal(meter.blastPeak,2500);
 meter.sample(9000,6400,false);assert.equal(meter.blastPeak,2500);
 meter.beginBlast(10000);meter.sample(10017,17,true);assert.equal(meter.blastPeak,17);
 for(let i=1;i<=40;i++)meter.sample(10017+i*16,16,true);assert.ok(meter.fps>=60&&meter.fps<=63);assert.match(meter.text(),/BLAST 17 MS/);
});
