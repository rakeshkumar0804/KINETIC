import {TRAINING_WORLD,RANGE_LANES,GRENADE_RINGS,TRAINING_STATIONS} from './world-training.js?v=32.8';
import {batchMeshSiblings} from './render-budget.js?v=31.6';

export function buildTrainingGround({THREE,scene,box,cylinder,ring,label:makeLabel,mat,materials}){
 const label=(...args)=>{const sign=makeLabel(...args);sign.traverse(o=>{if(o.isMesh)o.material.side=THREE.FrontSide;});return sign;};
 const root=new THREE.Group();root.name='training-ground';scene.add(root);
 scene.background=new THREE.Color('#afc9d1');scene.fog=new THREE.Fog('#afc9d1',85,175);
 scene.add(new THREE.HemisphereLight('#d3ebf0','#82755f',2));
 const sun=new THREE.DirectionalLight('#ffebcc',3.2);sun.position.set(-28,55,28);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-48,right:48,top:58,bottom:-58,near:1,far:150});sun.shadow.bias=-.0003;sun.shadow.normalBias=.04;scene.add(sun,sun.target);
 mat('rangeConcrete','#c8c5b8',.05,.94);mat('rangeSteel','#344b50',.4,.65);mat('rangeTeal','#438c86',.15,.72);mat('rangeOrange','#ea9b50',.1,.68);mat('rangePaint','#f5e5be',0,.95);mat('rangeDark','#283d43',.25,.78);mat('rangeSand','#a59c81',0,1);mat('rangeScreen','#75dfcd',.15,.5,'#55cbb5',.6);
 let seed=1721;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d');ctx.fillStyle='#c8c5b8';ctx.fillRect(0,0,256,256);for(let i=0;i<5000;i++){ctx.fillStyle=i%2?'#252b2b12':'#ffeedc18';ctx.fillRect(rand()*256,rand()*256,rand()*2+1,rand()*2+1);}const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(14,16);materials.rangeConcrete.map=texture;
 box(0,-.22,-8,76,.44,80,materials.rangeConcrete,root).castShadow=false;
 box(0,-.55,-8,190,.3,180,materials.rangeSand,root).castShadow=false;
 for(const c of TRAINING_WORLD.COVER){const material=c.kind==='support'||c.kind==='bench'?materials.rangeSteel:c.kind==='backstop'?materials.rangeDark:c.kind==='terminal'?materials.rangeTeal:c.kind==='barrier'?materials.rangeTeal:materials.rangeConcrete;box(c.x,c.h/2,c.z,c.w,c.h,c.d,material,root);
  if(c.kind==='backstop')box(c.x,2.5,c.z,5.1,.12,.32,materials.rangeOrange,root);
  if(c.kind==='terminal'){box(c.x,1.22,c.z+.34,.62,.23,.025,materials.rangeScreen,root);label('F / STATION',c.x,1.7,c.z+.35,1.8,.22,'#c8ffec','#213b3c',90);}
  if(c.kind==='wall'&&c.h>3)box(c.x,c.h-.35,c.z,c.w+.03,.16,c.d+.03,materials.rangeTeal,root);
 }
 for(const roof of TRAINING_WORLD.ROOFS){box(roof.x,roof.y,roof.z,roof.w,.28,roof.d,materials.rangeSteel,root);for(let x=roof.x-roof.w/2+.5;x<roof.x+roof.w/2;x+=2)box(x,roof.y-.3,roof.z,.12,.35,roof.d,materials.rangeDark,root);box(roof.x,roof.y-.17,roof.z,roof.w-2,.025,.08,materials.rangeScreen,root);}
 box(-16,.018,19,25,.025,.22,materials.rangeOrange,root);box(19,.018,18,28,.025,.22,materials.rangeOrange,root);box(20,.018,-7,28,.025,.22,materials.rangeOrange,root);
 for(const lane of RANGE_LANES){const {x,z,distance}=lane;
  const sign=label(distance+' M',x,.035,15,3.3,.8,'#274d51',null,100);sign.rotation.x=-Math.PI/2;
  label(String(distance).padStart(2,'0')+' / PRECISION',x,3.1,z-2,6,.55,'#ecf3e3','#344d50',78);
  for(let zz=18-distance;zz<18;zz+=5)box(x,.022,zz,5,.025,.035,materials.rangePaint,root);
 }
 label('01 / DISTANCE LANES',-16,4.9,19.4,21,.8,'#f4ebce','#30494c',85);
 label('02 / TRACKING + REFLEX',19,4.9,19.4,24,.8,'#d6f3eb','#30494c',85);
 label('03 / UTILITY YARD',20,4.1,-1.3,18,.75,'#f4ebce','#30494c',85).rotation.y=Math.PI;
 label('02 / TRACKING + REFLEX',20,4.1,-.7,18,.75,'#d6f3eb','#30494c',85);
 label('NBS / TRAINING FACILITY',-16,5.2,-38,25,1.1,'#e9ead5','#30494c',85);
 label('RECOIL WALL',-32,3,6.3,6,.45,'#eef0de','#30494c',80);
 // Wall grid stays on the actual collision face; bullet marks show the spray.
 for(let i=-3;i<=3;i++)box(-32+i,.0+1.65,6.27,.018,2.6,.015,materials.rangePaint,root);
 for(let y=.4;y<3;y+=.4)box(-32,y,6.27,6,.018,.015,materials.rangePaint,root);
 for(const x of [7,13,19,25,31]){box(x,.025,5,2,.035,1.5,materials.rangeDark,root);box(x,.035,5.8,2,.025,.06,materials.rangeOrange,root);}
 box(19,.03,5,29,.05,.06,materials.rangeSteel,root);
 for(const r of GRENADE_RINGS){for(const [radius,colour]of [[5,materials.rangePaint],[3,materials.rangeOrange],[1.5,materials.rangeTeal]]){const mesh=ring(r.x,.05,r.z,radius,.055,colour,root);mesh.rotation.x=-Math.PI/2;}const marker=label(r.label,r.x,.07,r.z,3,.8,'#edf2dc','#38716e',100);marker.rotation.x=-Math.PI/2;}
 const walk=label('ARMORY  /  T STATIONS  /  B REFILL',-15,.04,28,24,1,'#355454',null,82);walk.rotation.x=-Math.PI/2;
 label('ALL SIX WEAPONS',-32,2.8,27.1,6,.5,'#e5f5e7','#30494c',75);
 for(const x of [-34,-32,-30]){box(x,1.02,27,1.35,.14,.22,materials.rangeDark,root);box(x-.65,1.08,27,.55,.07,.07,materials.rangeSteel,root);box(x+.2,1.11,27,.1,.18,.15,materials.rangeOrange,root);}
 for(const station of TRAINING_STATIONS)label(station.name.toUpperCase(),station.x,2.15,station.z+.36,3.9,.3,'#eff9e3','#30494c',78);
 // Low-cost scenery outside the collision boundary.
 const mountainMat=new THREE.MeshStandardMaterial({color:'#859991',roughness:1});for(let i=0;i<12;i++){const m=new THREE.Mesh(new THREE.ConeGeometry(12+rand()*15,16+rand()*23,5),mountainMat);m.position.set(-100+i*18,5,-78-rand()*15);m.rotation.y=rand()*3;root.add(m);}
 batchMeshSiblings(THREE,root);
 const dust=new THREE.Group();scene.add(dust);
 return{sun,dust,environment:{update(){}}};
}

// Five reusable mannequins cover every drill, including pop-up targets.
export function buildTrainingTargets({THREE,scene}){
 const root=new THREE.Group();root.name='range-targets';scene.add(root);
 const torso=new THREE.BoxGeometry(.68,1.37,.56),head=new THREE.SphereGeometry(.245,16,10),base=new THREE.BoxGeometry(.85,.05,.72),ringGeo=new THREE.TorusGeometry(.18,.014,6,24),headRing=new THREE.TorusGeometry(.12,.012,6,20),healthGeo=new THREE.PlaneGeometry(.7,.035);
 const dark=new THREE.MeshStandardMaterial({color:'#304b50',roughness:.75}),edge=new THREE.MeshBasicMaterial({color:'#ffce82'}),green=new THREE.MeshBasicMaterial({color:'#a6f1d2'});
 const slots=Array.from({length:5},()=>{const group=new THREE.Group(),paint=new THREE.MeshStandardMaterial({color:'#e0a165',roughness:.7,emissive:'#ffb36a',emissiveIntensity:0});root.add(group);
  const body=new THREE.Mesh(torso,paint);body.position.y=.735;body.castShadow=true;group.add(body);
  const skull=new THREE.Mesh(head,dark);skull.position.y=1.62;skull.castShadow=true;group.add(skull);
  const stand=new THREE.Mesh(base,dark);stand.position.y=.025;group.add(stand);
  const bull=new THREE.Mesh(ringGeo,edge);bull.position.set(0,1.04,.29);group.add(bull);
  const eye=new THREE.Mesh(headRing,edge);eye.position.set(0,1.62,.22);group.add(eye);
  const bar=new THREE.Mesh(healthGeo,green);bar.position.set(0,2,.01);group.add(bar);group.visible=false;return{group,paint,bar};});
 return{prepare(renderer,camera){const visible=root.visible;root.visible=true;for(const s of slots)s.group.visible=true;const ready=renderer.compileAsync(scene,camera);for(const s of slots)s.group.visible=false;root.visible=visible;return ready;},update(g,visible,camera){root.visible=visible;slots.forEach((s,i)=>{const e=g.training&&g.enemies[i];s.group.visible=!!e&&e.hp>0;if(!e)return;s.group.position.set(e.x,e.y,e.z);s.paint.emissiveIntensity=e.hit>0?.8:0;s.bar.scale.x=Math.max(0,e.hp/e.maxHp);s.bar.quaternion.copy(camera.quaternion);});}};
}
