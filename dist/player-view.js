import * as THREE from './vendor/three.module.js';
import {buildWeaponModels} from './weapons-view.js?v=32.4';
// GLTFLoader + MeshoptDecoder are dynamically imported inside
// loadRiggedOperator() so ~190KB of loader code stays off the
// title-screen critical path; the model itself is already deferred.

const rigBoneKey=name=>name.replace(/^mixamorig:?/,'').replace(/_\\d+$/,'');
const RIG_UPPER=/(Spine|Neck|Head|Shoulder|Arm|Hand|Thumb|Index|Middle|Ring|Pinky|spine_|neck_|head|clavicle_|upperarm_|lowerarm_|hand_|thumb_|index_|middle_|ring_|pinky_)/i;
export function splitRigClip(clip,upper,baseHips=null){
 const tracks=[];
 for(const track of clip.tracks){
  const dot=track.name.lastIndexOf('.');
  const bone=track.name.slice(0,dot),property=track.name.slice(dot+1);
  // KINETIC physics owns player translation. Root-motion translation from a
  // baked animation double-translates the mesh and creates sliding/puppet gait.
  if(/^root$/i.test(bone)&&property==='position')continue;
  const isHips=bone.includes('Hips')||bone.toLowerCase().includes('pelvis');
  if(isHips){
   if(upper)continue;
   if(property==='position'&&track.values.length>=3){
    const values=track.values.slice(),y0=baseHips?baseHips[1]:values[1],z0=baseHips?baseHips[2]:values[2];
    for(let i=0;i<values.length;i+=3){
     values[i]=0;values[i+1]=y0;values[i+2]=Math.max(z0-2,Math.min(z0+2,values[i+2]));
    }
    tracks.push(new THREE.VectorKeyframeTrack(track.name,track.times.slice(),values));
    continue;
   }
   tracks.push(track);continue;
  }
  if(upper?RIG_UPPER.test(bone):!RIG_UPPER.test(bone)){
   if(property==='quaternion'&&track.values.length>=8){
    const values=track.values.slice(),n=values.length-4;
    for(let i=4;i<values.length;i+=4){
     const dot=values[i-4]*values[i]+values[i-3]*values[i+1]+values[i-2]*values[i+2]+values[i-1]*values[i+3];
     if(dot<0){values[i]=-values[i];values[i+1]=-values[i+1];values[i+2]=-values[i+2];values[i+3]=-values[i+3];}
    }
    if(/Leg|Foot|Toe/i.test(bone)){
     const wDot=values[n-4]*values[0]+values[n-3]*values[1]+values[n-2]*values[2]+values[n-1]*values[3];
     const s=wDot<0?-1:1;
     for(let k=0;k<4;k++)values[n+k]=values[k]*s;
     const count=values.length/4;
     if(count>=4){
      for(let pass=0;pass<2;pass++){
       const src=values.slice();
       for(let idx=0;idx<count-1;idx++){
        const prev=(idx===0?count-2:idx-1)*4,curr=idx*4,next=(idx+1)*4;
        for(let k=0;k<4;k++)values[curr+k]=src[prev+k]*.25+src[curr+k]*.5+src[next+k]*.25;
        const len=Math.hypot(values[curr],values[curr+1],values[curr+2],values[curr+3])||1;
        for(let k=0;k<4;k++)values[curr+k]/=len;
       }
       for(let k=0;k<4;k++)values[n+k]=values[k];
      }
     }
    }
    tracks.push(new THREE.QuaternionKeyframeTrack(track.name,track.times.slice(),values));
   }else tracks.push(track);
  }
 }
 return new THREE.AnimationClip(clip.name+(upper?'_up':'_lo'),clip.duration,tracks);
}
export function retargetRigClips(clips,sourceRoot,targetRoot){
 sourceRoot.updateMatrixWorld(true);targetRoot.updateMatrixWorld(true);
 const source=new Map(),target=new Map();
 const targetToSource={
  pelvis:'Hips',spine_01:'Spine',spine_02:'Spine1',spine_03:'Spine2',
  neck_01:'Neck',head:'Head',
  clavicle_l:'LeftShoulder',upperarm_l:'LeftArm',lowerarm_l:'LeftForeArm',hand_l:'LeftHand',
  thumb_01_l:'LeftHandThumb1',thumb_02_l:'LeftHandThumb2',thumb_03_l:'LeftHandThumb3',
  index_01_l:'LeftHandIndex1',index_02_l:'LeftHandIndex2',index_03_l:'LeftHandIndex3',
  middle_01_l:'LeftHandMiddle1',middle_02_l:'LeftHandMiddle2',middle_03_l:'LeftHandMiddle3',
  ring_01_l:'LeftHandRing1',ring_02_l:'LeftHandRing2',ring_03_l:'LeftHandRing3',
  pinky_01_l:'LeftHandPinky1',pinky_02_l:'LeftHandPinky2',pinky_03_l:'LeftHandPinky3',
  clavicle_r:'RightShoulder',upperarm_r:'RightArm',lowerarm_r:'RightForeArm',hand_r:'RightHand',
  thumb_01_r:'RightHandThumb1',thumb_02_r:'RightHandThumb2',thumb_03_r:'RightHandThumb3',
  index_01_r:'RightHandIndex1',index_02_r:'RightHandIndex2',index_03_r:'RightHandIndex3',
  middle_01_r:'RightHandMiddle1',middle_02_r:'RightHandMiddle2',middle_03_r:'RightHandMiddle3',
  ring_01_r:'RightHandRing1',ring_02_r:'RightHandRing2',ring_03_r:'RightHandRing3',
  pinky_01_r:'RightHandPinky1',pinky_02_r:'RightHandPinky2',pinky_03_r:'RightHandPinky3',
  thigh_l:'LeftUpLeg',calf_l:'LeftLeg',foot_l:'LeftFoot',ball_l:'LeftToeBase',
  thigh_r:'RightUpLeg',calf_r:'RightLeg',foot_r:'RightFoot',ball_r:'RightToeBase'
 };
 sourceRoot.traverse(o=>{if(o.isBone&&!source.has(rigBoneKey(o.name)))source.set(rigBoneKey(o.name),o);});
 targetRoot.traverse(o=>{if(o.isBone){const key=targetToSource[rigBoneKey(o.name)]||rigBoneKey(o.name);if(!target.has(key))target.set(key,o);}});
 const sh=source.get('Hips'),dh=target.get('Hips'),sf=source.get('LeftFoot'),df=target.get('LeftFoot');
 if(!sh?.parent||!dh?.parent||!sf||!df)throw new Error('Source and target rigs require Hips/pelvis and LeftFoot/foot_l bones');
 const world=o=>o.getWorldPosition(new THREE.Vector3());
 const sourceLeg=world(sh).y-world(sf).y,targetLeg=world(dh).y-world(df).y;
 if(!(sourceLeg>.1&&targetLeg>.1))throw new Error('Could not measure soldier rig proportions');
 const sourceParentQ=sh.parent.getWorldQuaternion(new THREE.Quaternion());
 const targetParentQ=dh.parent.getWorldQuaternion(new THREE.Quaternion());
 const convertQ=targetParentQ.clone().invert().multiply(sourceParentQ);
 const sourceParent=sh.parent.matrixWorld.clone(),targetParentInv=dh.parent.matrixWorld.clone().invert();
 const q=new THREE.Quaternion(),v=new THREE.Vector3(),ratio=targetLeg/sourceLeg;
 return clips.map(clip=>{
  const tracks=[];
  for(const track of clip.tracks){
   const dot=track.name.lastIndexOf('.'),node=track.name.slice(0,dot),property=track.name.slice(dot+1);
   const destination=target.get(rigBoneKey(node));if(!destination)continue;
   if(property==='quaternion'){
    const values=track.values.slice(),sourceBone=source.get(rigBoneKey(node));
    if(!sourceBone?.parent||!destination.parent)continue;
    const sourceParentQ=sourceBone.parent.getWorldQuaternion(new THREE.Quaternion());
    const targetParentQ=destination.parent.getWorldQuaternion(new THREE.Quaternion());
    const sourceRestWorld=sourceParentQ.clone().multiply(sourceBone.quaternion).normalize();
    const targetRestWorld=targetParentQ.clone().multiply(destination.quaternion).normalize();
    const inverseSourceRest=sourceRestWorld.clone().invert(),inverseTargetParent=targetParentQ.clone().invert();
    for(let i=0;i<values.length;i+=4){
     const sourceAnimatedWorld=sourceParentQ.clone().multiply(q.fromArray(values,i)).normalize();
     const deltaWorld=inverseSourceRest.clone().multiply(sourceAnimatedWorld).normalize();
     const targetAnimatedWorld=targetRestWorld.clone().multiply(deltaWorld).normalize();
     inverseTargetParent.clone().multiply(targetAnimatedWorld).normalize().toArray(values,i);
    }
    tracks.push(new THREE.QuaternionKeyframeTrack(destination.name+'.quaternion',track.times.slice(),values));
   }else if(property==='position'&&rigBoneKey(node)==='Hips'){
    const values=track.values.slice();
    for(let i=0;i<values.length;i+=3)v.fromArray(values,i).applyMatrix4(sourceParent).multiplyScalar(ratio).applyMatrix4(targetParentInv).toArray(values,i);
    tracks.push(new THREE.VectorKeyframeTrack(destination.name+'.position',track.times.slice(),values));
   }
  }
  return new THREE.AnimationClip(clip.name,clip.duration,tracks);
 });
}
export function chooseOperatorAnimationClips(nativeClips=[],retargetedClips=[]){
 const required=['idle','walk','run','jump'];
 const supports=clips=>required.every(name=>clips.some(clip=>clip.name===name));
 if(supports(nativeClips))return{clips:nativeClips,source:'charactercreator-native'};
 if(supports(retargetedClips))return{clips:retargetedClips,source:'mixamo-retarget'};
 throw new Error('No animation set contains the required idle/walk/run/jump locomotion clips');
}

// Jump is optional for the imported soldier. Prefer a real jump/fall loop;
// if the asset has none, keep the loaded rig and use its safe weapon-ready pose
// while airborne instead of rejecting the entire character.
export function chooseNativeJumpClip(clips=[]){
 const byName=new Map(clips.map(clip=>[clip.name,clip]));
 return ['jump_loop','jump','fall_loop','fall','JumpLoop','Jump','Fall','aim_idle','idle']
  .map(name=>byName.get(name)).find(Boolean)||null;
}

export function riggedMotionWeights(player={}){
 const vx=Number(player.vx)||0,vz=Number(player.vz)||0;
 const speed=Math.hypot(vx,vz),yaw=Number(player.yaw)||0;
 // Project world velocity onto the player's local basis.
 // Forward is (-sin(yaw), -cos(yaw)); right is (cos(yaw), -sin(yaw)).
 const forward=-vx*Math.sin(yaw)-vz*Math.cos(yaw);
 const lateral=vx*Math.cos(yaw)-vz*Math.sin(yaw);
 const weights={idle:0,walk:0,run:0,sprint:0,crouchIdle:0,crouchWalk:0,jump:0,walkBack:0,strafeLeft:0,strafeRight:0};
 if(player.grounded===false)weights.jump=1;
 else if(player.crouching||Number(player.eye||1.64)<1.40){
  const moving=Math.max(0,Math.min(1,speed/3.2));weights.crouchIdle=1-moving;weights.crouchWalk=moving;
 }else if(speed<.28)weights.idle=1;
 else if(forward<-.58*speed)weights.walkBack=1;
 else{
  const base=player.sprinting?'sprint':speed<4.4?'walk':'run';
  const strafe=Math.min(.62,Math.abs(lateral)/Math.max(speed,.001)*.78);
  weights[base]=1-strafe;
  if(strafe>.001)weights[lateral<0?'strafeLeft':'strafeRight']=strafe;
 }
 return{speed,forward,lateral,weights};
}

// Give the imported operator the same restrained charcoal / field-ivory palette as
// KINETIC's lobby artwork. Only semantically named parts are recoloured; unknown
// materials are deliberately left untouched.
export function applyOperatorPalette(bodyScene){
 const rules=[
  {pattern:/soldier_elements|patch|insignia|shoulder.?mark/i,color:'#c86d42',roughness:.75,metalness:.08},
  {pattern:/soldier_armor/i,color:'#232a2e',roughness:.58,metalness:.22},
  {pattern:/plate.?carrier|tactical.?vest|armor|armour|vest|chest.?rig|pouch/i,color:'#c8c5b6',roughness:.90,metalness:.02},
  {pattern:/soldier_glass|visor|goggle/i,color:'#2a6e82',roughness:.18,metalness:.75},
  {pattern:/soldier_metal|soldier_iron/i,color:'#3e474d',roughness:.36,metalness:.70},
  {pattern:/hair|brow/i,color:'#252321',roughness:.92,metalness:0},
  {pattern:/skin|body|flesh/i,color:'#a56f51',roughness:.88,metalness:0},
  {pattern:/soldier_fabric/i,color:'#6d614b',roughness:.86,metalness:.02},
  {pattern:/soldier_clothes/i,color:'#2e383b',roughness:.88,metalness:.04},
  {pattern:/jacket|shirt|sleeve|uniform|coat|outerwear|fabric|cloth/i,color:'#343c3b',roughness:.94,metalness:0},
  {pattern:/trouser|pants|jeans|denim|combat.?pant|boot|shoe|glove|strap|belt|holster|pack|bag/i,color:'#242c2a',roughness:.96,metalness:0}
 ];
 const cache=new Map();let recoloured=0,hidden=0;
 bodyScene.traverse(object=>{
  if(!object.isMesh)return;
  const objectName=String(object.name||'');
  if(/helmet|headwear|balaclava|face.?cover|mask/i.test(objectName)){
   object.visible=false;hidden++;return;
  }
  const wasArray=Array.isArray(object.material);
  const materials=wasArray?object.material:[object.material];
  const labels=[objectName,...materials.map(material=>String(material?.name||''))].join(' ');
  const rule=rules.find(candidate=>candidate.pattern.test(labels));
  if(!rule)return;
  const styledMaterials=materials.map(material=>{
   if(!material)return material;
   const key=material.uuid+':'+rule.color;
   if(cache.has(key))return cache.get(key);
   const styled=material.clone();
   if(styled.color)styled.color.set(rule.color);
   if('roughness'in styled)styled.roughness=rule.roughness;
   if('metalness'in styled)styled.metalness=rule.metalness;
   styled.needsUpdate=true;cache.set(key,styled);return styled;
  });
  object.material=wasArray?styledMaterials:styledMaterials[0];
  recoloured++;
 });
 return{recoloured,hidden};
}

const clampRange=(value,min,max)=>Math.max(min,Math.min(max,Number(value)||0));

// The rifle now follows the animated two-hand pose instead of floating at a
// hard-coded chest position. Coordinates are resolved in operator-root space,
// so turning the player does not introduce a world-space offset.
export function updateRiggedWeaponMount(THREE,mount,root,leftHand,rightHand,pose={}){
 if(!mount||!root||!leftHand||!rightHand)return false;
 root.updateMatrixWorld(true);
 const left=root.worldToLocal(leftHand.getWorldPosition(new THREE.Vector3()));
 const right=root.worldToLocal(rightHand.getWorldPosition(new THREE.Vector3()));
 const across=right.clone().sub(left);
 if(across.lengthSq()<1e-4)return false;
 const xAxis=across.normalize();
 const yAxis=new THREE.Vector3(0,1,0).addScaledVector(xAxis,-xAxis.y);
 if(yAxis.lengthSq()<1e-4)return false;
 yAxis.normalize();
 let zAxis=xAxis.clone().cross(yAxis).normalize();
 if(zAxis.z<0){xAxis.negate();zAxis.copy(xAxis).cross(yAxis).normalize();}
 yAxis.crossVectors(zAxis,xAxis).normalize();
 const frame=new THREE.Matrix4().makeBasis(xAxis,yAxis,zAxis);
 const base=new THREE.Quaternion().setFromRotationMatrix(frame);
 const pitch=new THREE.Quaternion().setFromAxisAngle(
  new THREE.Vector3(1,0,0),clampRange(pose.pitch,-1.15,1.15)
 );
 const lean=new THREE.Quaternion().setFromAxisAngle(
  new THREE.Vector3(0,0,1),clampRange(pose.lean,-1,1)*-.10
 );
 mount.position.copy(left.add(right).multiplyScalar(.5));
 mount.position.x+=clampRange(pose.peek,-1,1)*.06;
 mount.quaternion.copy(base).multiply(pitch).multiply(lean);
 return mount.position.toArray().every(Number.isFinite)&&
  mount.quaternion.toArray().every(Number.isFinite);
}

function findRigBone(root,...names){
 const wanted=new Set(names.map(rigBoneKey));let found=null;
 root.traverse(object=>{
  if(!found&&object.isBone&&wanted.has(rigBoneKey(object.name)))found=object;
 });
 return found;
}


export function rebindSkinnedPart(THREE,bodyScene,mesh){
 bodyScene.updateWorldMatrix(true,true);
 mesh.updateWorldMatrix(true,false);
 const targetBones=new Map();
 bodyScene.traverse(object=>{if(object.isBone&&!targetBones.has(object.name))targetBones.set(object.name,object);});
 const original=mesh.skeleton;
 const bones=original.bones.map(bone=>targetBones.get(bone.name));
 if(bones.some(bone=>!bone))throw new Error('Character part rig does not match body');
 const skeleton=new THREE.Skeleton(bones,original.boneInverses.map(matrix=>matrix.clone()));
 mesh.bind(skeleton,mesh.bindMatrix.clone());
 bodyScene.attach(mesh);
 mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;
 return{bones:skeleton.bones.length,skeleton};
}

async function attachSharedRigPart(THREE,loader,bodyScene,url){
 const asset=await loader.loadAsync(url),partScene=asset.scene;
 bodyScene.updateWorldMatrix(true,true);partScene.updateWorldMatrix(true,true);
 let attached=0;
 const meshes=[];
 partScene.traverse(object=>{if(object.isSkinnedMesh)meshes.push(object);});
 if(!meshes.length)throw new Error('Character part has no skinned mesh: '+url);
 for(const mesh of meshes){
  try{rebindSkinnedPart(THREE,bodyScene,mesh);attached++;}
  catch(error){throw new Error('Could not bind character part '+url+': '+error.message);}
 }
 return attached;
}

function addOperatorPlateCarrier(THREE,bodyScene){
 const chest=bodyScene.getObjectByName('spine_03');
 if(!chest)return false;
 const group=new THREE.Group();group.name='kinetic-operator-plate-carrier';
 const ivory=new THREE.MeshStandardMaterial({color:'#c8c5b6',roughness:.90,metalness:.02});
 const dark=new THREE.MeshStandardMaterial({color:'#242c2a',roughness:.94});
 const edge=new THREE.MeshStandardMaterial({color:'#a9a798',roughness:.88});
 const orange=new THREE.MeshStandardMaterial({color:'#bd704b',roughness:.88});
 const add=(name,geometry,material,position,scale)=>{
  const mesh=new THREE.Mesh(geometry,material);mesh.name=name;mesh.position.set(...position);mesh.scale.set(...scale);
  mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);return mesh;
 };
 const box=new THREE.BoxGeometry(1,1,1);
 const capsule=new THREE.CapsuleGeometry(.5,.25,4,10);
 // spine_03 is the upper chest joint; the carrier follows torso breathing and aim motion.
 group.position.set(0,-.015,.035);
 add('operator-front-plate',box,ivory,[0,-.005,.078],[.43,.43,.095]);
 add('operator-back-plate',box,dark,[0,-.005,-.075],[.39,.39,.075]);
 for(const x of [-.155,.155]){
  const strap=add(x<0?'operator-left-shoulder-strap':'operator-right-shoulder-strap',capsule,dark,[x,.18,.015],[.052,.19,.045]);
  strap.rotation.z=x<0?-.13:.13;
  add(x<0?'operator-left-side-cummerbund':'operator-right-side-cummerbund',box,dark,[x*1.43,-.07,0],[.105,.22,.13]);
 }
 for(const [i,x]of [-.145,0,.145].entries()){
  const pouch=add('operator-magazine-pouch-'+(i+1),box,edge,[x,-.125,.135],[.112,.145,.06]);
  pouch.rotation.x=-.04;
  add('operator-magazine-pouch-flap-'+(i+1),box,ivory,[x,-.06,.169],[.10,.035,.012]);
 }
 add('operator-shoulder-identification-patch',box,orange,[-.205,.155,.065],[.055,.055,.012]);
 // A shallow utility belt bridges the lower carrier to the jacket and trousers.
 add('operator-carrier-belt',box,dark,[0,-.255,.035],[.43,.055,.11]);
 chest.add(group);
 return true;
}

// Player-only human rig. The imported tactical soldier is preferred; the procedural rig remains a fallback.
export function buildPlayerView({THREE,scene,agents,muzzleMat,renderer,camera}){
 const agent=agents.create({role:'rifleman',yaw:0});
 agent.root.name='player-agent';agent.root.visible=false;

 const hideDirectMeshes=group=>{for(const child of [...group.children])if(child.isMesh)child.visible=false;};
 hideDirectMeshes(agent.upper);
 agent.head.traverse(o=>{if(o.isMesh)o.visible=false;});
 hideDirectMeshes(agent.hips);
 for(const limb of agent.legs)hideDirectMeshes(limb);
 for(const joint of agent.knees)hideDirectMeshes(joint);

 const sphere=new THREE.SphereGeometry(1,20,16);
 const capsule=new THREE.CapsuleGeometry(.5,.42,6,14);
 const linkGeometry=new THREE.CapsuleGeometry(.5,1,6,14);
 const smallCapsule=new THREE.CapsuleGeometry(.5,.20,5,12);
 const box=new THREE.BoxGeometry(1,1,1);
 const torsoProfile=[
  [0,-.42],[.16,-.42],[.21,-.34],[.235,-.20],[.25,-.04],
  [.295,.16],[.30,.27],[.235,.36],[.13,.40],[0,.40]
 ].map(([radius,y])=>new THREE.Vector2(radius,y));
 const torsoGeometry=new THREE.LatheGeometry(torsoProfile,24);

 const shirt=new THREE.MeshStandardMaterial({color:'#435044',roughness:.96});
 const shirtDark=new THREE.MeshStandardMaterial({color:'#303d34',roughness:.98});
 const pants=new THREE.MeshStandardMaterial({color:'#333d35',roughness:.97});
 const vest=new THREE.MeshStandardMaterial({color:'#2c3931',roughness:.94});
 const vestEdge=new THREE.MeshStandardMaterial({color:'#52604b',roughness:.9});
 const straps=new THREE.MeshStandardMaterial({color:'#495647',roughness:.96});
 const skin=new THREE.MeshStandardMaterial({color:'#a56f51',roughness:.94});
 const helmetMat=new THREE.MeshStandardMaterial({color:'#52624a',roughness:.82,metalness:.025});
 const trim=new THREE.MeshStandardMaterial({color:'#26332d',roughness:.82});
 const lens=new THREE.MeshStandardMaterial({color:'#345451',roughness:.28,metalness:.18});
 const glove=new THREE.MeshStandardMaterial({color:'#202c27',roughness:.98});
 const boot=new THREE.MeshStandardMaterial({color:'#202a27',roughness:.95});
 const sole=new THREE.MeshStandardMaterial({color:'#111b19',roughness:1});
 const accent=new THREE.MeshStandardMaterial({color:'#c1d77f',roughness:.82});

 const add=(parent,geometry,material,name,position,scale,rotation=null)=>{
  const mesh=new THREE.Mesh(geometry,material);mesh.name=name;mesh.position.set(...position);mesh.scale.set(...scale);
  if(rotation)mesh.rotation.set(...rotation);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
 };
 const link=(parent,material,name,a,b,width,depth=width)=>{
  const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b),delta=to.clone().sub(from);
  const mesh=add(parent,linkGeometry,material,name,[0,0,0],[width,delta.length()/2,depth]);
  mesh.position.copy(from).add(to).multiplyScalar(.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());return mesh;
 };

 // Natural torso taper: broader chest and shoulders, narrower waist.
 add(agent.upper,torsoGeometry,shirt,'player-human-torso',[0,1.12,0],[1,1,1]);
 add(agent.upper,smallCapsule,shirtDark,'player-shirt-collar',[0,1.49,0],[.15,.26,.15]);
 add(agent.upper,capsule,vest,'player-chest-rig',[0,1.19,-.145],[.225,.245,.055]);
 for(const x of [-.145,.145]){
  const strap=add(agent.upper,smallCapsule,straps,x<0?'player-harness-left':'player-harness-right',[x,1.22,-.188],[.024,.30,.015]);
  strap.rotation.z=x<0?-.12:.12;
 }
 for(const x of [-.145,0,.145]){
  add(agent.upper,smallCapsule,vestEdge,x<0?'player-chest-pouch-left':x>0?'player-chest-pouch-right':'player-chest-pouch-centre',
   [x,1.075,-.205],[.047,.115,.035]);
 }
 // Compact back panel and field pack; the pack no longer dominates the silhouette.
 add(agent.upper,capsule,shirtDark,'player-back-panel',[0,1.15,.151],[.19,.22,.055]);
 add(agent.upper,capsule,vest,'player-backpack',[0,1.16,.205],[.135,.215,.055]);
 for(const y of [1.08,1.20,1.31])add(agent.upper,box,vestEdge,'player-pack-seam',[0,y,.253],[.18,.012,.009]);
 add(agent.upper,smallCapsule,accent,'player-pack-marker',[0,1.23,.261],[.055,.028,.008]);

 // Belt and pelvis bridge the torso and legs like clothing, not stacked armour blocks.
 add(agent.hips,sphere,pants,'player-pelvis',[0,.005,0],[.205,.112,.145]);
 add(agent.hips,new THREE.TorusGeometry(.195,.022,7,28),trim,'player-utility-belt',[0,.015,0],[1,.8,1],[Math.PI/2,0,0]);
 for(const x of [-.19,.19]){
  add(agent.hips,smallCapsule,vestEdge,x<0?'player-hip-pouch-left':'player-hip-pouch-right',[x,-.005,-.015],[.045,.10,.035]);
 }

 // Rebuild trousers, knee joints and boots inside the existing animated leg groups.
 for(let i=0;i<2;i++){
  const side=i===0?'left':'right',thigh=agent.legs[i],knee=agent.knees[i];
  link(thigh,pants,'player-'+side+'-thigh',[0,0,0],[0,-.35,0],.155,.17);
  add(thigh,smallCapsule,shirtDark,'player-'+side+'-thigh-pocket',[i===0?-.105:.105,-.16,-.105],[.045,.105,.018]);
  link(knee,pants,'player-'+side+'-shin',[0,0,0],[0,-.30,0],.125,.14);
  add(knee,sphere,vestEdge,'player-'+side+'-knee-pad',[0,-.015,-.095],[.118,.09,.035]);
  add(knee,sphere,boot,'player-'+side+'-boot',[0,-.315,-.065],[.137,.082,.205]);
  add(knee,box,sole,'player-'+side+'-boot-sole',[0,-.375,-.06],[.14,.027,.19]);
  for(let n=0;n<3;n++)add(knee,box,vestEdge,'player-'+side+'-boot-lace',[0,-.28+n*.018,-.225],[.075,.006,.006]);
 }

 // Exposed neck and a smaller head/helmet. Face points toward -Z, the weapon direction.
 add(agent.upper,smallCapsule,skin,'player-neck',[0,1.535,0],[.075,.18,.075]);
 const head=agent.head;
 add(head,sphere,skin,'player-human-head',[0,-.018,0],[.128,.165,.123]);
 for(const x of [-.126,.126])add(head,sphere,skin,x<0?'player-ear-left':'player-ear-right',[x,-.02,0],[.027,.045,.035]);
 add(head,sphere,skin,'player-nose',[0,-.012,-.119],[.022,.032,.025]);
 add(head,sphere,shirtDark,'player-face-wrap',[0,-.105,-.095],[.096,.062,.043]);
 for(const x of [-.061,.061]){
  add(head,sphere,lens,x<0?'player-goggle-left':'player-goggle-right',[x,.035,-.103],[.052,.027,.018]);
  add(head,box,trim,x<0?'player-goggle-bridge-left':'player-goggle-bridge-right',[x,.073,-.107],[.058,.012,.012]);
 }
 add(head,box,trim,'player-goggle-frame',[0,.038,-.116],[.265,.055,.022]);
 add(head,sphere,helmetMat,'player-helmet',[0,.125,.012],[.158,.108,.15]);
 add(head,box,helmetMat,'player-helmet-brim',[0,.058,-.098],[.30,.022,.078]);
 add(head,box,trim,'player-helmet-band',[0,.005,.139],[.23,.032,.018]);
 for(const x of [-.12,.12]){
  add(head,box,trim,x<0?'player-helmet-strap-left':'player-helmet-strap-right',[x,-.035,.035],[.014,.14,.018]);
  add(head,sphere,trim,x<0?'player-headset-left':'player-headset-right',[x,-.005,.015],[.035,.052,.046]);
 }
 add(head,smallCapsule,trim,'player-helmet-rail-left',[-.125,.08,0],[.018,.12,.018]);
 add(head,smallCapsule,trim,'player-helmet-rail-right',[.125,.08,0],[.018,.12,.018]);

 // Keep the weapon-ready arm pose and animation, but dress its articulated limbs as sleeves.
 const armEntries=[
  [agent.leftUpper,'player-upper-sleeve-left'],
  [agent.leftArm,'player-forearm-sleeve-left'],
  [agent.pose.getObjectByName('right-upper-arm'),'player-upper-sleeve-right'],
  [agent.pose.getObjectByName('right-forearm'),'player-forearm-sleeve-right']
 ];
 for(const [arm,name]of armEntries){
  if(!arm)continue;arm.name=name;arm.material=shirt;
  if(name.includes('upper')){arm.scale.x*=.92;arm.scale.z*=.92;}
 }
 for(const [side,x,z]of [['left',-.32,-.17],['right',.35,.035]]){
  add(agent.pose,sphere,shirtDark,'player-'+side+'-elbow-pad',[x,-.17,z],[.075,.07,.065]);
 }
 for(const handName of ['left-hand','right-hand']){
  const hand=agent.pose.getObjectByName(handName);if(hand)hand.traverse(o=>{if(o.isMesh)o.material=glove;});
 }

 const holder=new THREE.Group();agent.pose.add(holder);
 const guns=buildWeaponModels({THREE,camera:holder,muzzleMat,displayOnly:true});
 for(const model of guns.values()){
  model.root.position.set(.16,.02,-.23);model.root.scale.setScalar(.72);
  model.root.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;}});
 }
 const medkit=new THREE.Group();agent.pose.add(medkit);medkit.position.set(.08,-.13,-.35);
 add(medkit,box,new THREE.MeshStandardMaterial({color:'#dbe3d8',roughness:.85}),'player-medkit-body',[0,0,0],[.23,.15,.12]);
 const medical=new THREE.MeshStandardMaterial({color:'#66c99e',roughness:.75});
 for(const [w,h]of [[.12,.025],[.025,.10]])add(medkit,box,medical,'player-medkit-cross',[0,0,.064],[w,h,.008]);
 medkit.visible=false;

 const TPP_WEAPON_POSE={
  rifle:{scale:.41,pos:[.13,.0,-.30]},
  smg:{scale:.43,pos:[.12,.0,-.27]},
  shotgun:{scale:.38,pos:[.13,.0,-.30]},
  marksman:{scale:.38,pos:[.13,.0,-.31]},
  lmg:{scale:.36,pos:[.14,-.01,-.31]},
  sidearm:{scale:.44,pos:[.12,.0,-.24]}
 };
 let active=guns.get('rifle'),fireUntil=0;
 const rigged={root:new THREE.Group(),ready:false,prewarmed:false,prewarmMs:0,mixer:null,lowerActions:{},upperActions:{},actionWeights:new Map(),weaponMount:null,body:null,leftHand:null,rightHand:null,handDriven:false,parts:[],animationSource:'none',loadError:null,debugMetrics:null};
 rigged.root.name='player-rigged-operator';rigged.root.visible=false;scene.add(rigged.root);
 const assetRoot=new URL('./assets/characters/',import.meta.url);

 function createRiggedActions(body,clips){
  const clipMap=new Map(clips.map(clip=>[clip.name,clip]));
  const pick=(...names)=>names.map(name=>clipMap.get(name)).find(Boolean)||null;
  const full={
   idle:pick('idle','aim_idle'),walk:pick('walk','aim_walk'),
   run:pick('run','aim_run','walk'),sprint:pick('sprint','run','aim_sprint'),
   crouchIdle:pick('crouch_idle','aim_crouch_idle','idle'),
   crouchWalk:pick('crouch_walk','aim_crouch_walk','walk'),
   walkBack:pick('walk_back','aim_walk_back','walk'),
   strafeLeft:pick('strafe_left','aim_strafe_left','walk'),
   strafeRight:pick('strafe_right','aim_strafe_right','walk'),
   jump:chooseNativeJumpClip(clips)
  };
  const idleRef=pick('aim_idle','idle');
  const hipsTrack=idleRef?.tracks.find(t=>/Hips\.position$/i.test(t.name));
  const baseHips=hipsTrack&&hipsTrack.values.length>=3?[hipsTrack.values[0],hipsTrack.values[1],hipsTrack.values[2]]:null;
  const mixer=new THREE.AnimationMixer(body),lowerActions={},uniqueLower=new Map();
  for(const [name,clip]of Object.entries(full)){
   if(!clip)continue;
   const lower=splitRigClip(clip,false,baseHips);if(!lower.tracks.length)continue;
   const key=clip.name+'_lower';
   let action=uniqueLower.get(key);
   if(!action){action=mixer.clipAction(lower);action.setLoop(THREE.LoopRepeat,Infinity);action.play();action.setEffectiveWeight(0);uniqueLower.set(key,action);}
   lowerActions[name]=action;
  }
  const upperActions={},uniqueUpper=new Map();
  for(const [name,clip]of Object.entries(full)){
   if(!clip)continue;
   const uClip=name==='sprint'?pick('ready_sprint','aim_sprint','sprint'):name==='run'?pick('ready_run','aim_run','run'):name==='walk'?pick('ready_walk','aim_walk','walk'):name==='crouchIdle'?pick('aim_crouch_idle','crouch_idle','ready_idle'):name==='crouchWalk'?pick('aim_crouch_walk','crouch_walk','ready_walk'):pick('ready_idle','aim_idle','idle');
   const upperSplit=splitRigClip(uClip,true);if(!upperSplit.tracks.length)continue;
   const key=uClip.name+'_upper';
   let uAction=uniqueUpper.get(key);
   if(!uAction){uAction=mixer.clipAction(upperSplit);uAction.setLoop(THREE.LoopRepeat,Infinity);uAction.play();uAction.setEffectiveWeight(0);uniqueUpper.set(key,uAction);}
   upperActions[name]=uAction;
  }
  const weaponReadyClip=pick('aim_idle');
  if(!weaponReadyClip)throw new Error('Tactical soldier animation library is missing aim_idle weapon-ready pose');
  const upper=splitRigClip(weaponReadyClip,true);
  if(!upper.tracks.length)throw new Error('Tactical soldier aim_idle clip has no upper-body tracks');
  const upperAction=mixer.clipAction(upper);
  upperAction.setLoop(THREE.LoopRepeat,Infinity);upperAction.play();upperAction.setEffectiveWeight(1);
  if(lowerActions.idle)lowerActions.idle.setEffectiveWeight(1);
  rigged.mixer=mixer;rigged.lowerActions=lowerActions;rigged.upperActions={...upperActions,weaponReady:upperAction};
  rigged.upperAction=upperAction;rigged.weaponReadyPose=weaponReadyClip.name;
  for(const action of new Set([...Object.values(lowerActions),...Object.values(rigged.upperActions)]))rigged.actionWeights.set(action,action.getEffectiveWeight());
 }
 async function loadRiggedOperator(){
  let source=null,bodyScene=null;
  try{
   const [{GLTFLoader},{MeshoptDecoder}]=await Promise.all([
    import('./vendor/GLTFLoader.js?v=31.6'),
    import('./vendor/meshopt_decoder.module.js?v=31.6')
   ]);
   const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
   // Use the complete soldier with its own native animation rig. The separate
   // tactical-suit GLB has an incompatible skeleton and is not retargeted.
   source=await loader.loadAsync(new URL('soldier.glb',assetRoot).href);
   bodyScene=source.scene;
   const clips=source.animations;
   const hasAny=(...names)=>names.some(name=>clips.some(clip=>clip.name===name));
   if(!hasAny('aim_idle','idle'))throw new Error('Soldier model is missing a weapon-ready idle pose');
   if(!hasAny('aim_walk','walk'))throw new Error('Soldier model is missing a walking clip');
   rigged.animationSource='soldier-native';
   rigged.parts=['soldier character'];
   bodyScene.updateMatrixWorld(true);
   const bounds=new THREE.Box3().setFromObject(bodyScene);
   let minY=bounds.min.y,maxY=bounds.max.y;
   bodyScene.traverse(o=>{
    if(o.isBone&&rigBoneKey(o.name)==='HeadTop_End'){
     const y=o.getWorldPosition(new THREE.Vector3()).y;
     if(Number.isFinite(y))maxY=Math.max(maxY,y);
    }
   });
   const height=Math.max(.1,maxY-minY),scale=1.8/height;
   const size=bounds.getSize(new THREE.Vector3());
   rigged.debugMetrics={unscaledHeight:height,scale,bounds:{x:size.x,y:size.y,z:size.z},minY,maxY};
   bodyScene.scale.setScalar(scale);
   bodyScene.position.y=-minY*scale;
   rigged.leftHand=findRigBone(bodyScene,'LeftHand','hand_l');
   rigged.rightHand=findRigBone(bodyScene,'RightHand','hand_r');
   rigged.leftArm=findRigBone(bodyScene,'LeftArm','upperarm_l');
   rigged.handDriven=!!(rigged.leftHand&&rigged.rightHand);
   bodyScene.rotation.y=Math.PI;
   bodyScene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.isSkinnedMesh)o.frustumCulled=false;}});
   rigged.body=bodyScene;
   rigged.root.add(bodyScene);
   createRiggedActions(bodyScene,clips);
   rigged.mixer.update(1/60);
   rigged.mixer.setTime(0);
   const missingActions=['idle','walk','run','jump'].filter(name=>!rigged.lowerActions[name]);
   if(missingActions.length)throw new Error('Soldier model is missing required locomotion clips: '+missingActions.join(', '));
   rigged.weaponMount=new THREE.Group();
   rigged.weaponMount.name='operator-weapon-mount';
   rigged.weaponMount.position.set(0,1.30,0);
   rigged.root.add(rigged.weaponMount);
   for(const [id,model]of guns.entries()){
    const pose=TPP_WEAPON_POSE[id]||TPP_WEAPON_POSE.rifle;
    model.root.position.set(...pose.pos);
    model.root.scale.setScalar(pose.scale);
    model.root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
    rigged.weaponMount.add(model.root);
   }
   const warmStarted=performance.now();
   rigged.root.visible=true;
   const hiddenMeshes=[];
   const isOperatorMesh=object=>rigged.root.getObjectById(object.id)===object;
   try{
    scene.traverse(object=>{if(object.isMesh&&!isOperatorMesh(object)){hiddenMeshes.push([object,object.visible]);object.visible=false;}});
    const warmCamera=camera.clone();
    warmCamera.position.set(rigged.root.position.x+.72,rigged.root.position.y+2.02,rigged.root.position.z+4.2);
    warmCamera.lookAt(rigged.root.position.x,rigged.root.position.y+.95,rigged.root.position.z);
    warmCamera.updateMatrixWorld(true);
    if(renderer&&typeof renderer.compileAsync==='function')await renderer.compileAsync(scene,warmCamera);
    else if(renderer&&typeof renderer.compile==='function')renderer.compile(scene,warmCamera);
    if(renderer){
     const target=new THREE.WebGLRenderTarget(16,16,{depthBuffer:true,stencilBuffer:false});
     const previousTarget=renderer.getRenderTarget(),previousAutoClear=renderer.autoClear;
     const shadowMap=renderer.shadowMap,previousShadowAuto=shadowMap?.autoUpdate,previousShadowNeeds=shadowMap?.needsUpdate;
     try{
      renderer.setRenderTarget(target);renderer.autoClear=true;
      if(shadowMap?.enabled){shadowMap.autoUpdate=true;shadowMap.needsUpdate=true;}
      renderer.render(scene,warmCamera);
     }finally{
      renderer.setRenderTarget(previousTarget);renderer.autoClear=previousAutoClear;
      if(shadowMap){shadowMap.autoUpdate=previousShadowAuto;shadowMap.needsUpdate=previousShadowNeeds;}
      target.dispose();
     }
    }
    rigged.prewarmed=!!renderer;
   }finally{
    for(const [object,visible]of hiddenMeshes)object.visible=visible;
    rigged.root.visible=false;
   }
   rigged.prewarmMs=performance.now()-warmStarted;
   if(!rigged.prewarmed)throw new Error('Operator renderer warm-up could not be completed');
   rigged.ready=true;
   agent.root.visible=false;
   if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent('kinetic:operator-ready',{detail:{
    parts:rigged.parts.slice(),weaponReadyPose:rigged.weaponReadyPose,animationSource:rigged.animationSource,
    prewarmed:rigged.prewarmed,prewarmMs:rigged.prewarmMs,actions:Object.keys(rigged.lowerActions),upperActions:Object.keys(rigged.upperActions)
   }}));
  }catch(error){
   rigged.loadError=String(error);
   console.error('KINETIC human operator failed to load; keeping the complete procedural fallback.',error);
   if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent('kinetic:operator-fallback',{detail:{reason:rigged.loadError}}));
  }
 }
 // Defer the 3.1MB operator model until the page has loaded and gone idle,
 // so it never competes with the title screen artwork or module downloads.
 // start() already refuses politely until isAvailable() turns true.
 if(typeof window==='undefined'||typeof document==='undefined')loadRiggedOperator();
 else{
  const beginLoad=()=>{if(typeof requestIdleCallback==='function')requestIdleCallback(()=>loadRiggedOperator(),{timeout:2000});else setTimeout(loadRiggedOperator,600);};
  if(document.readyState==='complete')beginLoad();else window.addEventListener('load',beginLoad,{once:true});
 }
 return{
  agent,
  isAvailable(){return rigged.ready||!!rigged.loadError;},
  isOperatorReady(){return rigged.ready&&rigged.prewarmed;},
  debugState(){return{
   ready:rigged.ready,prewarmed:rigged.prewarmed,prewarmMs:rigged.prewarmMs,rootVisible:rigged.root.visible,
   rootPosition:rigged.root.position.toArray(),rootRotationY:rigged.root.rotation.y,
   bodyScale:rigged.body?.scale.toArray()||null,bodyPosition:rigged.body?.position.toArray()||null,
   metrics:rigged.debugMetrics,weaponReadyPose:rigged.weaponReadyPose,
   motion:rigged.currentMotion?{speed:rigged.currentMotion.speed,forward:rigged.currentMotion.forward,lateral:rigged.currentMotion.lateral,weights:{...rigged.currentMotion.weights}}:null,
   lowerActions:Object.keys(rigged.lowerActions),lowerWeights:Object.fromEntries(Object.entries(rigged.lowerActions).map(([name,action])=>[name,action.getEffectiveWeight()])),upperActions:Object.keys(rigged.upperActions),upperWeights:Object.fromEntries(Object.entries(rigged.upperActions).map(([name,action])=>[name,action.getEffectiveWeight()])),
   leftHand:rigged.leftHand?.getWorldPosition(new THREE.Vector3()).toArray()||null,
   rightHand:rigged.rightHand?.getWorldPosition(new THREE.Vector3()).toArray()||null
  };},
  muzzlePosition(out){(rigged.ready?rigged.root:agent.root).updateMatrixWorld(true);return active.muzzle.getWorldPosition(out);},
  fire(time){fireUntil=time+.35;},
  hide(){agent.root.visible=false;rigged.root.visible=false;},
  update(p,w,{dt,time,camera,reducedMotion,visible,distance}){
   if(!visible){agent.root.visible=false;rigged.root.visible=false;return;}
   if(rigged.ready){
    agent.root.visible=false;rigged.root.visible=distance>.72;
    rigged.root.position.set(p.x||0,p.y||0,p.z||0);rigged.root.rotation.y=p.yaw||0;
    const motion=riggedMotionWeights(p);rigged.currentMotion=motion;const blend=1-Math.exp(-Math.max(0,dt)*14),targets=new Map();
    rigged.body.rotation.y=Math.PI;
    rigged.body.rotation.x=p.sprinting?-.06:0;
    const wts={...motion.weights};
    if((wts.run>0||wts.sprint>0)&&rigged.lowerActions.strafeLeft===rigged.lowerActions.walk){
     const s=wts.strafeLeft+wts.strafeRight;
     if(s>0){if(wts.sprint>0)wts.sprint+=s;else wts.run+=s;wts.strafeLeft=0;wts.strafeRight=0;}
    }
    for(const [name,action]of Object.entries(rigged.lowerActions)){
     targets.set(action,Math.max(targets.get(action)||0,wts[name]||0));
    }
    const firingReady=time<fireUntil;
    if(firingReady){
     targets.set(rigged.upperAction,1);
    }else{
     for(const [name,action]of Object.entries(rigged.upperActions)){
      if(name==='weaponReady')continue;
      targets.set(action,Math.max(targets.get(action)||0,wts[name]||0));
     }
    }
    for(const [action,current]of rigged.actionWeights){
     const next=current+((targets.get(action)||0)-current)*blend;
     action.setEffectiveWeight(next);rigged.actionWeights.set(action,next);
    }
    const scaleTime=(name,denominator,min,max)=>{
     if(wts[name]<=0)return;
     const value=Math.max(min,Math.min(max,motion.speed/denominator));
     const lower=rigged.lowerActions[name];if(lower)lower.timeScale=value;
     const upper=rigged.upperActions[name];if(upper){upper.timeScale=value;if(lower&&Math.abs(upper.getClip().duration-lower.getClip().duration)<.02)upper.time=lower.time;}
    };
    scaleTime('walk',2.6,.78,1.15);scaleTime('run',5.6,.85,1.20);scaleTime('sprint',7.5,.90,1.25);scaleTime('crouchWalk',1.8,.82,1.15);scaleTime('walkBack',2.6,.78,1.15);scaleTime('strafeLeft',2.8,.80,1.15);scaleTime('strafeRight',2.8,.80,1.15);
    rigged.mixer.update(dt);
    const crouchDrop=Math.max(0,1.64-(p.eye||1.64))*.48;
    const sprintDrop=p.sprinting&&!firingReady?.05:0;
    rigged.weaponMount.position.set((p.peek||0)*.18,1.24-crouchDrop-sprintDrop,0);
    rigged.weaponMount.rotation.set(clampRange(p.pitch,-.7,1.1)-(p.sprinting&&!firingReady?.10:0),0,-(p.lean||0)*.10);

   }else{
    rigged.root.visible=false;agent.root.visible=true;
    agents.update(agent,{...p,id:0,role:'rifleman',state:'active',stance:Math.max(0,(1.64-p.eye)/.4),reloadTime:p.reload,reloadTotal:p.reloadTotal,aimPitch:p.pitch,hit:0},dt,time,camera,reducedMotion);
    agent.root.rotation.y=p.yaw;agent.upper.rotation.z=-p.lean*.18;agent.upper.position.x=(p.peek||0)*.18;
    agent.weapon.visible=false;agent.indicator.visible=false;agent.root.visible=distance>.72;
   }
   medkit.visible=p.healing>0;active=guns.get(w.id)||guns.get('rifle');
   for(const model of guns.values())model.root.visible=model===active&&!p.healing;
   active.setExtended(p.extendedMags);active.muzzle.visible=time<fireUntil;
   const cycle=Math.max(0,w.interval-p.fire);active.animateBolt(p.fire>0?Math.max(0,1-cycle/.07):0);
   const reloadT=p.reload>0?1-p.reload/Math.max(.001,p.reloadTotal):0;
   active.magazine.position.y=-.19-(p.reload>0&&w.id!=='shotgun'?Math.sin(Math.PI*reloadT)*.25:0);
   const pose=TPP_WEAPON_POSE[w.id]||TPP_WEAPON_POSE.rifle,firing=time<fireUntil;
   const baseZ=rigged.ready?pose.pos[2]:-.23;
   active.root.position.x=rigged.ready?pose.pos[0]:0;
   active.root.position.z=baseZ+(firing?.02:0);
   if(active.handguard&&w.id==='shotgun')active.handguard.position.z=p.fire>0&&cycle>.10&&cycle<.42?Math.sin((cycle-.10)/.32*Math.PI)*.18:0;
   if(p.sprinting){agent.pose.rotation.x=-.4;agent.upper.rotation.x=-.12;}
   if(p.healing){agent.pose.rotation.x=-.55;agent.head.rotation.x=.25;}
   if(!p.grounded){for(const leg of agent.legs)leg.rotation.x=-.25;for(const knee of agent.knees)knee.rotation.x=.75;}
  }
 };
}
