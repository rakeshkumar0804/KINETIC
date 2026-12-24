import {batchMeshSiblings} from './render-budget.js?v=31.6';
import {buildRamp} from './terrain-view.js?v=31.6';
import {coverVolumes} from './terrain.js?v=31.6';
import {buildRockMesh} from './rock-view.js?v=31.6';
import {MAP,ARENA as G_ARENA,COVER as G_COVER,PLATFORMS as G_PLATFORMS,RAMPS as G_RAMPS,ROOFS as G_ROOFS,ZONES as G_ZONES} from './world.js?v=31.6';

export function buildExpedition({THREE,scene,box,cylinder,ring,label,mat,materials,hazardMat,layout,mapId}){
 // layout/mapId let the lobby render a real preview of a non-loaded map;
 // defaults keep the loaded-map behaviour identical.
 const ARENA=layout?.ARENA||G_ARENA,COVER=layout?.COVER||G_COVER,PLATFORMS=layout?.PLATFORMS||G_PLATFORMS,RAMPS=layout?.RAMPS||G_RAMPS,ROOFS=layout?.ROOFS||G_ROOFS,ZONES=layout?.ZONES||G_ZONES;
 const existing=new Set(scene.children);
 const harbor=(mapId||MAP.id)==='harbor',w=ARENA.x1-ARENA.x0,d=ARENA.z1-ARENA.z0;
 let seed=1947;const rand=()=>{seed=Math.imul(seed,1664525)+1013904223|0;return(seed>>>0)/4294967296;};
 const fog=harbor?'#3f6177':'#cbb18d';scene.background=new THREE.Color(fog);scene.fog=new THREE.FogExp2(fog,harbor?.006:.0045);
 scene.add(new THREE.HemisphereLight(harbor?'#c2dcef':'#e4eff2',harbor?'#415260':'#9f7754',1.65));
 const sun=new THREE.DirectionalLight(harbor?'#c0dcff':'#ffe3b5',harbor?2.4:3.2);sun.position.set(-38,56,22);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-74,right:74,top:78,bottom:-78,near:1,far:180});sun.shadow.bias=-.0003;sun.shadow.normalBias=.055;scene.add(sun,sun.target);
 const fill=new THREE.DirectionalLight(harbor?'#efb17c':'#a5bdce',.65);fill.position.set(25,15,-32);scene.add(fill);
 mat('cargoBlue',harbor?'#355f7e':'#6e7865',.18,.85);mat('cargoOrange',harbor?'#ba6748':'#9d6f42',.14,.85);mat('cargoWhite','#a7afa7',.12,.88);
 mat('roof',harbor?'#527385':'#a9977c',.2,.85);mat('yellow','#e3ba6a',.1,.85);mat('glass','#517c89',.5,.35);mat('rock','#c5a27b',.01,1);mat('stoneBand','#8e745a',.01,1);mat('mark',harbor?'#afc3bc':'#e3ceb0',.02,.95);
 materials.wall.color.set(harbor?'#8f9d9e':'#b6a58b');materials.floor.color.set(harbor?'#61777d':'#c3a479');
 function textured(base,strata=false){const canvas=document.createElement('canvas');canvas.width=canvas.height=512;const ctx=canvas.getContext('2d');ctx.fillStyle=base;ctx.fillRect(0,0,512,512);for(let i=0;i<11000;i++){ctx.fillStyle=i%2?'#151f2420':'#fff2d825';const s=1+rand()*3;ctx.fillRect(rand()*512,rand()*512,s,s);}for(let i=0;i<30;i++){const x=rand()*512,y=rand()*512,r=20+rand()*65,g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#30261f27');g.addColorStop(1,'#30261f00');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);}if(strata){for(let y=0;y<512;y+=70+rand()*60){ctx.strokeStyle='#66533f25';ctx.lineWidth=3+rand()*7;ctx.beginPath();ctx.moveTo(0,y);for(let x=0;x<=512;x+=32)ctx.lineTo(x,y+Math.sin(x/80)*8);ctx.stroke();}for(let i=0;i<45;i++){const x=rand()*512,y=rand()*512;ctx.strokeStyle='#584d3f28';ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+rand()*18-9,y+5+rand()*18);ctx.stroke();}}const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t;}
 const ground=textured('#e1dacb');ground.repeat.set(w/5,d/5);materials.floor.map=ground;
 const wallTex=textured('#ded7c9'),rockTex=textured('#d6c7b2',true);materials.wall.map=wallTex;materials.rock.map=rockTex;materials.rock.bumpMap=rockTex;materials.rock.bumpScale=.08;
 const metal=textured('#bcbfb8');for(const n of ['cargoBlue','cargoOrange','cargoWhite','roof'])materials[n].map=metal;
 box(0,-.25,0,w,.5,d,materials.floor).castShadow=false;
 const sky=new THREE.Mesh(new THREE.SphereGeometry(210,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{top:{value:new THREE.Color(harbor?'#112d50':'#527c94')},bottom:{value:new THREE.Color(harbor?'#668997':'#e4c49a')}},vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'uniform vec3 top;uniform vec3 bottom;varying vec3 v;void main(){float h=max(normalize(v).y,0.0);gl_FragColor=vec4(mix(bottom,top,smoothstep(0.0,.7,h)),1.0);}'}));sky.renderOrder=-10;scene.add(sky);
 // Rock silhouettes and bullet/movement collision share the same convex prisms.
 const rockVolumes=COVER.filter(c=>c.kind==='rock').flatMap(coverVolumes);
 if(rockVolumes.length)scene.add(buildRockMesh(THREE,rockVolumes,materials.rock));
 // Substantial meshes exactly follow collision data; ribs and markings add relief.
 for(const c of COVER){
  if(c.kind==='rock')continue;
  const g=new THREE.Group();g.position.set(c.x,c.y||0,c.z);scene.add(g);
  const cargo=[materials.cargoBlue,materials.cargoOrange,materials.cargoWhite][Math.abs(Math.round(c.x+c.z))%3],base=c.kind==='cargo'?cargo:c.kind==='rock'?materials.rock:c.kind==='support'?materials.cargoOrange:c.kind==='machine'?materials.steel:materials.wall;
  box(0,c.h/2,0,c.w,c.h,c.d,base,g);
  if(c.kind==='support')continue;
  box(0,c.h-.07,0,c.w+.04,.14,c.d+.04,materials.edge,g);
  if(c.kind==='cargo'){
   for(let level=0;level<c.h-.1;level+=3.1){const hh=Math.min(3,c.h-level);for(let x=-c.w/2+.12;x<c.w/2;x+=.55)for(const z of [-c.d/2-.016,c.d/2+.016])box(x,level+hh/2,z,.045,hh-.08,.035,base,g);for(let z=-c.d/2+.12;z<c.d/2;z+=.6)for(const x of [-c.w/2-.016,c.w/2+.016])box(x,level+hh/2,z,.035,hh-.08,.045,base,g);box(0,level+.08,0,c.w+.04,.12,c.d+.04,materials.edge,g);for(const x of [-c.w*.32,0,c.w*.32])box(x,level+hh/2,c.d/2+.045,.055,hh-.2,.045,materials.edge,g);}
   label('KNT / '+String(Math.abs(Math.round(c.x*31+c.z*17))).padStart(4,'0'),c.x,(c.y||0)+2.35,c.z+c.d/2+.055,Math.min(c.w-.2,3),.3,'#dbe4dd',null,80);
  }else if(c.kind==='barrier'){box(0,c.h-.25,c.d/2+.025,c.w-.1,.22,.025,hazardMat,g);}
  else if(c.kind==='wall'){box(0,.32,0,c.w+.025,.64,c.d+.025,materials.dark,g);}
  else{for(let i=0;i<6;i++)box(-c.w*.35+i*c.w*.14,c.h*.6,c.d/2+.02,.05,c.h*.5,.035,materials.edge,g);box(0,c.h*.85,c.d/2+.03,c.w*.65,.05,.035,materials.teal,g);}
 }
 for(const r of ROOFS){const rock=r.kind==='rock';box(r.x,r.y,r.z,r.w,r.thickness||.3,r.d,rock?materials.rock:materials.roof);if(!rock)for(let x=r.x-r.w/2+1;x<r.x+r.w/2;x+=2)box(x,r.y+.18,r.z,.05,.08,r.d,materials.edge);else box(r.x,r.y+(r.thickness||.3)/2+.2,r.z,r.w*.8,.4,r.d*.8,materials.rock);box(r.x,r.y-(r.thickness||.3)/2-.12,r.z,1.6,.07,.2,materials.light);const light=new THREE.PointLight(harbor?'#ffd4a2':'#dfc195',14,14,2);light.position.set(r.x,r.y-(r.thickness||.3)/2-.7,r.z);scene.add(light);}
 for(const p of PLATFORMS){box((p.x0+p.x1)/2,p.h/2,(p.z0+p.z1)/2,p.x1-p.x0,p.h,p.z1-p.z0,harbor?materials.wall:materials.rock);if(harbor){for(let z=p.z0+.3;z<p.z1;z+=.6)box((p.x0+p.x1)/2,p.h+.008,z,p.x1-p.x0-.2,.016,.03,materials.edge);}else for(let y=.4;y<p.h;y+=.7)box(p.x1+.01,y,(p.z0+p.z1)/2,.02,.04,p.z1-p.z0,materials.stoneBand);}
 for(const r of RAMPS)buildRamp({THREE,scene,box},r,harbor?materials.wall:materials.rock,harbor?materials.yellow:materials.mark);
 if((mapId||MAP.id)==='quarry')label('CRUSHER LOOKOUT',51.5,3.8,5.05,7,.6,'#eadebf','#594e3e',78);
 // Each world has its own edge treatment and landmarks.
 if(harbor){
  for(const x of [ARENA.x0-.4,ARENA.x1+.4])box(x,1.15,0,.8,2.3,d+.8,materials.wall);
  for(const z of [ARENA.z0-.4,ARENA.z1+.4])box(0,1.15,z,w+.8,2.3,.8,materials.wall);
  for(let x=-54;x<60;x+=18)for(const z of [-32.4,32.4]){box(x,4,z,.12,8,.12,materials.dark);box(x,8,z,2,.12,.55,materials.light);}
  mat('water','#214a5d',.5,.23);box(0,-.65,-96,260,.15,126,materials.water).castShadow=false;
  for(let z=-150;z<-34;z+=5)box(0,-.56,z,245,.015,.08,materials.cargoBlue).castShadow=false;
  // The ship stretches alongside the playable dock, marking the long map axis.
  mat('hull','#273d4b',.25,.85);box(17,1,-47,65,6,13,materials.hull);box(17,4.1,-47,63,.3,12,materials.edge);
  for(const x of [-8,6,20,34])for(const z of [-43,-48,-53])box(x,5.75,z,11,3.1,4.6,x%3?materials.cargoBlue:materials.cargoOrange);
  box(44,8,-47,8,7,10,materials.cargoWhite);box(44,11,-47,9,1.4,11,materials.glass);cylinder(44,15,-47,.15,8,materials.dark);
  label('NBS / PACIFIC',16,2.5,-40.4,24,1.1,'#c8d8db','#273d4b',90);
  box(16.5,15,-26,46,.7,1.1,materials.cargoOrange);box(16.5,16.4,-26,46,.25,.45,materials.cargoOrange);
  for(let x=-5;x<39;x+=4){const brace=box(x+1.5,15.7,-26,.13,2.7,.13,materials.edge);brace.rotation.z=-.9;}
  box(18,14,-26,3,1.5,2.2,materials.yellow);cylinder(18,11.7,-26,.04,3.4,materials.edge);ring(18,9.8,-26,.34,.07,materials.yellow);
  label('DRY DOCK / 04',16.5,13,-25.35,19,1.3,'#e2d9c0','#314757',86);
  label('WAREHOUSE / SOUTH',10,5.1,6.57,18,.8,'#d5e9e6','#315668',83).rotation.y=Math.PI;
  label('CONTROL',50,4.2,-.58,9,.7,'#d5e9e6','#315668',90);
  label('WEST RAMP',-12.8,4,-24.5,8,.7,'#d5e9e6','#315668',75).rotation.y=-Math.PI/2;
  for(const [x,z] of [[-50,21],[10,17],[50,-9]]){const spot=new THREE.PointLight('#ffbc73',25,20,2);spot.position.set(x,4,z);scene.add(spot);}
  for(const z of [-4,29])for(let x=-55;x<55;x+=5)box(x,.025,z,2,.025,.12,materials.mark).castShadow=false;
  // Roof trusses, rack framing and loading-bay hardware give the warehouse a purpose.
  // Everything is above head height or inside existing solid cargo/wall bounds.
  for(const z of [9,14,20,25]){
   box(10,5.95,z,27.4,.16,.16,materials.dark);
   for(let x=-2;x<23;x+=5){const brace=box(x+2,6.2,z,.10,2.6,.10,materials.edge);brace.rotation.z=1.36;}
   box(10,6.35,z,26,.07,.12,materials.edge);
  }
  for(const [x,z,depth]of [[3,18,9],[14,15,8]]){
   for(const side of [-1.65,1.65])for(const end of [-depth/2+.08,depth/2-.08])box(x+side,1.5,z+end,.10,3,.10,materials.cargoOrange);
   for(const y of [.2,1.25,2.4])box(x,y,z,3.4,.09,depth-.1,materials.edge);
  }
  for(const x of [3.1,16.9]){box(x,2.5,7.02,.15,5,.2,materials.yellow);box(x,4.8,7.05,.24,.4,.26,materials.dark);}
  box(10,5.55,7,14,.25,.3,materials.dark);
  label('SOUTH / 02',10,6.05,6.55,8,.4,'#e3d6aa',null,72).rotation.y=Math.PI;
  for(const [x,z]of [[-51,19],[-24,18],[7,4],[38,26]]){
   const stain=new THREE.Mesh(new THREE.CircleGeometry(1,18),new THREE.MeshStandardMaterial({color:'#253d44',transparent:true,opacity:.28,roughness:.18,depthWrite:false}));stain.rotation.x=-Math.PI/2;stain.position.set(x,.023,z);stain.scale.set(2.5,1.1,1);scene.add(stain);
  }
  for(const [name,x,z] of [['GATE 01',-51,26],['CARGO CUT',-25,21],['EAST PIER',44,27]]){const sign=label(name,x,.04,z,8,.7,'#c4d6cf',null,80);sign.rotation.x=-Math.PI/2;}
 }else{
  box(0,-.7,0,280,.4,280,materials.rock).castShadow=false;
  // Continuous rock at the collision boundary; irregular silhouettes outside it.
  for(let z=ARENA.z0;z<ARENA.z1;z+=8)for(const x of [ARENA.x0-1,ARENA.x1+1])box(x,3.5+rand(),z+4,2,7+rand()*2,8,materials.rock);
  for(let x=ARENA.x0;x<ARENA.x1;x+=8)for(const z of [ARENA.z0-1,ARENA.z1+1])box(x+4,3.5+rand(),z,8,7+rand()*2,2,materials.rock);
  for(let i=0;i<42;i++){const angle=i/42*Math.PI*2,x=Math.cos(angle)*(83+rand()*13),z=Math.sin(angle)*(77+rand()*15),mesh=new THREE.Mesh(new THREE.IcosahedronGeometry(1,0),materials.rock);mesh.position.set(x,5,z);mesh.scale.set(10+rand()*12,14+rand()*17,10+rand()*9);mesh.rotation.y=rand()*3;mesh.castShadow=true;scene.add(mesh);}
  // Worn tracks follow the bends, rather than repeating straight city roads.
  const paint=document.createElement('canvas');paint.width=paint.height=1024;const ctx=paint.getContext('2d'),sx=x=>(x-ARENA.x0)/w*1024,sz=z=>(z-ARENA.z0)/d*1024;
  ctx.lineCap=ctx.lineJoin='round';for(const route of [[[-49,45],[-48,36],[-22,21],[-20,-22],[-4,-25],[-5,-50]],[[-22,21],[-21,48],[24,46],[26,24],[41,21],[26,-5],[26,-21],[39,-23],[55,-43]]]){ctx.strokeStyle='#9d79592c';ctx.lineWidth=48;ctx.beginPath();route.forEach(([x,z],i)=>i?ctx.lineTo(sx(x),sz(z)):ctx.moveTo(sx(x),sz(z)));ctx.stroke();ctx.strokeStyle='#dfbd8d22';ctx.lineWidth=27;ctx.stroke();}
  const track=new THREE.CanvasTexture(paint);track.colorSpace=THREE.SRGBColorSpace;const marks=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshStandardMaterial({map:track,transparent:true,depthWrite:false,roughness:1}));marks.rotation.x=-Math.PI/2;marks.position.y=.015;marks.receiveShadow=true;scene.add(marks);
  // Small ground debris is walkable decoration; large rocks remain authored solids.
  const rubble=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),materials.rock,360),dummy=new THREE.Object3D();
  const feet=rockVolumes.filter(v=>(v.y||0)===0&&v.w>3&&v.d>3);
  for(let i=0;i<360;i++){
   const v=feet[i%feet.length],a=v.polygon[Math.floor(rand()*v.polygon.length)],b=v.polygon[(v.polygon.indexOf(a)+1)%v.polygon.length],t=rand(),x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
   const dx=x-v.x,dz=z-v.z,n=Math.hypot(dx,dz),offset=.15+rand()*.7;
   dummy.position.set(x+dx/n*offset,.035,z+dz/n*offset);dummy.rotation.set(0,rand()*6,rand()*.2);dummy.scale.set(.08+rand()*.22,.04+rand()*.07,.08+rand()*.24);dummy.updateMatrix();rubble.setMatrixAt(i,dummy.matrix);
  }
  rubble.receiveShadow=true;rubble.computeBoundingSphere();scene.add(rubble);
  // Distant eroded spires break up the horizon without intruding on routes.
  for(const [x,z,h]of [[-74,-24,26],[75,-35,31],[69,42,22],[-70,46,19]]){
   const spire=new THREE.Mesh(new THREE.ConeGeometry(8,h,5,3),materials.rock);spire.position.set(x,h*.38,z);spire.rotation.y=rand()*3;spire.scale.z=.65;spire.castShadow=true;scene.add(spire);
  }
  // Warm base camp, cold cave lamps and a radio silhouette distinguish landmarks.
  for(const [x,z] of [[-53,39],[-45,39]])box(x,1.7,z,.1,3.4,.1,materials.edge);
  label('REDSTONE / BASE CAMP',-49,2.5,45.6,7,.6,'#eee0c3','#73604c',83);
  label('HIGH MESA',-38,7.7,-27.5,10,1,'#eee0c3','#73604c',90);
  cylinder(-35,9,-25,.12,7.2,materials.dark);for(const y of [9,11])box(-35,y,-25,2,.07,.07,materials.edge);
  box(45,5,9,6,.3,7,materials.cargoOrange);for(const x of [43,47]){const pipe=cylinder(x,4.5,9,.2,6,materials.dark);pipe.rotation.x=Math.PI/2;}
  label('CRUSHER / 07',45,4.6,12.6,5,.6,'#eee0c3','#52473c',83);
  label('CAVE STATION',39,4.9,-20.4,10,.7,'#dfd7be','#5d5548',85);
  for(const x of [35,43]){box(x,2.1,-21,.1,4.2,.1,materials.dark);box(x,4.2,-21,.5,.13,.4,materials.light);}
  const lamp=new THREE.PointLight('#bcd9df',20,15,2);lamp.position.set(39,4.6,-28);scene.add(lamp);
  for(const [name,x,z] of [['CANYON',-21,18],['NORTH PASS',-6,-49],['STONE ARCH',26,37]]){const sign=label(name,x,.04,z,7,.65,'#e8d3af',null,83);sign.rotation.x=-Math.PI/2;}
 }
 if(harbor)label('PIER / CHECKPOINT',37,2.5,27.56,6,.5,'#dbe9ed','#36576c',80);else label('SURVEY OUTPOST',43,1.8,42.08,5,.45,'#ead7b6','#6c5946',80);
 // Batch static boxes. The scene contains no player models at build time.
 scene.traverse(o=>{if(o.isMesh&&o.geometry.type==='BoxGeometry'&&o.position.y<.1&&o.scale.y<.6)o.castShadow=false;});scene.updateMatrixWorld(true);
 const groups=new Map(),remove=[];scene.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&o.geometry.type==='BoxGeometry'){const key=o.material.uuid+':'+o.castShadow;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o);}});
 for(const list of groups.values()){const mesh=new THREE.InstancedMesh(list[0].geometry,list[0].material,list.length);mesh.castShadow=list[0].castShadow;mesh.receiveShadow=true;list.forEach((o,i)=>{mesh.setMatrixAt(i,o.matrixWorld);remove.push(o);});mesh.computeBoundingSphere();scene.add(mesh);}for(const o of remove)o.removeFromParent();
 const staticParents=[scene];for(const root of scene.children)if(!existing.has(root))root.traverse(o=>{if(o.children.length)staticParents.push(o);});for(const parent of staticParents.reverse())batchMeshSiblings(THREE,parent);
 const geo=new THREE.BufferGeometry(),points=new Float32Array(100*3);for(let i=0;i<100;i++){points[i*3]=(rand()-.5)*w;points[i*3+1]=rand()*8;points[i*3+2]=(rand()-.5)*d;}geo.setAttribute('position',new THREE.BufferAttribute(points,3));const dust=new THREE.Points(geo,new THREE.PointsMaterial({color:harbor?'#a4cddd':'#efd3a4',size:.025,transparent:true,opacity:.2,depthWrite:false}));scene.add(dust);
 return{sun,dust,environment:{update(_time,camera){sky.position.copy(camera.position);}}};
}
