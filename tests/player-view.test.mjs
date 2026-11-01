import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../dist/vendor/three.module.js';
import {buildAgentModels} from '../dist/agents-view.js';
import {buildPlayerView} from '../dist/player-view.js';
import {createGame,currentWeapon,switchWeapon} from '../dist/engine.js';
const context=new Proxy({},{get:()=>()=>{}});globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>context})};
test('player rig equips all four guns without allocating, leaves enemy materials intact, and poses remain finite',()=>{
 const scene=new THREE.Scene(),agents=buildAgentModels({THREE,scene}),enemy=agents.create({role:'rifleman',yaw:0});
 const enemyColours=[];enemy.root.traverse(o=>{if(o.isMesh)enemyColours.push(o.material.color.getHexString());});
 const view=buildPlayerView({THREE,scene,agents,muzzleMat:new THREE.MeshBasicMaterial()}),game=createGame(),camera=new THREE.PerspectiveCamera();
 assert(view.agent.head.getObjectByName('player-human-head'));assert(view.agent.head.getObjectByName('player-helmet'));assert(view.agent.head.getObjectByName('player-helmet-band'));assert(view.agent.head.getObjectByName('player-helmet-strap-left'));let visibleHair=false;view.agent.head.traverse(o=>{if(o.isMesh&&o.material.color?.getHexString()==='2d2928'&&o.visible)visibleHair=true;});assert.equal(visibleHair,false);assert(view.agent.head.getObjectByName('player-goggle-frame'));assert(view.agent.head.getObjectByName('player-face-wrap'));assert(view.agent.upper.getObjectByName('player-human-torso'));assert(view.agent.upper.getObjectByName('player-chest-rig'));assert(view.agent.upper.getObjectByName('player-backpack'));assert(view.agent.upper.getObjectByName('player-shirt-collar'));assert(view.agent.upper.getObjectByName('player-harness-left'));assert(view.agent.pose.getObjectByName('player-upper-sleeve-left'));assert(view.agent.pose.getObjectByName('player-forearm-sleeve-left'));assert(view.agent.hips.getObjectByName('player-pelvis'));assert(view.agent.knees[0].getObjectByName('player-left-boot'));assert(view.agent.knees[1].getObjectByName('player-right-boot'));
 const resources=()=>{const g=new Set(),m=new Set();view.agent.root.traverse(o=>{if(o.isMesh){g.add(o.geometry.uuid);m.add(o.material.uuid);}});return[[...g].sort(),[...m].sort()];};const before=resources();
 for(const id of ['rifle','smg','shotgun','marksman','rifle']){
  switchWeapon(game,id);const p=game.player;p.weapon=id;
  for(const pose of [{grounded:true},{grounded:false},{grounded:true,reload:1,reloadTotal:2},{reload:0,sprinting:true},{sprinting:false,healing:1},{healing:0,peek:.5,lean:1}]){
   Object.assign(p,pose);view.update(p,currentWeapon(game),{dt:.016,time:1,camera,visible:true,distance:3});view.agent.root.updateMatrixWorld(true);assert(Math.abs(view.agent.root.getObjectByName('weapon-'+id).scale.x-.72)<1e-9);assert(Math.abs(view.agent.upper.position.x)<=.12);
   view.agent.root.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite)));
   const visible=[];view.agent.root.traverse(o=>{if(/^weapon-(rifle|smg|shotgun|marksman)$/.test(o.name)&&o.visible)visible.push(o.name);});assert.deepEqual(visible,p.healing?[]:['weapon-'+id]);
  }
 }
 assert.deepEqual(resources(),before);const after=[];enemy.root.traverse(o=>{if(o.isMesh)after.push(o.material.color.getHexString());});assert.deepEqual(after,enemyColours);
 const muzzle=view.muzzlePosition(new THREE.Vector3());assert(muzzle.toArray().every(Number.isFinite));view.hide();assert.equal(view.agent.root.visible,false);
});
