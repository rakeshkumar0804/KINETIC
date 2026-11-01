import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {riggedMotionWeights} from '../dist/player-view.js';

test('KINETIC includes both rigged soldier GLB assets and CC BY attribution',()=>{
 for(const path of ['dist/assets/characters/soldier.glb','dist/assets/characters/soldier_tac.glb']){
  const bytes=readFileSync(path);
  assert.equal(bytes.readUInt32LE(0),0x46546c67,path+' must contain GLB magic');
  assert(bytes.length>500000,path+' unexpectedly small');
  assert(statSync(path).size>0);
 }
 const sources=readFileSync('dist/assets/characters/SOURCES.txt','utf8');
 assert.match(sources,/BAMEN[\s\S]*Creative Commons Attribution 4\.0/i);
 assert.match(sources,/DanlyVostok[\s\S]*Creative Commons Attribution 4\.0/i);
});

test('rigged locomotion chooses idle, walk, run, sprint, crouch and jump states',()=>{
 const states=[
  [{grounded:true},{idle:1}],
  [{grounded:true,vx:2},{walk:1}],
  [{grounded:true,vx:6},{run:1}],
  [{grounded:true,vx:9,sprinting:true},{sprint:1}],
  [{grounded:false,vy:2},{jump:1}],
  [{grounded:true,crouching:true,vx:0},{crouchIdle:1}],
  [{grounded:true,crouching:true,vx:3.2},{crouchWalk:1}]
 ];
 for(const [input,expected]of states){
  const {weights}=riggedMotionWeights(input);
  for(const [key,value]of Object.entries(expected))assert.equal(weights[key],value);
  assert(Math.abs(Object.values(weights).reduce((a,b)=>a+b,0)-1)<1e-9);
 }
});
