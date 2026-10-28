import {buildWeaponModels} from './weapons-view.js?v=22.4';
// One permanent player rig and four pooled weapon views; switching allocates nothing.
export function buildPlayerView({THREE,scene,agents,muzzleMat}){
 const agent=agents.create({role:'rifleman',yaw:0}),finishes=new Map();
 agent.root.name='player-agent';agent.root.visible=false;
 agent.root.traverse(o=>{if(!o.isMesh)return;const hex=o.material.color?.getHexString();const colour={'9b5140':'#344c5a','41494b':'#26343f','303c40':'#172b35','d5a16f':'#a9d77b'}[hex];if(colour){if(!finishes.has(o.material)){const m=o.material.clone();m.color.set(colour);finishes.set(o.material,m);}o.material=finishes.get(o.material);}});
 const holder=new THREE.Group();agent.pose.add(holder);
 const guns=buildWeaponModels({THREE,camera:holder,muzzleMat,displayOnly:true});
 for(const model of guns.values()){
  model.root.position.set(.16,.02,-.23);model.root.scale.setScalar(.68);
  model.root.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;}});
 }
 const pack=new THREE.Mesh(new THREE.BoxGeometry(.28,.32,.14),new THREE.MeshStandardMaterial({color:'#243943',roughness:.92}));pack.position.set(0,1.18,.24);pack.castShadow=true;agent.upper.add(pack);
 const patch=new THREE.Mesh(new THREE.BoxGeometry(.14,.035,.012),new THREE.MeshStandardMaterial({color:'#c4e68a',roughness:.8}));patch.position.set(0,1.25,.317);agent.upper.add(patch);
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
   agent.root.rotation.y=p.yaw;agent.upper.rotation.z=-p.lean*.16;agent.upper.position.x=(p.peek||0)*.7;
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
