import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../dist/vendor/three.module.js';
import {readFileSync,statSync} from 'node:fs';
import {riggedMotionWeights,applyOperatorPalette,updateRiggedWeaponMount,retargetRigClips,rebindSkinnedPart,chooseOperatorAnimationClips,splitRigClip} from '../dist/player-view.js';
globalThis.THREE=THREE;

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
 assert.match(soldierSources,/BAMEN[\s\S]*Creative Commons Attribution 4\.0/i);
 assert.match(soldierSources,/DanlyVostok[\s\S]*Creative Commons Attribution 4\.0/i);
});

test('rigged locomotion chooses idle, walk, run, sprint, crouch and jump states',()=>{
 const states=[
  [{grounded:true},{idle:1}],
  [{grounded:true,vx:0,vz:-2,yaw:0},{walk:1}],
  [{grounded:true,vx:0,vz:-6,yaw:0},{run:1}],
  [{grounded:true,vx:0,vz:-9,yaw:0,sprinting:true},{sprint:1}],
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


test('Mixamo clips retarget onto the CC0 53-bone names and retain finite motion',()=>{
 const source=new THREE.Group(),target=new THREE.Group();
 const bone=(parent,name,x,y,z,rotation=null)=>{
  const result=new THREE.Bone();result.name=name;result.position.set(x,y,z);
  if(rotation)result.quaternion.set(...rotation);parent.add(result);return result;
 };
 const sh=bone(source,'mixamorig:Hips',0,1,0);
 const spine=bone(sh,'mixamorig:Spine',0,.12,0);
 const shoulder=bone(spine,'mixamorig:LeftShoulder',.08,.08,0);
 bone(shoulder,'mixamorig:LeftArm',.12,0,0,[0,0,.15,.988685]);
 const sf=bone(sh,'mixamorig:LeftFoot',.08,-.9,.02);
 const tr=bone(target,'Root',0,0,0);
 const pelvis=bone(tr,'pelvis',0,1.2,0);
 const chest=bone(pelvis,'spine_01',0,.14,0,[0,0,.1,.994987]);
 const clavicle=bone(chest,'clavicle_l',.09,.1,0);
 const upper=bone(clavicle,'upperarm_l',.13,0,0,[0,0,-.1,.994987]);
 const foot=bone(pelvis,'foot_l',.1,-1.08,.02);
 source.updateMatrixWorld(true);target.updateMatrixWorld(true);
 const clip=new THREE.AnimationClip('aim_idle',1,[
  new THREE.QuaternionKeyframeTrack('mixamorig:LeftArm.quaternion',[0,1],[0,0,0,1,0,.258819,.0,.965926]),
  new THREE.QuaternionKeyframeTrack('mixamorig:Hips.quaternion',[0,1],[0,0,0,1,0,.130526,0,.991445]),
  new THREE.VectorKeyframeTrack('mixamorig:Hips.position',[0,1],[0,1,0,0,1.1,0])
 ]);
 const [mapped]=retargetRigClips([clip],source,target);
 const names=new Set(mapped.tracks.map(track=>track.name));
 assert(names.has(upper.name+'.quaternion'),'LeftArm must map to upperarm_l');
 assert(names.has(pelvis.name+'.quaternion'),'Hips must map to pelvis');
 assert(names.has(pelvis.name+'.position'),'Hips translation must map to pelvis');
 for(const track of mapped.tracks)for(const value of track.values)assert(Number.isFinite(value));
 assert.equal(mapped.tracks.length,3);
 assert(sf&&foot,'test rigs contain source and target foot bones for scale calibration');
});


test('outfit skinned meshes are rebound to the live operator skeleton',()=>{
 const body=new THREE.Group(),targetRoot=new THREE.Bone(),targetHand=new THREE.Bone();
 targetRoot.name='Root';targetHand.name='hand_l';targetRoot.add(targetHand);body.add(targetRoot);
 targetHand.position.set(.4,1,.2);
 const accessoryRoot=new THREE.Group(),sourceRoot=new THREE.Bone(),sourceHand=new THREE.Bone();
 sourceRoot.name='Root';sourceHand.name='hand_l';sourceRoot.add(sourceHand);accessoryRoot.add(sourceRoot);
 const mesh=new THREE.SkinnedMesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial());
 accessoryRoot.add(mesh);
 const sourceSkeleton=new THREE.Skeleton([sourceRoot,sourceHand],[new THREE.Matrix4(),new THREE.Matrix4()]);
 mesh.bind(sourceSkeleton,new THREE.Matrix4());
 accessoryRoot.updateMatrixWorld(true);body.updateMatrixWorld(true);
 const result=rebindSkinnedPart(THREE,body,mesh);
 assert.equal(result.bones,2);
 assert.equal(mesh.parent,body);
 assert.equal(mesh.skeleton.bones[0],targetRoot);
 assert.equal(mesh.skeleton.bones[1],targetHand);
 assert.equal(mesh.frustumCulled,false);
});

test('outfit skeleton mismatch fails closed rather than using detached bones',()=>{
 const body=new THREE.Group(),root=new THREE.Bone();root.name='Root';body.add(root);
 const accessoryRoot=new THREE.Group(),sourceRoot=new THREE.Bone(),missing=new THREE.Bone();
 sourceRoot.name='Root';missing.name='missing_bone';sourceRoot.add(missing);accessoryRoot.add(sourceRoot);
 const mesh=new THREE.SkinnedMesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial());
 accessoryRoot.add(mesh);mesh.bind(new THREE.Skeleton([sourceRoot,missing],[new THREE.Matrix4(),new THREE.Matrix4()]),new THREE.Matrix4());
 assert.throws(()=>rebindSkinnedPart(THREE,body,mesh),/does not match body/);
});


test('native CharacterCreator locomotion wins over retargeted clips when it contains all core states',()=>{
 const native=['idle','walk','run','jump','walk_back','strafe_left','strafe_right'].map(name=>({name,tracks:[]}));
 const retargeted=['idle','walk','run','jump'].map(name=>({name,tracks:[]}));
 const selected=chooseOperatorAnimationClips(native,retargeted);
 assert.equal(selected.source,'charactercreator-native');
 assert.equal(selected.clips,native);
});
test('Mixamo retarget is used only when native locomotion is incomplete',()=>{
 const native=[{name:'idle'},{name:'walk'}],retargeted=['idle','walk','run','jump'].map(name=>({name,tracks:[]}));
 const selected=chooseOperatorAnimationClips(native,retargeted);
 assert.equal(selected.source,'mixamo-retarget');
 assert.equal(selected.clips,retargeted);
});
test('incomplete animation libraries fail closed instead of silently binding partial gait',()=>{
 assert.throws(()=>chooseOperatorAnimationClips([{name:'idle'}],[{name:'walk'}]),/required idle\/walk\/run\/jump/);
});
test('split locomotion clips remove root translation to prevent double movement',()=>{
 const clip=new THREE.AnimationClip('run',1,[
  new THREE.VectorKeyframeTrack('Root.position',[0,1],[0,0,0,0,0,.5]),
  new THREE.QuaternionKeyframeTrack('pelvis.quaternion',[0,1],[0,0,0,1,0,.1,0,.995]),
  new THREE.QuaternionKeyframeTrack('thigh_l.quaternion',[0,1],[0,0,0,1,0,.1,0,.995]),
  new THREE.QuaternionKeyframeTrack('spine_01.quaternion',[0,1],[0,0,0,1,0,.1,0,.995])
 ]);
 const lower=splitRigClip(clip,false),upper=splitRigClip(clip,true);
 assert(!lower.tracks.some(track=>track.name==='Root.position'));
 assert(!upper.tracks.some(track=>track.name==='Root.position'));
 assert(lower.tracks.some(track=>track.name==='thigh_l.quaternion'));
 assert(!lower.tracks.some(track=>track.name==='spine_01.quaternion'));
 assert(upper.tracks.some(track=>track.name==='spine_01.quaternion'));
});
test('sideways movement selects matching left/right strafe clips',()=>{
 const left=riggedMotionWeights({grounded:true,vx:-3,vz:0,yaw:0}).weights;
 const right=riggedMotionWeights({grounded:true,vx:3,vz:0,yaw:0}).weights;
 assert(left.strafeLeft>left.walk);
 assert(right.strafeRight>right.walk);
 assert.equal(left.strafeRight,0);
 assert.equal(right.strafeLeft,0);
});
test('backward movement uses a backward gait instead of a forward walk/run cycle',()=>{
 const back=riggedMotionWeights({grounded:true,vx:0,vz:3,yaw:0}).weights;
 assert.equal(back.walkBack,1);
 assert.equal(back.run,0);
});

test('forward sprint uses a straight locomotion gait rather than an accidental strafe blend',()=>{
 const motion=riggedMotionWeights({grounded:true,vx:0,vz:-6.5,yaw:0,sprinting:true});
 assert.equal(motion.weights.sprint,1);
 assert.equal(motion.weights.strafeLeft,0);
 assert.equal(motion.weights.strafeRight,0);
 assert.equal(motion.weights.run,0);
});
test('forward run selects the run state and keeps lateral weights at zero',()=>{
 const motion=riggedMotionWeights({grounded:true,vx:0,vz:-6.5,yaw:0,sprinting:false});
 assert.equal(motion.weights.run,1);
 assert.equal(motion.weights.strafeLeft,0);
 assert.equal(motion.weights.strafeRight,0);
});

test('forward sprint stays a forward gait after a 90-degree turn',()=>{
 const motion=riggedMotionWeights({grounded:true,vx:-9.3,vz:0,yaw:Math.PI/2,sprinting:true});
 assert(Math.abs(motion.forward-9.3)<1e-9);
 assert(Math.abs(motion.lateral)<1e-9);
 assert.equal(motion.weights.sprint,1);
 assert.equal(motion.weights.walkBack,0);
 assert.equal(motion.weights.strafeLeft,0);
 assert.equal(motion.weights.strafeRight,0);
});
test('right strafe direction rotates with player yaw',()=>{
 const motion=riggedMotionWeights({grounded:true,vx:0,vz:-3,yaw:Math.PI/2,sprinting:false});
 assert(Math.abs(motion.forward)<1e-9);
 assert(Math.abs(motion.lateral-3)<1e-9);
 assert(motion.weights.strafeRight>0);
 assert.equal(motion.weights.strafeLeft,0);
});
test('backward gait remains backward at a 90-degree heading',()=>{
 const motion=riggedMotionWeights({grounded:true,vx:9.3,vz:0,yaw:Math.PI/2,sprinting:false});
 assert(Math.abs(motion.forward+9.3)<1e-9);
 assert.equal(motion.weights.walkBack,1);
 assert.equal(motion.weights.run,0);
});
