import {COMBAT_WORLD} from './world-combat.js?v=31.6';
import {batchMeshSiblings} from './render-budget.js?v=31.6';
import {buildRamp} from './terrain-view.js?v=31.6';

export function buildCombatAcademy({THREE,scene,box,cylinder,ring,label:makeLabel,mat,materials}){
 const root=new THREE.Group();root.name='combat-academy';scene.add(root);
 const label=(...args)=>{const sign=makeLabel(...args);sign.traverse(o=>{if(o.isMesh)o.material.side=THREE.FrontSide;});return sign;};
 scene.background=new THREE.Color('#b8ced1');scene.fog=new THREE.Fog('#b8ced1',80,175);
 scene.add(new THREE.HemisphereLight('#d9eaf1','#8a795e',1.8));
 const sun=new THREE.DirectionalLight('#ffe1b1',3.1);sun.position.set(-38,58,25);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-48,right:48,top:48,bottom:-48,near:1,far:145});sun.shadow.bias=-.0003;sun.shadow.normalBias=.045;scene.add(sun,sun.target);
 mat('academyFloor','#aaa798',.03,.95);mat('academyWall','#d2c4a8',.03,.9);mat('academyDark','#354951',.3,.7);mat('academyBlue','#4c7d8c',.2,.8);mat('academyOrange','#d4934e',.1,.8);mat('academyPaint','#e8e0be',0,.9);mat('academyTrim','#73878c',.3,.7);mat('academySand','#9b947c',0,1);mat('academyLight','#e5eccb',0,.65,'#e5eccb',.7);
 let seed=719;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d');ctx.fillStyle='#aaa798';ctx.fillRect(0,0,256,256);for(let i=0;i<5000;i++){ctx.fillStyle=i%2?'#2d353214':'#fbeac515';ctx.fillRect(rand()*256,rand()*256,1+rand()*3,1+rand()*2);}const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(12,14);materials.academyFloor.map=texture;
 box(0,-.22,0,64,.44,72,materials.academyFloor,root).castShadow=false;box(0,-.5,0,160,.3,160,materials.academySand,root).castShadow=false;
 for(const c of COMBAT_WORLD.COVER){const base=['rail','support','bench'].includes(c.kind)?materials.academyDark:c.kind==='container'?materials.academyBlue:['barricade','crate'].includes(c.kind)?materials.academyOrange:c.kind==='screen'?materials.academyDark:materials.academyWall;box(c.x,(c.y||0)+c.h/2,c.z,c.w,c.h,c.d,base,root);
  if(['wall','perimeter','screen'].includes(c.kind))box(c.x,(c.y||0)+c.h-.22,c.z,c.w+.025,.16,c.d+.025,c.kind==='perimeter'?materials.academyOrange:materials.academyBlue,root);
  if(c.kind==='container'){for(let z=c.z-c.d/2+.3;z<c.z+c.d/2;z+=.7)for(const x of [c.x-c.w/2-.015,c.x+c.w/2+.015])box(x,1.4,z,.04,2.6,.08,materials.academyTrim,root);box(c.x,c.h+.04,c.z,c.w+.08,.08,c.d+.08,materials.academyDark,root);label('C / MOVEMENT',c.x,2.1,c.z+c.d/2+.025,c.w-.3,.45,'#e2e6d3','#3c5964',64);}
  if(c.kind==='barricade')for(let x=c.x-c.w/2+.25;x<c.x+c.w/2;x+=.7)box(x,c.h-.2,c.z+c.d/2+.02,.3,.16,.02,materials.academyDark,root);
 }
 for(const p of COMBAT_WORLD.PLATFORMS){box((p.x0+p.x1)/2,p.h/2,(p.z0+p.z1)/2,p.x1-p.x0,p.h,p.z1-p.z0,materials.academyWall,root);box((p.x0+p.x1)/2,p.h+.02,(p.z0+p.z1)/2,p.x1-p.x0,.035,p.z1-p.z0,materials.academyDark,root);}
 for(const r of COMBAT_WORLD.RAMPS)buildRamp({THREE,scene:root,box},r,materials.academyWall,materials.academyOrange);
 for(const r of COMBAT_WORLD.ROOFS){box(r.x,r.y,r.z,r.w,.25,r.d,materials.academyDark,root);for(let x=r.x-r.w/2+.5;x<r.x+r.w/2;x+=2)box(x,r.y-.3,r.z,.13,.4,r.d,materials.academyTrim,root);box(r.x,r.y-.45,r.z,r.w-2,.04,.13,materials.academyLight,root);}
 // Painted routes and numbered door frames make this read as a training facility.
 for(const x of [-9,8,29])for(let z=-29;z<29;z+=4)box(x,.025,z,.1,.02,1.4,materials.academyPaint,root).castShadow=false;
 box(0,.025,24,18,.02,.18,materials.academyOrange,root).castShadow=false;
 for(const z of [11,-4,-19]){for(const x of [-19.8,-15.2])box(x,1.7,z,.13,3.4,.65,materials.academyOrange,root);box(-17.5,3.35,z,4.7,.2,.65,materials.academyOrange,root);}
 for(const [text,x,z,w]of [['STAGING / READY LINE',0,28,14],['B / CROSSCOURT',2,19,10],['C / FLANK ROUTE',25,29,10]]){const m=label(text,x,.05,z,w,.9,'#354951',null,68);m.rotation.x=-Math.PI/2;}
 label('A / BREACH HOUSE',-20,4.2,11.4,15,.85,'#f6e5be','#3b5159',70);label('01',-24,2,11.28,1.3,1.3,'#f6e5be','#3b5159',180);label('02',-24,2,-3.7,1.3,1.3,'#f6e5be','#3b5159',180);
 label('B / CROSSCOURT',1,3.45,-21.6,9,.7,'#f6e5be','#3b5159',70);label('OBSERVATION / 2 M',16,3.65,-28.8,10,.6,'#e4efdc','#354951',65);
 label('COMBAT ACADEMY',0,5.2,-35.1,25,1.4,'#f4e7c5','#354951',90);label('TRAIN / RESET / REPEAT',-25,4.6,31.8,11,.6,'#e4efdc','#354951',64);
 // A marked, deliberate exit at the back of staging. F opens the session results.
 const exit=COMBAT_WORLD.EXIT;
 for(const x of [-2.5,2.5])box(exit.x+x,.03,exit.z,.12,.025,3.6,materials.academyPaint,root).castShadow=false;
 for(const z of [-1.8,1.8])box(exit.x,.03,exit.z+z,5,.025,.12,materials.academyPaint,root).castShadow=false;
 const exitSign=label('EXIT / F TO LEAVE',exit.x,2.7,35.32,7,.65,'#b5f1d7','#354951',70);exitSign.rotation.y=Math.PI;
 const exitFloor=label('EXIT',exit.x,.055,exit.z,3,.8,'#354951',null,100);exitFloor.rotation.x=-Math.PI/2;
 for(const x of [-28,-25,-22]){box(x,.98,28,1.4,.16,.24,materials.academyDark,root);box(x-.75,1.04,28,.6,.07,.07,materials.academyTrim,root);}
 for(const z of [-29,-7,15,31])for(const x of [-30.5,30.5]){box(x,4.5,z,.14,9,.14,materials.academyDark,root);box(x,8.8,z,.8,.15,.45,materials.academyLight,root);}
 // Distant context costs one material and is outside playable collision.
 const hillMaterial=new THREE.MeshStandardMaterial({color:'#879e96',roughness:1});for(let i=0;i<10;i++){const m=new THREE.Mesh(new THREE.ConeGeometry(15+rand()*14,18+rand()*18,6),hillMaterial);m.position.set(-90+i*21,4,-78-rand()*15);root.add(m);}
 batchMeshSiblings(THREE,root);
 const dust=new THREE.Group();scene.add(dust);return{sun,dust,environment:{update(){}}};
}
