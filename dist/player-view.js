import {buildWeaponModels} from './weapons-view.js?v=22.4';
import {GLTFLoader} from './vendor/GLTFLoader.js?v=26.1';
import {MeshoptDecoder} from './vendor/meshopt_decoder.module.js?v=26.1';

const rigBoneKey=name=>name.replace(/^mixamorig:?/,'').replace(/_\\d+$/,'');
const RIG_UPPER=/Spine|Neck|Head|Shoulder|Arm|Hand|Thumb|Index|Middle|Ring|Pinky/;
function splitRigClip(clip,upper){
 const tracks=clip.tracks.filter(track=>{
  const bone=track.name.split('.')[0];
  if(bone.includes('Hips'))return !upper;
  return upper?RIG_UPPER.test(bone):!RIG_UPPER.test(bone);
 });
 return new THREE.AnimationClip(clip.name+(upper?'_up':'_lo'),clip.duration,tracks);
}
function retargetRigClips(clips,sourceRoot,targetRoot){
 sourceRoot.updateMatrixWorld(true);targetRoot.updateMatrixWorld(true);
 const source=new Map(),target=new Map();
 sourceRoot.traverse(o=>{if(o.isBone&&!source.has(rigBoneKey(o.name)))source.set(rigBoneKey(o.name),o);});
 targetRoot.traverse(o=>{if(o.isBone&&!target.has(rigBoneKey(o.name)))target.set(rigBoneKey(o.name),o);});
 const sh=source.get('Hips'),dh=target.get('Hips'),sf=source.get('LeftFoot'),df=target.get('LeftFoot');
 if(!sh?.parent||!dh?.parent||!sf||!df)throw new Error('Mixamo rig requires Hips and LeftFoot bones');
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
    const values=track.values.slice();
    if(rigBoneKey(node)==='Hips')for(let i=0;i<values.length;i+=4)q.fromArray(values,i).premultiply(convertQ).toArray(values,i);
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
export function riggedMotionWeights(player={}){
 const speed=Math.hypot(Number(player.vx)||0,Number(player.vz)||0);
 const weights={idle:0,walk:0,run:0,sprint:0,crouchIdle:0,crouchWalk:0,jump:0};
 if(player.grounded===false)weights.jump=1;
 else if(player.crouching||Number(player.eye||1.64)<1.40){
  const moving=Math.max(0,Math.min(1,speed/3.2));weights.crouchIdle=1-moving;weights.crouchWalk=moving;
 }else if(player.sprinting)weights.sprint=1;
 else if(speed<.28)weights.idle=1;
 else if(speed<4.4)weights.walk=1;
 else weights.run=1;
 return{speed,weights};
}

// Give the imported operator the same restrained charcoal / field-ivory palette as
// KINETIC's lobby artwork. Only semantically named parts are recoloured; unknown
// materials are deliberately left untouched.
export function applyOperatorPalette(bodyScene){
 const rules=[
  {pattern:/patch|insignia|shoulder.?mark/i,color:'#bd704b',roughness:.88,metalness:.02},
  {pattern:/plate.?carrier|tactical.?vest|armor|armour|vest|chest.?rig|pouch/i,color:'#c8c5b6',roughness:.90,metalness:.02},
  {pattern:/jacket|shirt|sleeve|uniform|coat|outerwear|fabric|cloth/i,color:'#343c3b',roughness:.94,metalness:0},
  {pattern:/trouser|pants|combat.?pant|boot|shoe|glove|strap|belt|holster|pack|bag/i,color:'#242c2a',roughness:.96,metalness:0}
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
 const zAxis=xAxis.clone().cross(yAxis).normalize();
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

// Player-only human rig. The imported tactical soldier is preferred; the procedural rig remains a fallback.
export function buildPlayerView({THREE,scene,agents,muzzleMat}){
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
 const skin=new THREE.MeshStandardMaterial({color:'#b47f61',roughness:.96});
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

 let active=guns.get('rifle'),fireUntil=0;
 const rigged={root:new THREE.Group(),ready:false,mixer:null,lowerActions:{},upperAction:null,actionWeights:new Map(),weaponMount:null,body:null,leftHand:null,rightHand:null,handDriven:false};
 rigged.root.name='player-rigged-operator';rigged.root.visible=false;scene.add(rigged.root);
 const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
 const assetRoot=new URL('./assets/characters/',import.meta.url);

 function createRiggedActions(body,clips){
  const clipMap=new Map(clips.map(clip=>[clip.name,clip]));
  const pick=(...names)=>names.map(name=>clipMap.get(name)).find(Boolean)||null;
  const full={
   idle:pick('aim_idle','idle'),
   walk:pick('aim_walk','walk'),
   run:pick('aim_run','run','aim_walk','walk'),
   sprint:pick('aim_sprint','sprint','aim_run','run'),
   crouchIdle:pick('aim_crouch_idle','crouch_idle','aim_idle','idle'),
   crouchWalk:pick('aim_crouch_walk','crouch_walk','aim_walk','walk'),
   jump:pick('jump_loop','jump','aim_idle','idle')
  };
  const mixer=new THREE.AnimationMixer(body),lowerActions={},upperClip=pick('aim_idle','idle');
  const unique=new Map();
  for(const [name,clip]of Object.entries(full)){
   if(!clip)continue;
   const split=splitRigClip(clip,false);if(!split.tracks.length)continue;
   const key=clip.name+'_lower';
   let action=unique.get(key);
   if(!action){action=mixer.clipAction(split);action.setLoop(THREE.LoopRepeat,Infinity);action.play();action.setEffectiveWeight(0);unique.set(key,action);}
   lowerActions[name]=action;
  }
  let upperAction=null;
  if(upperClip){
   const upper=splitRigClip(upperClip,true);
   if(upper.tracks.length){upperAction=mixer.clipAction(upper);upperAction.setLoop(THREE.LoopRepeat,Infinity);upperAction.play();upperAction.setEffectiveWeight(1);}
  }
  if(lowerActions.idle)lowerActions.idle.setEffectiveWeight(1);
  rigged.mixer=mixer;rigged.lowerActions=lowerActions;rigged.upperAction=upperAction;
  for(const action of new Set([...Object.values(lowerActions),...(upperAction?[upperAction]:[])]))rigged.actionWeights.set(action,action.getEffectiveWeight());
 }
 async function loadRiggedOperator(){
  let source=null,bodyScene=null;
  try{
   source=await loader.loadAsync(new URL('soldier.glb',assetRoot).href);
   bodyScene=source.scene;let clips=source.animations;
   try{
    const tactical=await loader.loadAsync(new URL('soldier_tac.glb',assetRoot).href);
    const retargeted=retargetRigClips(source.animations,source.scene,tactical.scene);
    if(retargeted.some(clip=>clip.tracks.length)){
     bodyScene=tactical.scene;clips=retargeted;
    }
   }catch(error){
    console.warn('KINETIC tactical body retarget unavailable; using the rigged base soldier.',error);
   }
   bodyScene.updateMatrixWorld(true);
   const bounds=new THREE.Box3().setFromObject(bodyScene);
   let minY=bounds.min.y,maxY=bounds.max.y;
   bodyScene.traverse(o=>{
    if(o.isBone&&rigBoneKey(o.name)==='HeadTop_End'){
     const y=o.getWorldPosition(new THREE.Vector3()).y;if(Number.isFinite(y))maxY=Math.max(maxY,y);
    }
   });
   const height=Math.max(.1,maxY-minY),scale=1.8/height;
   bodyScene.scale.setScalar(scale);bodyScene.position.y=-minY*scale;bodyScene.rotation.y=Math.PI;
   bodyScene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.isSkinnedMesh)o.frustumCulled=false;}});
   rigged.body=bodyScene;rigged.root.add(bodyScene);
   rigged.palette=applyOperatorPalette(bodyScene);
   rigged.leftHand=findRigBone(bodyScene,'LeftHand','LeftHandIndex1');
   rigged.rightHand=findRigBone(bodyScene,'RightHand','RightHandIndex1');
   rigged.handDriven=!!(rigged.leftHand&&rigged.rightHand);
   createRiggedActions(bodyScene,clips);
   rigged.weaponMount=new THREE.Group();rigged.weaponMount.name='operator-weapon-mount';
   rigged.weaponMount.position.set(0,1.30,0);rigged.root.add(rigged.weaponMount);
   for(const model of guns.values()){
    model.root.position.set(rigged.handDriven?0:.16,rigged.handDriven?0:.02,rigged.handDriven?0:-.23);model.root.scale.setScalar(.72);
    model.root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
    rigged.weaponMount.add(model.root);
   }
   rigged.ready=true;rigged.root.visible=false;agent.root.visible=false;
   if(bodyScene!==source.scene)source.scene.traverse(o=>{
    if(o.isMesh){o.geometry?.dispose?.();for(const material of(Array.isArray(o.material)?o.material:[o.material])){for(const value of Object.values(material||{}))if(value?.isTexture)value.dispose();material?.dispose?.();}}
   });
  }catch(error){
   console.error('KINETIC rigged operator failed to load; keeping the procedural fallback.',error);
  }
 }
 loadRiggedOperator();
 return{
  agent,
  muzzlePosition(out){(rigged.ready?rigged.root:agent.root).updateMatrixWorld(true);return active.muzzle.getWorldPosition(out);},
  fire(time){fireUntil=time+.055;},
  hide(){agent.root.visible=false;rigged.root.visible=false;},
  update(p,w,{dt,time,camera,reducedMotion,visible,distance}){
   if(!visible){agent.root.visible=false;rigged.root.visible=false;return;}
   if(rigged.ready){
    agent.root.visible=false;rigged.root.visible=distance>.72;
    rigged.root.position.set(p.x||0,p.y||0,p.z||0);rigged.root.rotation.y=p.yaw||0;
    if(!rigged.handDriven){
     rigged.weaponMount.position.set((p.peek||0)*.18,1.30-Math.max(0,1.64-(p.eye||1.64))*.48,0);
     rigged.weaponMount.rotation.set(p.pitch||0,0,-(p.lean||0)*.10);
    }
    const motion=riggedMotionWeights(p),blend=1-Math.exp(-Math.max(0,dt)*9),targets=new Map();
    for(const [name,action]of Object.entries(rigged.lowerActions))targets.set(action,Math.max(targets.get(action)||0,motion.weights[name]||0));
    for(const [action,current]of rigged.actionWeights){
     const target=action===rigged.upperAction?1:(targets.get(action)||0),next=current+(target-current)*blend;
     action.setEffectiveWeight(next);rigged.actionWeights.set(action,next);
    }
    const scaleTime=(name,denominator,min,max)=>{
     const action=rigged.lowerActions[name];if(action&&motion.weights[name]>0)action.timeScale=Math.max(min,Math.min(max,motion.speed/denominator));
    };
    scaleTime('walk',1.8,.75,1.8);scaleTime('run',4.8,.75,1.65);scaleTime('sprint',6.2,.8,1.7);scaleTime('crouchWalk',1.6,.8,1.8);
    rigged.mixer.update(dt);
    if(rigged.handDriven&&!updateRiggedWeaponMount(THREE,rigged.weaponMount,rigged.root,rigged.leftHand,rigged.rightHand,p)){
     rigged.handDriven=false;
     rigged.weaponMount.position.set((p.peek||0)*.18,1.30-Math.max(0,1.64-(p.eye||1.64))*.48,0);
     rigged.weaponMount.rotation.set(p.pitch||0,0,-(p.lean||0)*.10);
     for(const model of guns.values())model.root.position.set(.16,.02,-.23);
    }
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
   active.root.position.z=(rigged.ready&&rigged.handDriven?0:-.23)+(time<fireUntil?.025:0);
   if(active.handguard&&w.id==='shotgun')active.handguard.position.z=p.fire>0&&cycle>.10&&cycle<.42?Math.sin((cycle-.10)/.32*Math.PI)*.18:0;
   if(p.sprinting){agent.pose.rotation.x=-.4;agent.upper.rotation.x=-.12;}
   if(p.healing){agent.pose.rotation.x=-.55;agent.head.rotation.x=.25;}
   if(!p.grounded){for(const leg of agent.legs)leg.rotation.x=-.25;for(const knee of agent.knees)knee.rotation.x=.75;}
  }
 };
}
