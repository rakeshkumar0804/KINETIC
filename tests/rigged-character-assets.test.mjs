import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../dist/vendor/three.module.js';
import {readFileSync,statSync} from 'node:fs';
import {riggedMotionWeights,applyOperatorPalette,updateRiggedWeaponMount} from '../dist/player-view.js';

test('KINETIC ships the complete CC0 operator body, hair, jacket, trousers and boots',()=>{
 const names=[
  'charactercreator-body.glb','charactercreator-hair-short.glb','charactercreator-jacket.glb',
  'charactercreator-trousers.glb','charactercreator-boots.glb',
  'soldier.glb','soldier_tac.glb'
 ];
 for(const name of names){
  const bytes=readFileSync('dist/assets/characters/'+name);
  assert.equal(bytes.readUInt32LE(0),0x46546c67,name+' must contain GLB magic');
  assert(bytes.length>100000,name+' unexpectedly small');
 }
 const report=JSON.parse(readFileSync('dist/assets/characters/charactercreator-inspection.json','utf8'));
 const body=report['charactercreator-body.glb'];
 assert.equal(body.boneCount,53,'the body must use the full humanoid rig');
 const clips=new Set(body.animations.map(a=>a.name));
 for(const clip of ['idle','walk','run','jump','fall','land'])assert(clips.has(clip),'missing '+clip+' body fallback clip');
 for(const part of names.slice(1,5)){
  const record=report[part];
  assert.equal(record.boneCount,53,part+' must share the body rig');
  assert.deepEqual(record.bones,body.bones,part+' bone order must match the body skeleton');
 }
 const sources=readFileSync('dist/assets/characters/CC0-SOURCES.txt','utf8');
 assert.match(sources,/CharacterCreator/);
 assert.match(sources,/CC0/);
 const soldierSources=readFileSync('dist/assets/characters/SOURCES.txt','utf8');
 assert.match(soldierSources,/BAMEN[\\s\\S]*Creative Commons Attribution 4\\.0/i);
 assert.match(soldierSources,/DanlyVostok[\\s\\S]*Creative Commons Attribution 4\\.0/i);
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


test('imported operator palette styles named kit without mutating source materials',()=>{
 const root=new THREE.Group();
 const make=(name)=>{const material=new THREE.MeshStandardMaterial({color:'#ffffff'});material.name=name;const mesh=new THREE.Mesh(new THREE.BoxGeometry(),material);mesh.name='mesh';root.add(mesh);return{mesh,material};};
 const jacket=make('jacket'),vest=make('plate carrier'),pants=make('combat trousers');
 const helmet=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial());helmet.name='operator-helmet';root.add(helmet);
 const result=applyOperatorPalette(root);
 assert.equal(result.recoloured,3);
 assert.equal(result.hidden,1);
 assert.equal(jacket.mesh.material.color.getHexString(),'343c3b');
 assert.equal(vest.mesh.material.color.getHexString(),'c8c5b6');
 assert.equal(pants.mesh.material.color.getHexString(),'242c2a');
 assert.equal(jacket.material.color.getHexString(),'ffffff','palette must clone rather than mutate source materials');
 assert.equal(helmet.visible,false);
});

test('rigged weapon mount follows both animated hands in operator-local space',()=>{
 const scene=new THREE.Scene(),root=new THREE.Group();scene.add(root);root.rotation.y=Math.PI/2;
 const left=new THREE.Bone(),right=new THREE.Bone();left.position.set(-.30,1.12,-.30);right.position.set(.30,1.12,-.30);root.add(left,right);
 const mount=new THREE.Group();root.add(mount);
 assert.equal(updateRiggedWeaponMount(THREE,mount,root,left,right),true);
 const expected=new THREE.Vector3(0,1.12,-.30);
 assert(mount.position.distanceTo(expected)<1e-6,'weapon anchor should sit between the support and trigger hands');
 const forward=new THREE.Vector3(0,0,-1).applyQuaternion(mount.quaternion).applyQuaternion(root.quaternion);
 assert(forward.x<-.95,'weapon forward axis should rotate with the operator');
 const first=mount.quaternion.clone();
 assert.equal(updateRiggedWeaponMount(THREE,mount,root,left,right,{pitch:.25,peek:.5,lean:.4}),true);
 assert(mount.position.x>.02,'peek should apply a small shoulder offset');
 assert(first.angleTo(mount.quaternion)>.05,'aim pitch should change the weapon frame');
 right.position.x+=.12;root.updateMatrixWorld(true);
 const before=mount.position.clone();
 assert.equal(updateRiggedWeaponMount(THREE,mount,root,left,right),true);
 assert(mount.position.distanceTo(before)>0.01,'weapon anchor must track hand movement');
 right.position.copy(left.position);root.updateMatrixWorld(true);
 assert.equal(updateRiggedWeaponMount(THREE,mount,root,left,right),false,'degenerate hand span should fall back safely');
});
