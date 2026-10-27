import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../dist/vendor/three.module.js';
import {createGame,throwSmoke,step,floorHeight,worldImpact,eye,direction,smokeBlocks} from '../dist/engine.js';
import {smokeVolume,smokeExposure,smokeOcclusion,smokeObscures} from '../dist/smoke.js';
import {buildSmokeView} from '../dist/smoke-view.js';
const advance=(g,seconds)=>{for(let t=0;t<seconds-1e-7;t+=1/120)step(g,{},1/120);};

test('Looking down deploys near the feet; level aim still reaches across a lane',()=>{
 const g=createGame({practice:true});Object.assign(g.player,{x:40,z:45,yaw:0,pitch:0});
 assert.ok(throwSmoke(g));assert.equal(g.smokes[0].z,31);
 g.player.pitch=-1.2;assert.ok(throwSmoke(g));const close=g.smokes[1];
 assert.ok(Math.hypot(close.x-g.player.x,close.z-g.player.z)<1);
 assert.equal(close.y,0);assert.equal(g.player.smokes,0);
 assert.equal(throwSmoke(g),false);assert.equal(g.smokes.length,2);
});
test('Point-blank walls never push the deployment point through the collision face',()=>{
 const g=createGame({practice:true});Object.assign(g.player,{x:-16,z:30.3,yaw:0,pitch:0});
 const hit=worldImpact(eye(g.player),direction(0),14);assert.ok(hit.distance<1);
 throwSmoke(g);assert.ok(g.smokes[0].z>hit.point.z+.3);assert.ok(g.smokes[0].z<=g.player.z);assert.equal(g.smokes[0].y,0);
});
test('Downward deployment follows the actual ramp, deck and low cover top',()=>{
 for(const p of [{x:-10,z:-33,y:floorHeight(-10,-33)},{x:0,z:-40,y:3.6},{x:0,z:34,y:2}]){
  const g=createGame({practice:true});Object.assign(g.player,{...p,yaw:0,pitch:-1.35});
  throwSmoke(g);const s=g.smokes[0],surface=worldImpact({x:s.x,y:p.y+1.7,z:s.z},{x:0,y:-1,z:0},20);
  assert.ok(surface);assert.ok(Math.abs(s.y-surface.point.y)<.001);assert.ok(s.y>0);
 }
});
test('Quick cover blooms, respects its vertical bounds, and clears during the visible fade',()=>{
 const g=createGame({practice:true});Object.assign(g.player,{x:40,z:45});throwSmoke(g);
 const s=g.smokes[0],a={x:s.x,y:1.5,z:s.z+10},b={x:s.x,y:1.5,z:s.z-10};
 const initial=smokeVolume(s).radius;assert.ok(smokeBlocks(g,a,b));advance(g,.5);
 assert.ok(smokeVolume(s).radius>initial);assert.equal(smokeVolume(s).radius,5);
 assert.equal(smokeBlocks(g,{...a,y:5},{...b,y:5}),false);
 assert.equal(smokeBlocks(g,{...a,x:a.x+4.95},{...b,x:b.x+4.95}),false);
 const centre={x:s.x,y:1.8,z:s.z};assert.equal(smokeExposure(g.smokes,centre),1);
 advance(g,9.3);assert.ok(s.life>0);assert.ok(smokeExposure(g.smokes,centre)<.05);
 assert.equal(smokeBlocks(g,a,b),false);advance(g,.3);assert.equal(g.smokes.length,0);
});
test('Visibility uses the thickness of diagonal and vertical paths, without a zero-length hit',()=>{
 const s={x:0,y:0,z:0,age:1,life:10};
 assert.ok(smokeOcclusion(s,{x:0,y:-2,z:0},{x:0,y:8,z:0})>.99);
 assert.ok(smokeOcclusion(s,{x:-10,y:1.8,z:-10},{x:10,y:1.8,z:10})>.99);
 assert.equal(smokeOcclusion(s,{x:-10,y:8,z:-10},{x:10,y:8,z:10}),0);
 assert.equal(smokeOcclusion(s,{x:0,y:1.8,z:0},{x:0,y:1.8,z:0}),0);
});
test('Dense inside-smoke haze blinds both sides at close range and clears with the cloud',()=>{
 const s={x:0,y:0,z:0,age:1,life:10},a={x:0,y:1.6,z:0},b={x:0,y:1.6,z:1};
 assert.ok(smokeObscures([s],a,b));assert.ok(smokeObscures([s],b,a));
 s.life=.2;assert.equal(smokeObscures([s],a,b),false);assert.equal(smokeObscures([],a,b),false);
});
test('Smoke rendering shares geometry/noise, freezes motion and releases expired materials',()=>{
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();camera.position.set(0,1.6,20);
 const view=buildSmokeView({THREE,scene,camera}),g={time:2,smokes:[{id:1,x:0,y:0,z:0,age:1,life:8},{id:2,x:10,y:0,z:0,age:0,life:10}]};
 view.update(g);const [a,b]=scene.children;
 assert.equal(scene.children.length,2);assert.equal(a.geometry,b.geometry);
 assert.equal(a.material.uniforms.uNoise.value,b.material.uniforms.uNoise.value);
 assert.equal(a.scale.x,5);assert.ok(b.scale.x<a.scale.x);
 view.update(g,true);assert.equal(a.material.uniforms.uTime.value,0);
 camera.position.set(0,1.8,0);view.update(g);assert.equal(a.material.side,THREE.BackSide);
 let materialDisposed=0,geometryDisposed=0,noiseDisposed=0;
 a.material.addEventListener('dispose',()=>materialDisposed++);b.material.addEventListener('dispose',()=>materialDisposed++);
 a.geometry.addEventListener('dispose',()=>geometryDisposed++);a.material.uniforms.uNoise.value.addEventListener('dispose',()=>noiseDisposed++);
 g.smokes=[];view.update(g);assert.equal(scene.children.length,0);assert.equal(materialDisposed,2);
 view.dispose();assert.equal(geometryDisposed,1);assert.equal(noiseDisposed,1);
});
