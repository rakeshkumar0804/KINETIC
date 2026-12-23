import {SUBSTATION} from './world-substation.js?v=31.6';
import {batchMeshSiblings} from './render-budget.js?v=31.6';
import {buildRamp} from './terrain-view.js?v=31.6';
export function buildSubstation({THREE,scene,box,cylinder,ring,label:makeLabel,mat,materials,hazardMat}){
 const root=new THREE.Group();root.name='substation-grid';scene.add(root);
 const label=(...args)=>{const sign=makeLabel(...args);sign.traverse(o=>{if(o.isMesh)o.material.side=THREE.FrontSide;});return sign;};
 scene.background=new THREE.Color('#7b93a8');scene.fog=new THREE.Fog('#7b93a8',95,215);
 scene.add(new THREE.HemisphereLight('#c8e2f5','#3e4b52',1.6));
 const sun=new THREE.DirectionalLight('#ffe8c8',2.8);sun.position.set(44,54,28);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-72,right:72,top:72,bottom:-72,near:1,far:180});sun.shadow.bias=-.0003;sun.shadow.normalBias=.05;scene.add(sun,sun.target);
 mat('subFloor','#546068',.04,.96);mat('subWall','#7c8a92',.1,.88);mat('subSteel','#33434e',.35,.55);mat('subAccent','#4f8aa8',.2,.7);mat('subTrim','#b7c4cc',.25,.65);mat('subGround','#4b5752',0,1);mat('subGlow','#9be7ff',.08,.5,'#57c8ff',1.6);
 box(0,-.25,0,104,.5,96,materials.subFloor,root).castShadow=false;box(0,-.65,0,300,.4,300,materials.subGround,root).castShadow=false;
 for(const c of SUBSTATION.COVER){
  const y=c.y||0,base=['rail','machine'].includes(c.kind)?materials.subSteel:c.kind==='cargo'?materials.subAccent:c.kind==='crate'?materials.yellow:materials.subWall;
  box(c.x,y+c.h/2,c.z,c.w,c.h,c.d,base,root);
  box(c.x,y+c.h-.06,c.z,c.w+.03,.12,c.d+.03,materials.subTrim,root);
  if(c.kind==='machine'){cylinder(c.x,y+c.h+.6,c.z,.55,1.2,materials.subSteel,root,12);ring(c.x,y+c.h+.9,c.z,.7,.08,materials.subGlow,root).rotation.x=Math.PI/2;}
  if(c.kind==='barrier')box(c.x,y+c.h-.2,c.z+c.d/2+.02,c.w-.1,.2,.025,hazardMat,root);
 }
 for(const p of SUBSTATION.PLATFORMS){box((p.x0+p.x1)/2,p.h/2,(p.z0+p.z1)/2,p.x1-p.x0,p.h,p.z1-p.z0,materials.subWall,root);box((p.x0+p.x1)/2,p.h+.008,(p.z0+p.z1)/2,p.x1-p.x0,.016,p.z1-p.z0,materials.subFloor,root);}
 for(const r of SUBSTATION.RAMPS)buildRamp({THREE,scene:root,box},r,materials.subWall,materials.yellow);
 for(const x of [-44,44])for(const z of [-36,0,36]){cylinder(x,5.5,z,.35,11,materials.subSteel,root,10);box(x,10.8,z,2.4,.2,.8,materials.subGlow,root);}
 label('SUBSTATION / GRID 05',0,5.2,-47.5,24,1.3,'#dff0fa','#2b4252',90);
 label('TRANSFORMER DECK',0,4.8,0,12,.75,'#e9f4fa','#2e4756',90);
 label('WEST CONDUIT',-44,3.8,0,10,.65,'#e7eef2','#2f4552',85).rotation.y=Math.PI/2;
 label('EAST TURBINE',44,3.8,0,10,.65,'#e7eef2','#2f4552',85).rotation.y=-Math.PI/2;
 batchMeshSiblings(THREE,root);const dust=new THREE.Group();scene.add(dust);return{sun,dust,environment:{update(){}}};
}
