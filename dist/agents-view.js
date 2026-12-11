import {enemyProfile,ENEMY_PROFILES} from './enemy-profiles.js?v=30.0';

// Original stylized human agents. Templates share their geometry and materials
// across reinforcements; articulated limbs remain separate for live posing.
export function buildAgentModels({THREE,scene}){
 const geometries=new Set(),materials=new Set(),templates=new Map(),live=new Set();
 const own=g=>(geometries.add(g),g),material=(colour,roughness=.88,metalness=0)=>{const m=new THREE.MeshStandardMaterial({color:colour,roughness,metalness});materials.add(m);return m;};
 const sphere=own(new THREE.SphereGeometry(1,20,16)),capsule=own(new THREE.CapsuleGeometry(.5,1,6,16));
 const cylinder=own(new THREE.CylinderGeometry(.5,.5,1,18)),torsoGeo=own(new THREE.CylinderGeometry(.5,.39,1,18));
 const box=own(new THREE.BoxGeometry(1,1,1)),ringGeo=own(new THREE.TorusGeometry(.10,.012,6,24));
 const metal=material('#475057',.48,.45),edge=material('#909b9d',.42,.55),black=material('#172329'),rubber=material('#1e292c'),eyeWhite=material('#c7ccc2'),iris=material('#222c2c'),lip=material('#815b4e');
 const flashMat=new THREE.MeshBasicMaterial({color:'#ffcf86',transparent:true,opacity:.92,depthWrite:false});materials.add(flashMat);
 const warningMat=new THREE.MeshBasicMaterial({color:'#ffc784'});materials.add(warningMat);
 const flashGeo=own(new THREE.ConeGeometry(.08,.24,6));flashGeo.rotateX(-Math.PI/2);
 const up=new THREE.Vector3(0,1,0),from=new THREE.Vector3(),to=new THREE.Vector3(),delta=new THREE.Vector3();
 function mesh(parent,g,m,x,y,z,w,h,d,name){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=o.receiveShadow=true;if(name)o.name=name;parent.add(o);return o;}
 const oval=(p,m,x,y,z,w,h,d,name)=>mesh(p,sphere,m,x,y,z,w/2,h/2,d/2,name);
 const block=(p,m,x,y,z,w,h,d,name)=>mesh(p,box,m,x,y,z,w,h,d,name);
 const tube=(p,m,x,y,z,w,h,d,name)=>mesh(p,cylinder,m,x,y,z,w,h,d,name);
 function group(parent,name,x=0,y=0,z=0){const g=new THREE.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g;}
 function setLink(o,a,b,width,depth=width){from.set(...a);to.set(...b);delta.copy(to).sub(from);o.position.copy(from).add(to).multiplyScalar(.5);o.quaternion.setFromUnitVectors(up,delta.clone().normalize());o.scale.set(width,delta.length()/2,depth);}
 function link(parent,m,a,b,width,depth,name){const o=mesh(parent,capsule,m,0,0,0,1,1,1,name);setLink(o,a,b,width,depth);return o;}
 // Merge static details by finish, keeping faces and pouches inexpensive to draw.
 function mergeParts(parent){
  const buckets=new Map();for(const o of [...parent.children])if(o.isMesh){o.updateMatrix();const g=o.geometry.clone().applyMatrix4(o.matrix),flat=g.index?g.toNonIndexed():g;g!==flat&&g.dispose();const list=buckets.get(o.material)||[];list.push(flat);buckets.set(o.material,list);parent.remove(o);}
  for(const [m,list]of buckets){let count=0;for(const g of list)count+=g.attributes.position.count;const positions=new Float32Array(count*3),normals=new Float32Array(count*3);let offset=0;
   for(const g of list){positions.set(g.attributes.position.array,offset);normals.set(g.attributes.normal.array,offset);offset+=g.attributes.position.array.length;g.dispose();}
   const g=own(new THREE.BufferGeometry());g.setAttribute('position',new THREE.BufferAttribute(positions,3));g.setAttribute('normal',new THREE.BufferAttribute(normals,3));g.computeBoundingSphere();mesh(parent,g,m,0,0,0,1,1,1);
  }
 }
 function makeHand(parent,name,m,x,y,z){const h=group(parent,name,x,y,z);oval(h,m,0,0,0,.09,.11,.09);for(let n=0;n<4;n++)oval(h,m,-.029+n*.019,-.021,-.035,.018,.063,.037);oval(h,m,-.049,.008,.005,.028,.065,.035).rotation.z=-.5;mergeParts(h);return h;}
 for(const role of Object.keys(ENEMY_PROFILES)){
  const profile=enemyProfile(role),heavy=role==='heavy'||role==='juggernaut',fast=role==='rusher',sniper=role==='marksman';
  const skin=material(heavy?'#b98261':fast?'#c99574':sniper?'#8d604d':'#c18b69',.94),hair=material(fast?'#332622':'#2d2928'),cloth=material(profile.jacket),pants=material(profile.trousers),armour=material(profile.armour),accent=material(profile.accent),glove=material('#41443d');
  const root=new THREE.Group();root.name='agent-'+role;if(role==='juggernaut')root.scale.setScalar(1.16);const rig=group(root,'rig'),upper=group(rig,'upper'),hips=group(rig,'hips',0,.82,0);
  // A tapered jacket, soft shoulders, utility vest and an exposed collar/neck.
  mesh(upper,torsoGeo,cloth,0,1.15,0,heavy?.57:.49,.53,.31);
  oval(upper,cloth,-.245,1.37,0,.23,.22,.28);oval(upper,cloth,.245,1.37,0,.23,.22,.28);
  tube(upper,skin,0,1.48,0,.13,.18,.13);oval(upper,cloth,0,1.43,.015,.33,.075,.29);
  oval(upper,armour,0,1.15,-.148,heavy?.49:.40,heavy?.46:.37,.14);oval(upper,armour,0,1.18,.158,.39,.39,.12);
  for(const x of [-.18,.18]){block(upper,armour,x,1.37,-.11,.06,.22,.09).rotation.z=x>0?-.12:.12;block(upper,armour,x,1.37,.12,.06,.20,.07);}
  block(upper,accent,-.105,1.29,-.228,.095,.034,.008);block(upper,black,.10,1.23,-.221,.06,.095,.025);tube(upper,black,.115,1.34,-.21,.012,.12,.012);
  for(const x of [-.135,0,.135]){oval(upper,armour,x,1.055,-.208,.108,.18,.07);block(upper,accent,x,1.11,-.247,.072,.018,.008);}
  oval(upper,cloth,0,.89,.025,.40,.17,.29);tube(upper,black,0,.88,0,.43,.065,.32);block(upper,edge,0,.88,-.169,.065,.048,.014);
  if(sniper){oval(upper,cloth,0,1.46,-.02,.36,.15,.32);for(const x of [-.14,.14])oval(upper,cloth,x,.73,.14,.24,.40,.13);}
  if(heavy){for(const x of [-.27,.27])oval(upper,armour,x,1.36,-.015,.22,.19,.30);for(const x of [-.12,0,.12])block(upper,accent,x,1.19,-.226,.07,.015,.012);}
  mergeParts(upper);
  const head=group(upper,'head',0,1.63,-.005);
  oval(head,skin,0,0,0,.285,.385,.29);oval(head,skin,0,-.122,-.023,.215,.105,.23);
  for(const x of [-.148,.148])oval(head,skin,x,.003,.008,.037,.078,.052);
  oval(head,skin,0,-.012,-.148,.046,.083,.055);oval(head,skin,0,-.039,-.161,.060,.032,.035);
  for(const x of [-.062,.062]){oval(head,eyeWhite,x,.038,-.128,.048,.021,.019);oval(head,iris,x,.038,-.140,.014,.018,.008);block(head,hair,x,.068,-.129,.056,.013,.015).rotation.z=x<0?-.06:.06;}
  oval(head,lip,0,-.091,-.136,.070,.013,.013);
  if(heavy){oval(head,armour,0,.140,.008,.34,.22,.33);block(head,armour,0,.098,-.148,.28,.038,.08);for(const x of [-.154,.154])oval(head,black,x,-.005,.026,.045,.115,.09);link(head,black,[.15,-.025,-.02],[.075,-.076,-.17],.012,.012);}
  else{
   oval(head,hair,0,.142,.021,.305,.16,.29);oval(head,hair,0,.064,.108,.29,.23,.08);
   for(const x of [-.134,.134])oval(head,hair,x,.082,.018,.025,.15,.14);
   if(fast){oval(head,hair,0,.19,.12,.11,.11,.12);oval(head,hair,0,.12,.19,.09,.20,.10).rotation.x=-.25;}
   else if(sniper){oval(head,cloth,0,.15,.02,.32,.19,.32);block(head,accent,.08,.10,-.133,.044,.04,.016);}
   else{oval(head,hair,.02,.155,-.095,.21,.08,.10).rotation.z=-.15;oval(head,hair,0,-.132,-.11,.115,.041,.035);}
  }
  mergeParts(head);
  oval(hips,pants,0,-.01,.01,.41,.23,.31);for(const x of [-.21,.21])oval(hips,armour,x,-.07,.035,.09,.20,.15);mergeParts(hips);
  for(const [side,x]of [['left',-.14],['right',.14]]){
   const thigh=group(hips,side+'-thigh',x,-.02,0);link(thigh,pants,[0,0,0],[0,-.36,0],heavy?.20:.185,.20);oval(thigh,cloth,x<0?-.075:.075,-.18,.01,.055,.15,.15);mergeParts(thigh);
   const knee=group(thigh,side+'-knee',0,-.36,0);link(knee,pants,[0,0,0],[0,-.31,0],.155,.16);oval(knee,armour,0,-.012,-.075,.15,.13,.065);oval(knee,rubber,0,-.335,-.038,.17,.16,.29);block(knee,black,0,-.402,-.035,.17,.035,.29);for(const y of [-.29,-.32,-.35])block(knee,edge,0,y,-.145,.085,.009,.01);mergeParts(knee);
  }
  const pose=group(upper,'pose',0,1.30,0);
  link(pose,cloth,[-.245,.075,0],[-.32,-.17,-.17],.16,.17,'left-upper-arm');
  link(pose,fast||sniper?skin:cloth,[-.32,-.17,-.17],[.12,-.07,-.55],.12,.13,'left-forearm');
  link(pose,cloth,[.245,.075,0],[.35,-.16,.035],.16,.17,'right-upper-arm');
  link(pose,fast?skin:cloth,[.35,-.16,.035],[.18,-.10,-.20],.12,.13,'right-forearm');
  oval(pose,accent,-.32,-.04,-.08,.17,.075,.17);makeHand(pose,'left-hand',glove,.12,-.07,-.55);makeHand(pose,'right-hand',glove,.18,-.10,-.20);
  const gun=group(pose,'weapon',.18,-.07,-.25),end=-(profile.muzzle-.25);
  block(gun,metal,0,.01,-.01,heavy?.14:.105,.115,fast?.31:.40);block(gun,black,0,-.055,.015,.095,.04,.31);block(gun,edge,.055,.025,-.035,.008,.028,.10);
  block(gun,rubber,0,-.13,.10,.075,.18,.085).rotation.x=-.2;block(gun,black,0,.015,.245,.065,.075,.23);block(gun,rubber,0,-.025,.35,.09,.18,.055);block(gun,metal,0,.045,.27,.10,.055,.17);
  const front=fast?-.22:-.27;block(gun,metal,0,.012,front,.105,.095,fast?.16:.23);
  for(let n=0;n<4;n++){block(gun,black,0,.076,.10-n*.09,.10,.018,.035);for(const x of [-.055,.055])block(gun,black,x,.016,front+.07-n*.044,.012,.036,.018);}
  const barrel=tube(gun,metal,0,.018,(front+end)/2,.033,Math.abs(end-front),.033);barrel.rotation.x=Math.PI/2;
  tube(gun,black,0,.018,end+.035,.047,.07,.047).rotation.x=Math.PI/2;
  block(gun,black,0,.10,front-.035,.022,.067,.025);
  if(sniper){tube(gun,black,0,.16,-.08,.082,.31,.082).rotation.x=Math.PI/2;tube(gun,edge,0,.16,-.24,.10,.05,.10).rotation.x=Math.PI/2;block(gun,black,0,.22,-.08,.04,.05,.04);}
  else{const optic=mesh(gun,ringGeo,black,0,.14,.03,.39,.39,.39);block(gun,black,0,.09,.03,.07,.025,.09);}
  if(heavy){for(const x of [-.055,.055])link(gun,black,[x,-.03,-.30],[x*1.8,-.10,-.50],.018,.018);block(gun,black,.085,.08,-.01,.06,.04,.18);}
  mergeParts(gun);
  const magazine=group(gun,'magazine',0,-.13,-.075);block(magazine,heavy?cloth:black,0,0,0,heavy?.16:fast?.055:.08,heavy?.20:fast?.24:.21,heavy?.18:fast?.065:.115).rotation.x=fast?0:.12;block(magazine,metal,0,-.11,.01,heavy?.17:.085,.022,heavy?.19:.12);mergeParts(magazine);
  const fire=group(gun,'fire',0,.018,end);const flash=mesh(fire,flashGeo,flashMat,0,0,-.10,1,1,1);flash.castShadow=flash.receiveShadow=false;fire.visible=false;
  const indicator=mesh(root,ringGeo,warningMat,0,2.01,0,1,1,1,'indicator');indicator.castShadow=indicator.receiveShadow=false;indicator.visible=false;
  templates.set(role,root);
 }
 function create(e){
  const root=(templates.get(e.role)||templates.get('rifleman')).clone(true);scene.add(root);live.add(root);
  const get=name=>root.getObjectByName(name),agent={root,rig:get('rig'),upper:get('upper'),hips:get('hips'),head:get('head'),pose:get('pose'),weapon:get('weapon'),magazine:get('magazine'),fire:get('fire'),indicator:get('indicator'),leftHand:get('left-hand'),leftArm:get('left-forearm'),leftUpper:get('left-upper-arm'),legs:[get('left-thigh'),get('right-thigh')],knees:[get('left-knee'),get('right-knee')],fireUntil:0,yaw:e.yaw,gait:0,posePitch:0,poseRoll:0};
  root.rotation.y=e.yaw;return agent;
 }
 return {
  create,
  remove(agent){scene.remove(agent.root);live.delete(agent.root);},
  update(b,e,dt,time,camera,reducedMotion=false){
   b.root.position.set(e.x,e.y,e.z);const turn=Math.atan2(Math.sin(e.yaw-b.yaw),Math.cos(e.yaw-b.yaw));b.yaw+=turn*(1-Math.exp(-dt*14));b.root.rotation.y=b.yaw;
   if(e.hp<=0){const fall=Math.min(1,e.deadFor*2.8);b.rig.rotation.z=fall*1.46;b.rig.rotation.x=-fall*.35;b.rig.position.y=-fall*.17;b.root.visible=e.deadFor<4;b.indicator.visible=b.fire.visible=false;return;}
   b.root.visible=true;const speed=Math.hypot(e.vx,e.vz),moving=Math.min(1,speed/3),stance=e.stance||0,loading=e.reloadTime>0;
   b.gait+=speed*dt*2.6;const stride=b.gait+e.id,forward=(-Math.sin(e.yaw)*e.vx-Math.cos(e.yaw)*e.vz)/Math.max(.01,speed),side=(Math.cos(e.yaw)*e.vx-Math.sin(e.yaw)*e.vz)/Math.max(.01,speed),walk=Math.sin(stride)*moving;
   b.upper.position.y=-stance*.4+(reducedMotion?0:Math.sin(time*2.2+e.id)*.004);b.hips.position.y=.82-stance*.24;
   b.upper.rotation.x=e.hit>0?.075:speed>4.5?-.10:0;b.upper.rotation.z=Math.sin(e.yaw)*e.vx*.006+Math.cos(e.yaw)*e.vz*.006;
   for(let n=0;n<2;n++){const phase=n?-walk:walk;b.legs[n].rotation.x=phase*.46*forward-stance*.42;b.legs[n].rotation.z=phase*.24*side;b.knees[n].rotation.x=Math.max(0,-phase)*.65+stance*.82;}
   const profile=enemyProfile(e.role),reloadT=loading?1-e.reloadTime/(e.reloadTotal||profile.reload):0,reach=loading?Math.sin(Math.PI*Math.min(1,reloadT*1.15)):0;
   const desiredPitch=loading?-.32:e.state==='evading'||e.state==='retreating'?-.25:(e.aimPitch||0);b.posePitch+=(desiredPitch-b.posePitch)*(1-Math.exp(-dt*14));b.poseRoll+=((loading?-.10:0)-b.poseRoll)*(1-Math.exp(-dt*14));b.pose.rotation.x=b.posePitch;b.pose.rotation.z=b.poseRoll;
   b.weapon.position.z=-.25+(time<b.fireUntil?.045:0);b.magazine.position.y=-.13-reach*.10;
   const hand=loading?[.13-reach*.10,-.12-reach*.25,-.30+reach*.20]:[.12,-.07,e.role==='rusher'?-.44:-.55];
   b.leftHand.position.set(...hand);setLink(b.leftArm,[-.32,-.17,-.17],hand,.12,.13);
   b.head.rotation.y=loading?-.10:0;b.head.rotation.x=loading?.10:-(e.aimPitch||0)*.25;
   b.fire.visible=time<b.fireUntil;b.indicator.visible=e.state==='aiming'||e.deploy>0;b.indicator.lookAt(camera.position);b.indicator.scale.setScalar(.80+Math.min(1,e.aim||0)*.45);
  },
  prepare(renderer,camera){for(const root of templates.values())scene.add(root);const ready=renderer.compileAsync(scene,camera);for(const root of templates.values())scene.remove(root);return ready;},
  dispose(){for(const root of live)scene.remove(root);live.clear();for(const g of geometries)g.dispose();for(const m of materials)m.dispose();}
 };
}
