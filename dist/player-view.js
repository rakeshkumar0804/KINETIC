import {buildWeaponModels} from './weapons-view.js?v=22.4';
// One permanent player rig and four pooled weapon views; switching allocates nothing.
export function buildPlayerView({THREE,scene,agents,muzzleMat}){
 const agent=agents.create({role:'rifleman',yaw:0}),finishes=new Map();
 agent.root.name='player-agent';agent.root.visible=false;
 agent.root.traverse(o=>{if(!o.isMesh)return;const hex=o.material.color?.getHexString();const colour={'9b5140':'#344c5a','41494b':'#26343f','303c40':'#172b35','d5a16f':'#a9d77b'}[hex];if(colour){if(!finishes.has(o.material)){const m=o.material.clone();m.color.set(colour);finishes.set(o.material,m);}o.material=finishes.get(o.material);}});
 // Keep the added tactical helmet visible from the rear TPP camera.
 agent.head.traverse(o=>{if(o.isMesh&&o.material.color?.getHexString()==='2d2928')o.visible=false;});
 const holder=new THREE.Group();agent.pose.add(holder);
 const guns=buildWeaponModels({THREE,camera:holder,muzzleMat,displayOnly:true});
 for(const model of guns.values()){
  model.root.position.set(.16,.02,-.23);model.root.scale.setScalar(.72);
  model.root.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;}});
 }
 const packMaterial=new THREE.MeshStandardMaterial({color:'#263b3d',roughness:.96}),packTrim=new THREE.MeshStandardMaterial({color:'#455449',roughness:.94});
 const pack=new THREE.Mesh(new THREE.CapsuleGeometry(.20,.22,5,16),packMaterial);pack.name='player-backpack';pack.position.set(0,1.19,.235);pack.scale.set(.88,.78,.52);pack.castShadow=true;agent.upper.add(pack);
 for(const x of [-.125,.125]){const pocket=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),packTrim);pocket.name=x<0?'player-pack-pocket-left':'player-pack-pocket-right';pocket.position.set(x,1.12,.284);pocket.scale.set(.065,.105,.052);pocket.castShadow=true;agent.upper.add(pocket);}
 for(const x of [-.105,.105]){const strap=new THREE.Mesh(new THREE.BoxGeometry(.025,.29,.012),packTrim);strap.name=x<0?'player-pack-strap-left':'player-pack-strap-right';strap.position.set(x,1.19,.327);strap.castShadow=true;agent.upper.add(strap);}
 const packFlap=new THREE.Mesh(new THREE.CapsuleGeometry(.075,.045,4,12),packTrim);packFlap.name='player-pack-flap';packFlap.position.set(0,1.31,.331);packFlap.scale.set(1,.75,.22);agent.upper.add(packFlap);
 const patch=new THREE.Mesh(new THREE.BoxGeometry(.14,.035,.012),new THREE.MeshStandardMaterial({color:'#c4e68a',roughness:.8}));patch.position.set(0,1.25,.356);agent.upper.add(patch);
 // Distinct playable-operator silhouette: helmet, eye protection, face wrap and chest rig.
 const helmetMat=new THREE.MeshStandardMaterial({color:'#46584b',roughness:.76,metalness:.06}),trimMat=new THREE.MeshStandardMaterial({color:'#26312e',roughness:.72,metalness:.08}),lensMat=new THREE.MeshStandardMaterial({color:'#365b58',roughness:.24,metalness:.34}),maskMat=new THREE.MeshStandardMaterial({color:'#26332f',roughness:.91});
 const helmet=new THREE.Mesh(new THREE.SphereGeometry(1,18,12),helmetMat);helmet.name='player-helmet';helmet.position.set(0,.135,.01);helmet.scale.set(.17,.105,.16);helmet.castShadow=true;agent.head.add(helmet);
 const brim=new THREE.Mesh(new THREE.BoxGeometry(.32,.026,.12),helmetMat);brim.position.set(0,.085,-.085);brim.castShadow=true;agent.head.add(brim);
 const rearBand=new THREE.Mesh(new THREE.BoxGeometry(.24,.046,.026),trimMat);rearBand.name='player-helmet-band';rearBand.position.set(0,.015,.145);rearBand.castShadow=true;agent.head.add(rearBand);
 for(const x of [-.118,.118]){const strap=new THREE.Mesh(new THREE.BoxGeometry(.018,.145,.022),trimMat);strap.name=x<0?'player-helmet-strap-left':'player-helmet-strap-right';strap.position.set(x,-.035,.05);strap.rotation.z=x<0?-.18:.18;strap.castShadow=true;agent.head.add(strap);}
 const frame=new THREE.Mesh(new THREE.BoxGeometry(.275,.052,.032),trimMat);frame.name='player-goggle-frame';frame.position.set(0,.044,-.158);frame.castShadow=true;agent.head.add(frame);
 for(const x of [-.061,.061]){const lens=new THREE.Mesh(new THREE.BoxGeometry(.103,.027,.009),lensMat);lens.position.set(x,.044,-.179);agent.head.add(lens);}
 const wrap=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),maskMat);wrap.name='player-face-wrap';wrap.position.set(0,-.073,-.145);wrap.scale.set(.105,.062,.034);wrap.castShadow=true;agent.head.add(wrap);
 for(const x of [-.142,.142]){const ear=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),trimMat);ear.position.set(x,.005,-.005);ear.scale.set(.029,.047,.052);ear.castShadow=true;agent.head.add(ear);}
 const fabricMat=new THREE.MeshStandardMaterial({color:'#35473d',roughness:.97}),shoulderMat=new THREE.MeshStandardMaterial({color:'#43564a',roughness:.93});
 const shoulderGeo=new THREE.SphereGeometry(1,18,14);
 for(const x of [-.245,.245]){const cap=new THREE.Mesh(shoulderGeo,shoulderMat);cap.name=x<0?'player-shoulder-left':'player-shoulder-right';cap.position.set(x,1.365,.006);cap.scale.set(.135,.105,.15);cap.castShadow=true;agent.upper.add(cap);}
 const sleeveGeo=new THREE.CapsuleGeometry(.105,.17,5,14),axis=new THREE.Vector3(0,1,0);
 for(const [name,a,b] of [['player-upper-sleeve-left',[-.245,.075,0],[-.32,-.17,-.17]],['player-upper-sleeve-right',[.245,.075,0],[.35,-.16,.035]]]){const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b),delta=to.clone().sub(from),sleeve=new THREE.Mesh(sleeveGeo,fabricMat);sleeve.name=name;sleeve.position.copy(from).add(to).multiplyScalar(.5);sleeve.quaternion.setFromUnitVectors(axis,delta.clone().normalize());sleeve.scale.y=Math.max(.6,(delta.length()-.21)/.37);sleeve.castShadow=true;agent.pose.add(sleeve);}
 const rigMat=new THREE.MeshStandardMaterial({color:'#293630',roughness:.9,metalness:.03}),chest=new THREE.Mesh(new THREE.BoxGeometry(.34,.24,.045),rigMat);chest.name='player-chest-rig';chest.position.set(0,1.17,-.238);chest.castShadow=true;agent.upper.add(chest);
 for(const x of [-.12,.12]){const strap=new THREE.Mesh(new THREE.BoxGeometry(.038,.30,.022),trimMat);strap.position.set(x,1.18,-.27);strap.castShadow=true;agent.upper.add(strap);}
 for(const x of [-.11,0,.11]){const pouch=new THREE.Mesh(new THREE.BoxGeometry(.062,.075,.045),rigMat);pouch.position.set(x,1.025,-.276);pouch.castShadow=true;agent.upper.add(pouch);}

 const medkit=new THREE.Group();agent.pose.add(medkit);medkit.position.set(.08,-.13,-.35);
 const kit=new THREE.Mesh(new THREE.BoxGeometry(.23,.15,.12),new THREE.MeshStandardMaterial({color:'#dbe3d8',roughness:.85}));medkit.add(kit);
 const medical=new THREE.MeshStandardMaterial({color:'#66c99e',roughness:.75});
 for(const [w,h] of [[.12,.025],[.025,.10]]){const cross=new THREE.Mesh(new THREE.BoxGeometry(w,h,.008),medical);cross.position.z=.064;medkit.add(cross);}medkit.visible=false;
 let active=guns.get('rifle'),fireUntil=0;
 return{
  agent,
  muzzlePosition(out){agent.root.updateMatrixWorld(true);return active.muzzle.getWorldPosition(out);},
  fire(time){fireUntil=time+.055;},
  hide(){agent.root.visible=false;},
  update(p,w,{dt,time,camera,reducedMotion,visible,distance}){
   if(!visible){agent.root.visible=false;return;}
   agents.update(agent,{...p,id:0,role:'rifleman',state:'active',stance:Math.max(0,(1.64-p.eye)/.4),reloadTime:p.reload,reloadTotal:p.reloadTotal,aimPitch:p.pitch,hit:0},dt,time,camera,reducedMotion);
   agent.root.rotation.y=p.yaw;agent.upper.rotation.z=-p.lean*.24;agent.upper.position.x=(p.peek||0)*.18;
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
