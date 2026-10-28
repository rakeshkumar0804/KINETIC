import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../dist/vendor/three.module.js';
import {buildExplosionView} from '../dist/explosion-view.js';
import {makeExplosion} from '../dist/audio.js';
test('blast flash ends quickly while dust and ground marks persist, and clear removes all effects',()=>{
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),view=buildExplosionView({THREE,scene,floorHeight:()=>0});view.burst({x:0,y:.2,z:0});
 const group=scene.getObjectByName('explosion-pool').children.find(o=>o.visible);assert(group.getObjectByName('blast-flash').visible);assert(group.getObjectByName('blast-fireball').visible);assert(group.getObjectByName('blast-shockwave').visible);assert(group.getObjectByName('blast-outer-wave').visible);assert(group.getObjectByName('blast-embers').visible);
 view.update(.2,camera);assert.equal(group.getObjectByName('blast-flash').visible,false);assert(group.getObjectByName('blast-fireball').visible);assert(group.getObjectByName('blast-shockwave').visible);assert(group.getObjectByName('blast-outer-wave').visible);assert(group.getObjectByName('blast-dust').visible);assert(group.getObjectByName('blast-fragments').visible);view.update(.45,camera);assert(group.getObjectByName('blast-fireball').visible);assert(group.getObjectByName('blast-shockwave').visible);assert(group.getObjectByName('blast-outer-wave').visible);
 view.update(1.5,camera);assert(group.getObjectByName('blast-dust').visible);assert(!group.getObjectByName('blast-fragments').visible);assert(!group.getObjectByName('blast-outer-wave').visible);
 group.traverse(o=>{if(o.isInstancedMesh)assert(o.instanceMatrix.array.every(Number.isFinite));});view.update(2,camera);assert(!group.getObjectByName('blast-dust').visible);assert(group.getObjectByName('blast-scorch').visible);
 view.clear();assert(scene.getObjectByName('explosion-pool').children.every(o=>!o.visible));view.dispose();assert.equal(scene.children.length,0);
});
test('airbursts do not stamp a floating ground scorch',()=>{const scene=new THREE.Scene(),view=buildExplosionView({THREE,scene,floorHeight:()=>0});view.burst({x:0,y:5,z:0});const group=scene.getObjectByName('explosion-pool').children.find(o=>o.visible);assert.equal(group.getObjectByName('blast-scorch').visible,false);assert.equal(group.getObjectByName('blast-outer-wave').visible,false);view.dispose();});
test('explosion PCM has a finite normalized attack and decaying tail at common sample rates',()=>{
 for(const rate of [22050,44100,48000]){const pcm=makeExplosion(rate);assert.equal(pcm.length,Math.ceil(rate*1.6));assert(pcm.every(Number.isFinite));let peak=0;for(const x of pcm)peak=Math.max(peak,Math.abs(x));assert(peak<=.941&&peak>.9);const energy=(a,b)=>pcm.slice(Math.floor(a*rate),Math.floor(b*rate)).reduce((sum,x)=>sum+x*x,0)/((b-a)*rate);assert(energy(0,.15)>energy(1.2,1.5)*20);assert(Math.abs(pcm.at(-1))<.001);}
});
