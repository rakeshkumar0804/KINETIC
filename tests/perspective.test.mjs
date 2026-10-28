import test from 'node:test';
import assert from 'node:assert/strict';
import {thirdPersonPosition,aimAnglesFromTarget,ShoulderCamera} from '../dist/perspective.js';
import {keyCode} from '../dist/input.js';
test('third-person camera stays behind and right of the player',()=>{const p=thirdPersonPosition({x:0,y:1.64,z:0},0,0,(_o,_d,max)=>max);assert(p.z>2.55);assert(p.x>.48&&p.x<.56);assert(p.y>1.64);});
test('wall clearance retracts camera before obstruction',()=>{const p=thirdPersonPosition({x:0,y:1.64,z:0},0,0,()=>.7);assert(Math.abs(p.distance-.48)<1e-9);});
test('camera collapses safely at touching cover',()=>{const p=thirdPersonPosition({x:3,y:2,z:5},1,1,()=>0);assert.deepEqual(p,{x:3,y:2,z:5,distance:0});});
test('opposite facing rotates camera to opposite side',()=>{const p=thirdPersonPosition({x:0,y:1.64,z:0},Math.PI,0,(_o,_d,max)=>max);assert(p.z<0);assert(p.x<0);});
test('perspective key supports physical and fallback layouts without replacing frag',()=>{assert.equal(keyCode({code:'KeyN'}),'KeyN');assert.equal(keyCode({key:'N'}),'KeyN');assert.equal(keyCode({code:'KeyV'}),'KeyV');});

const open=(_o,_d,max)=>max,origin={x:0,y:1.64,z:0};
test('shoulder swap mirrors lateral framing and aiming closes the boom',()=>{
 const right=thirdPersonPosition(origin,0,0,open),left=thirdPersonPosition(origin,0,0,open,{shoulder:-1}),aim=thirdPersonPosition(origin,0,0,open,{aim:1});
 assert.equal(right.x,-left.x);assert.equal(right.z,left.z);assert(aim.distance<right.distance-.4);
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

test('camera aim angles point from operator origin to screen-centre target',()=>{const origin={x:1,y:1.6,z:-2},target={x:8,y:4,z:-14},aim=aimAnglesFromTarget(origin,target);assert(aim);const dx=target.x-origin.x,dy=target.y-origin.y,dz=target.z-origin.z,len=Math.hypot(dx,dy,dz),d={x:-Math.sin(aim.yaw)*Math.cos(aim.pitch),y:Math.sin(aim.pitch),z:-Math.cos(aim.yaw)*Math.cos(aim.pitch)};assert(Math.abs(d.x-dx/len)<1e-10);assert(Math.abs(d.y-dy/len)<1e-10);assert(Math.abs(d.z-dz/len)<1e-10);});
