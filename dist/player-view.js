import {buildWeaponModels} from './weapons-view.js?v=22.4';
// Player-only human rig. Enemy templates and the shared animation groups remain intact.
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
 return{
  agent,
  muzzlePosition(out){agent.root.updateMatrixWorld(true);return active.muzzle.getWorldPosition(out);},
  fire(time){fireUntil=time+.055;},
  hide(){agent.root.visible=false;},
  update(p,w,{dt,time,camera,reducedMotion,visible,distance}){
   if(!visible){agent.root.visible=false;return;}
   agents.update(agent,{...p,id:0,role:'rifleman',state:'active',stance:Math.max(0,(1.64-p.eye)/.4),reloadTime:p.reload,reloadTotal:p.reloadTotal,aimPitch:p.pitch,hit:0},dt,time,camera,reducedMotion);
   agent.root.rotation.y=p.yaw;agent.upper.rotation.z=-p.lean*.18;agent.upper.position.x=(p.peek||0)*.18;
   agent.weapon.visible=false;agent.indicator.visible=false;agent.root.visible=visible&&distance>.72;
   medkit.visible=p.healing>0;active=guns.get(w.id)||guns.get('rifle');
   for(const model of guns.values())model.root.visible=model===active&&!p.healing;
   active.setExtended(p.extendedMags);active.muzzle.visible=time<fireUntil;
   const cycle=Math.max(0,w.interval-p.fire);active.animateBolt(p.fire>0?Math.max(0,1-cycle/.07):0);
   const reloadT=p.reload>0?1-p.reload/Math.max(.001,p.reloadTotal):0;
   active.magazine.position.y=-.19-(p.reload>0&&w.id!=='shotgun'?Math.sin(Math.PI*reloadT)*.25:0);
   active.root.position.z=-.23+(time<fireUntil?.025:0);
   if(active.handguard&&w.id==='shotgun')active.handguard.position.z=p.fire>0&&cycle>.10&&cycle<.42?Math.sin((cycle-.10)/.32*Math.PI)*.18:0;
   if(p.sprinting){agent.pose.rotation.x=-.4;agent.upper.rotation.x=-.12;}
   if(p.healing){agent.pose.rotation.x=-.55;agent.head.rotation.x=.25;}
   if(!p.grounded){for(const leg of agent.legs)leg.rotation.x=-.25;for(const knee of agent.knees)knee.rotation.x=.75;}
  }
 };
}
