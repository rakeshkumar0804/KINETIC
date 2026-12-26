import {buildCitadel} from './citadel-view.js?v=33.5';
import {buildSubstation} from './substation-view.js?v=33.5';
import {buildTrainingGround} from './training-view.js?v=33.5';
import {buildCombatAcademy} from './combat-training-view.js?v=33.5';
import {batchMeshSiblings} from './render-budget.js?v=31.6';
import {buildRamp} from './terrain-view.js?v=31.6';
import {ARENA as G_ARENA,COVER as G_COVER,PLATFORMS as G_PLATFORMS,RAMPS as G_RAMPS,ROOFS as G_ROOFS} from './world.js?v=31.6';
import {buildFoundry} from './foundry.js?v=34.8';
import {buildEnvironment} from './environment.js?v=34.8';
import {MAP} from './world.js?v=31.6';
import {buildExpedition} from './expedition-view.js?v=35.1';
export function buildLevel(args){
 if(MAP.combatTraining)return buildCombatAcademy(args);
 if(MAP.training)return buildTrainingGround(args);
 if(MAP.id==='citadel')return buildCitadel(args);
 if(MAP.id==='substation')return buildSubstation(args);
 if(MAP.id!=='district')return buildExpedition(args);
 return buildDistrict(args);
}
// Exported so the lobby can render a real preview capture of District 09
// while another map is loaded; layout defaults to the loaded map's data.
export function buildDistrict(args){
 const {THREE,scene,box,cylinder,ring,label,mat,materials,rotors,hazardMat,layout}=args;
 const ARENA=layout?.ARENA||G_ARENA,COVER=layout?.COVER||G_COVER,PLATFORMS=layout?.PLATFORMS||G_PLATFORMS,RAMPS=layout?.RAMPS||G_RAMPS,ROOFS=layout?.ROOFS||G_ROOFS;
 const existing=new Set(scene.children);
 scene.add(new THREE.HemisphereLight('#a9c5d4','#514637',1.35));
 const sun=new THREE.DirectionalLight('#ffd09b',3.6);sun.position.set(-52,42,28);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-72,right:72,top:78,bottom:-78,near:1,far:180});sun.shadow.bias=-.0003;sun.shadow.normalBias=.055;scene.add(sun,sun.target);
 const fill=new THREE.DirectionalLight('#8dafc5',.45);fill.position.set(24,18,-40);scene.add(fill);
 mat('asphalt','#535b5e',.02,.98);mat('sand','#b8ad97',0,1);mat('cargoBlue','#426b7d',.16,.78);mat('cargoOrange','#bc6849',.13,.82);mat('cargoWhite','#aeb7b1',.1,.85);mat('roof','#6c7b80',.24,.8);mat('glass','#588492',.4,.5);mat('yellow','#eac482',.05,.8);mat('brick','#957c67',.05,.93);
 const w=ARENA.x1-ARENA.x0,d=ARENA.z1-ARENA.z0;
 box(0,-.25,0,w,.5,d,materials.floor);box(0,-.6,0,260,.5,260,materials.sand);
 box(0,.008,0,17,.016,d-1,materials.asphalt);for(const z of [36,22,-25,-51])box(0,.015,z,w-1,.025,8,materials.asphalt);
 for(const x of [-40,36])box(x,.008,0,7,.016,106,materials.asphalt);
 for(const x of [-9,9])box(x,.025,0,.12,.018,d-1,materials.pale);
 for(let z=-50;z<54;z+=10)box(0,.03,z,.16,.02,2.5,materials.yellow);
 // Painted turning lanes and loading marks keep the scale readable at ground level.
 for(const x of [-39,36])for(let z=-46;z<49;z+=12)box(x,.027,z,.14,.018,2,materials.pale);
 for(let x=-12;x<=12;x+=2)box(x,.03,49,.7,.02,3,materials.pale);
 for(const x of [ARENA.x0-.4,ARENA.x1+.4]){box(x,1.1,0,.8,2.2,d+1,materials.wall);for(let z=-52;z<=52;z+=8){box(x,2.3,z,.1,2.3,.1,materials.edge);box(x,3.4,z,.06,.06,8,materials.edge);}}
 for(const z of [ARENA.z0-.4,ARENA.z1+.4]){box(0,1.1,z,w+1,2.2,.8,materials.wall);box(0,3.4,z,w,.07,.07,materials.edge);for(let x=-44;x<=44;x+=8)box(x,2.3,z,.1,2.3,.1,materials.edge);}
 for(const c of COVER){if(c.kind==='wreck'||c.kind==='support'||c.kind==='furnace')continue;const root=new THREE.Group();root.position.set(c.x,c.y||0,c.z);scene.add(root);const index=Math.abs(Math.round(c.x+c.z)),cargo=[materials.cargoBlue,materials.cargoOrange,materials.cargoWhite][index%3],base=c.kind==='wall'||c.kind==='barrier'?materials.wall:c.kind==='cargo'?cargo:materials.steel;
  if(c.kind==='tank'){cylinder(0,c.h/2,0,Math.min(c.w,c.d)/2,c.h,materials.cargoWhite,root,18);for(const y of [.3,c.h-.3])ring(0,y,0,Math.min(c.w,c.d)/2+.03,.08,materials.orange,root).rotation.x=Math.PI/2;box(c.w*.43,c.h*.5,0,.3,c.h,.3,materials.dark,root);continue;}
  box(0,c.h/2,0,c.w,c.h,c.d,base,root);
  if(c.kind==='wall'){box(0,.35,0,c.w+.04,.7,c.d+.04,materials.dark,root);box(0,c.h-.15,0,c.w+.08,.16,c.d+.08,materials.edge,root);continue;}
  box(0,c.h-.04,0,c.w+.06,.09,c.d+.06,materials.edge,root);
  if(c.kind==='cargo'){
   for(let level=0;level<c.h;level+=3.1){box(0,level+.08,0,c.w+.05,.13,c.d+.05,materials.edge,root);const n=Math.ceil(c.w/.65);for(let j=0;j<n;j++){const x=-c.w/2+.18+j*(c.w-.36)/Math.max(1,n-1);for(const z of [-c.d/2-.02,c.d/2+.02])box(x,level+1.55,z,.045,2.9,.04,base,root).castShadow=false;}for(const x of [-c.w/2+.09,c.w/2-.09])box(x,level+1.55,0,.10,3.1,c.d+.04,materials.edge,root);box(c.w*.25,level+2.3,c.d/2+.035,.65,.28,.035,materials.pale,root);}
   for(const z of [-c.d/2+.1,c.d/2-.1])for(const x of [-c.w/2-.025,c.w/2+.025])box(x,c.h/2,z,.045,c.h-.15,.045,materials.edge,root);
  }else if(c.kind==='barrier'){box(0,c.h-.2,c.d/2+.02,c.w-.12,.22,.025,hazardMat,root);box(0,.1,0,c.w+.08,.2,c.d+.08,materials.dark,root);}
  else{for(let j=0;j<5;j++)box(-c.w*.32+j*c.w*.16,c.h*.5,c.d/2+.025,.065,c.h*.6,.04,materials.edge,root);box(0,c.h*.8,c.d/2+.03,c.w*.65,.06,.04,materials.teal,root);}
 }
 for(const r of ROOFS){box(r.x,r.y,r.z,r.w,.3,r.d,materials.roof);for(let x=r.x-r.w/2+1;x<r.x+r.w/2;x+=2)box(x,r.y+.18,r.z,.045,.07,r.d-.2,materials.edge);for(const z of [r.z-r.d/2+.4,r.z+r.d/2-.4])box(r.x,r.y-.4,z,r.w-.3,.3,.24,materials.dark);}
 // Raised dock: the rendered wedge exactly matches collision and ray geometry.
 for(const p of PLATFORMS)box((p.x0+p.x1)/2,p.h/2,(p.z0+p.z1)/2,p.x1-p.x0,p.h,p.z1-p.z0,materials.wall);
 for(const r of RAMPS)buildRamp({THREE,scene,box},r,materials.wall,materials.yellow);
 // Gantry, warehouse roofs, pipes and industrial landmarks above combat lanes.
 for(const x of [-21,21]){box(x,7,-43,.6,14,.65,materials.orange);box(x,13.7,-39,.6,.5,12,materials.orange);}for(const z of [-43,-34])box(0,14,z,43,.55,.7,materials.orange);for(let x=-20;x<=20;x+=5)box(x,14,-38.5,.12,.12,9,materials.edge);
 box(-4,12.6,-38.5,4,1.6,2.7,materials.yellow);cylinder(-4,10.5,-38.5,.035,2.6,materials.edge);ring(-4,9.1,-38.5,.3,.06,materials.yellow);
 for(const x of [-39,-29]){cylinder(x,9,-28,1.0,7,materials.brick);cylinder(x,12.6,-28,1.14,.35,materials.edge);}
 for(const x of [32,40]){const pipe=cylinder(x,5.1,9,.19,18,materials.orange);pipe.rotation.x=Math.PI/2;for(const z of [1,17]){box(x,2.5,z,.24,5.0,.24,materials.dark);box(x,4.95,z,.54,.14,.28,materials.edge);}}
 for(const z of [-44,-10,25,48])for(const x of [-46,46]){box(x,5,z,.2,10,.2,materials.dark);box(x-Math.sign(x)*.8,9.9,z,1.8,.16,.6,materials.edge);box(x-Math.sign(x)*.8,9.8,z,1.5,.08,.5,materials.light);}
 for(const x of [-7.2,7.2])box(x,5.5,-44.8,.15,4.0,.15,materials.dark);
 label('CARGO OVERLOOK',-41,3.7,35.78,8,.7,'#f2d1ac','#39484b',90);
 label('SERVICE // HIGH GROUND',35.5,4.25,-14.75,8,.75,'#dcefe9','#304b4a',70);label('WEST // COVERED ROUTE',-42.5,3,-.15,7,.65,'#e6e4cc','#354549',74);
 label('RELAY / 09',0,4.15,-3.7,5.8,.8,'#eef0dd','#34434a',100);label('PUMP / SERVICE',22,4.45,-1.3,9,.9,'#edf0de','#39494f',90);label('FOUNDRY',-34,5,-12.1,10,1.1,'#f6dec4','#4a463c',100);label('FREIGHT / 02',36.5,5.65,-25.5,10,1.1,'#e4f1f1','#344c59',100);label('NORTH // OVERLOOK',0,7.3,-44.8,14,1.2,'#f4e8cf','#475057',95);
 for(const [text,x,z,w] of [['DEPLOYMENT',0,51,9],['CARGO / WEST',-23,38,9],['PUMP YARD',30,30,8],['KEEP CLEAR',0,-35,6]]){const sign=label(text,x,.045,z,w,.85,'#ece5cc',null,86);sign.rotation.x=-Math.PI/2;}
 for(const r of [{x:-34,z:-23,y:6.2},{x:36,z:-37,y:6.7},{x:0,z:-10,y:4.9}]){box(r.x,r.y,r.z,3,.08,.6,materials.light);const light=new THREE.PointLight('#ffd3a2',14,14,2);light.position.set(r.x,r.y-.7,r.z);scene.add(light);}
 // Relay turbine stays animated; other repeated boxes are instanced below.
 const fanRoot=new THREE.Group();fanRoot.position.set(0,3.8,-15.65);scene.add(fanRoot);ring(0,0,.1,.9,.1,materials.edge,fanRoot);const fan=new THREE.Group();fanRoot.add(fan);for(let i=0;i<8;i++){const a=i/8*Math.PI*2,b=box(-Math.sin(a)*.45,Math.cos(a)*.45,0,.23,.6,.08,materials.pale,fan);b.rotation.z=a+.35;}rotors.push(fan);
 buildFoundry({THREE,scene,box,cylinder,ring,label,mat,materials,hazardMat,cover:COVER});
 const environment=buildEnvironment({THREE,scene,box,cylinder,ring,label,mat,materials,cover:COVER,roofs:ROOFS});
 // Thin road/paint layers receive building shadows but must not shadow each other.
 scene.traverse(o=>{if(o.isMesh&&o.parent===scene&&o.geometry.type==='BoxGeometry'&&o.position.y<.1&&o.scale.y<=.55)o.castShadow=false;});
 // Keep a larger, denser map inexpensive: shared geometry is drawn in batches.
 scene.updateMatrixWorld(true);const groups=new Map(),remove=[];
 scene.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.geometry.type!=='BoxGeometry')return;for(let p=o;p;p=p.parent)if(rotors.includes(p))return;const key=o.material.uuid+':'+o.castShadow;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o);});
 for(const list of groups.values()){const mesh=new THREE.InstancedMesh(list[0].geometry,list[0].material,list.length);mesh.castShadow=list[0].castShadow;mesh.receiveShadow=true;list.forEach((o,i)=>{mesh.setMatrixAt(i,o.matrixWorld);remove.push(o);});mesh.computeBoundingSphere();scene.add(mesh);}for(const o of remove)o.removeFromParent();
 const staticParents=[scene];for(const root of scene.children)if(!existing.has(root))root.traverse(o=>{if(o===scene||!o.children.length)return;for(let p=o;p;p=p.parent)if(rotors.includes(p))return;staticParents.push(o);});for(const parent of staticParents.reverse())batchMeshSiblings(THREE,parent);
 const dustGeo=new THREE.BufferGeometry(),data=new Float32Array(180*3);let seed=103;const rand=()=>{seed=seed*16807%2147483647;return(seed-1)/2147483646;};for(let i=0;i<180;i++){data[i*3]=(rand()-.5)*96;data[i*3+1]=rand()*10;data[i*3+2]=(rand()-.5)*112;}dustGeo.setAttribute('position',new THREE.BufferAttribute(data,3));const dust=new THREE.Points(dustGeo,new THREE.PointsMaterial({color:'#eee4cb',size:.025,transparent:true,opacity:.22,depthWrite:false}));scene.add(dust);return{sun,dust,environment};
}
