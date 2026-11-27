import test from 'node:test';
import assert from 'node:assert/strict';
import {thirdPersonPosition,thirdPersonLookTarget,thirdPersonClearanceSafe} from '../dist/perspective.js';
import {keyCode} from '../dist/input.js';
test('third-person camera stays behind and right of the player',()=>{const p=thirdPersonPosition({x:0,y:1.64,z:0},0,0,(_o,_d,max)=>max);assert(p.z>2.8);assert(p.x>.5);assert(p.y>1.64);});
test('wall clearance retracts camera before obstruction',()=>{const p=thirdPersonPosition({x:0,y:1.64,z:0},0,0,()=>.7);assert(Math.abs(p.distance-.48)<1e-9);});
test('camera collapses safely at touching cover',()=>{const p=thirdPersonPosition({x:3,y:2,z:5},1,1,()=>0);assert.deepEqual(p,{x:3,y:2,z:5,distance:0});});
test('opposite facing rotates camera to opposite side',()=>{const p=thirdPersonPosition({x:0,y:1.64,z:0},Math.PI,0,(_o,_d,max)=>max);assert(p.z<0);assert(p.x<0);});
test('perspective key supports physical and fallback layouts without replacing frag',()=>{assert.equal(keyCode({code:'KeyN'}),'KeyN');assert.equal(keyCode({key:'N'}),'KeyN');assert.equal(keyCode({code:'KeyV'}),'KeyV');});

import {ShoulderCamera} from '../dist/perspective.js';
const open=(_o,_d,max)=>max,origin={x:0,y:1.64,z:0};
test('shoulder swap mirrors lateral framing and aiming closes the boom',()=>{
 const right=thirdPersonPosition(origin,0,0,open),left=thirdPersonPosition(origin,0,0,open,{shoulder:-1}),aim=thirdPersonPosition(origin,0,0,open,{aim:1});
 assert.equal(right.x,-left.x);assert.equal(right.z,left.z);assert(aim.distance<right.distance-1);
});
test('camera retracts instantly, recovers gradually, and never overshoots cover',()=>{
 const camera=new ShoulderCamera(),far=camera.update(origin,0,0,open),near=camera.update(origin,0,0,()=>.7);
 assert(near.distance<=.48+1e-9);const recovery=camera.update(origin,0,0,open);assert(recovery.distance>near.distance);assert(recovery.distance<far.distance);
 for(let i=0;i<60;i++)assert(camera.update(origin,0,0,()=>.5).distance<=.28+1e-9);
});
test('shoulder transition sweeps intermediate camera positions',()=>{
 const camera=new ShoulderCamera();camera.update(origin,0,0,open);let count=0;
 const p=camera.update(origin,0,0,(_o,_d,max)=>{count++;return max;},{shoulder:-1});assert(count>=7);assert(p.x>-.65&&p.x<.65);
});
test('extreme looking pitches keep orbit finite and clear of direct overhead flipping',()=>{
 for(const pitch of [-Math.PI/2,Math.PI/2]){const p=thirdPersonPosition(origin,0,pitch,open);assert(Object.values(p).every(Number.isFinite));assert(p.z>1);}
});
test('shoulder swap has physical and fallback key support',()=>{assert.equal(keyCode({key:'z'}),'KeyZ');assert.equal(keyCode({code:'KeyZ'}),'KeyZ');});


test('neutral TPP look target frames the operator chest instead of the horizon',()=>{
 const player={x:0,y:0,z:0,yaw:0,pitch:0};
 const target=thirdPersonLookTarget(player);
 assert.equal(target.x,0);
 assert.equal(target.y,.95);
 assert(target.z<0,'target must stay in front of the operator');
 assert(target.y<1.64,'neutral TPP framing must look below eye height');
});
test('TPP look target follows yaw and pitch and stays finite',()=>{
 const player={x:4,y:1,z:-3,yaw:Math.PI/2,pitch:-.2};
 const target=thirdPersonLookTarget(player);
 assert(target.x<player.x,'yaw must move the target along the player forward axis');
 assert(target.y<player.y+.95,'downward pitch must lower the look target');
 assert(Object.values(target).every(Number.isFinite));
});
test('neutral shoulder camera leaves room for the full operator silhouette',()=>{
 const camera=thirdPersonPosition({x:0,y:1.64,z:0},0,0,(_o,_d,max)=>max);
 assert(camera.distance>=4.2,'camera must not crowd the operator at neutral aim');
});

test('looking upward never drives the shoulder camera into the ground',()=>{
 for(const pitch of [.3,.8,1.35]){
  const p=thirdPersonPosition({x:0,y:1.64,z:0},0,pitch,open);
  assert(p.y>.9,'camera must stay above ground when aiming upward: '+JSON.stringify(p));
  assert(p.distance>=4.1,'upward aim must not collapse the camera boom: '+JSON.stringify(p));
 }
});

test('blocked TPP camera falls back safely and uses hysteresis before restoring the operator view',()=>{
 assert.equal(thirdPersonClearanceSafe(.72),false,'camera clearance that currently hides the model must use FPP');
 assert.equal(thirdPersonClearanceSafe(1.04),false);
 assert.equal(thirdPersonClearanceSafe(1.05),true);
 assert.equal(thirdPersonClearanceSafe(1.20,true),false,'recovery requires extra clearance to avoid flicker');
 assert.equal(thirdPersonClearanceSafe(1.35,true),true);
 assert.equal(thirdPersonClearanceSafe(NaN),false);
});
