// All geometry, textures, instance colours and lights exist before the first blast.
export function buildExplosionView({THREE,scene,floorHeight}){
 const poolSize=4,fragmentCount=36,cloudCount=32,lifetime=3.2,slots=[],root=new THREE.Group();root.name='explosion-pool';scene.add(root);
 const flashGeo=new THREE.SphereGeometry(1,14,8),cloudGeo=new THREE.PlaneGeometry(1,1),fragmentGeo=new THREE.IcosahedronGeometry(1,0);
 // Soft irregular opacity, generated once without images or DOM canvas dependencies.
 const pixels=new Uint8Array(64*64*4);
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){const dx=(x-31.5)/31.5,dy=(y-31.5)/31.5,r=Math.hypot(dx,dy),noise=.78+.12*Math.sin(x*.37+Math.sin(y*.24)*3)+.10*Math.cos(y*.49+x*.13),a=Math.max(0,1-r)*noise,k=(y*64+x)*4;pixels[k]=pixels[k+1]=pixels[k+2]=255;pixels[k+3]=Math.round(Math.min(1,a*a*2)*255);}
 const cloudMap=new THREE.DataTexture(pixels,64,64,THREE.RGBAFormat);cloudMap.needsUpdate=true;cloudMap.magFilter=cloudMap.minFilter=THREE.LinearFilter;
 const matrix=new THREE.Matrix4(),quaternion=new THREE.Quaternion(),billboard=new THREE.Quaternion(),position=new THREE.Vector3(),scale=new THREE.Vector3(),colour=new THREE.Color(),axis=new THREE.Vector3();
 const light=new THREE.PointLight('#ffd5a0',0,24,2);light.name='pooled-blast-light';scene.add(light);
 function instances(geometry,material,count,name){const mesh=new THREE.InstancedMesh(geometry,material,count);mesh.name=name;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled=false;return mesh;}
 for(let i=0;i<poolSize;i++){
  const group=new THREE.Group();group.visible=false;root.add(group);
  const flash=new THREE.Mesh(flashGeo,new THREE.MeshBasicMaterial({color:'#fff0c5',transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));flash.name='blast-flash';group.add(flash);
  const debris=instances(fragmentGeo,new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}),fragmentCount,'blast-fragments');group.add(debris);
  const clouds=instances(cloudGeo,new THREE.MeshBasicMaterial({map:cloudMap,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}),cloudCount,'blast-dust');group.add(clouds);
  const scorch=new THREE.Mesh(cloudGeo,new THREE.MeshBasicMaterial({map:cloudMap,color:'#29251f',transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));scorch.name='blast-scorch';scorch.rotation.x=-Math.PI/2;group.add(scorch);
  for(let n=0;n<fragmentCount;n++){debris.setColorAt(n,colour.set(n%4===0?'#a79a7c':'#4b453b'));matrix.makeScale(0,0,0);debris.setMatrixAt(n,matrix);}
  for(let n=0;n<cloudCount;n++){clouds.setColorAt(n,colour.set(n<12?'#a79a80':n<24?'#756e60':'#444643'));matrix.makeScale(0,0,0);clouds.setMatrixAt(n,matrix);}
  slots.push({group,flash,debris,clouds,scorch,age:10,point:{x:0,y:0,z:0},ground:0,velocities:new Float32Array((fragmentCount+cloudCount)*3),seed:i+1});
 }
 function updateSlot(s){
  const t=s.age;s.group.visible=t<8;if(!s.group.visible)return;
  s.flash.visible=t<.13;s.flash.scale.set(.3+t*11,.24+t*8,.3+t*11);s.flash.material.opacity=Math.max(0,1-t/.13);
  s.scorch.position.y=s.ground-s.point.y+.018;s.scorch.scale.setScalar(3.6);s.scorch.material.opacity=Math.max(0,.38*(1-t/8));s.scorch.visible=s.point.y-s.ground<1.6;
  s.debris.visible=t<1.5;s.debris.material.opacity=Math.max(0,1-t/1.5);
  s.clouds.visible=t<lifetime;s.clouds.material.opacity=Math.min(1,.25+t*10)*Math.max(0,1-t/lifetime)*.85;
  for(let n=0;n<fragmentCount&&s.debris.visible;n++){
   const offset=n*3,travel=(1-Math.exp(-1.4*t))/1.4;
   position.set(s.velocities[offset]*travel,Math.max(s.ground-s.point.y+.025,s.velocities[offset+1]*t-9*t*t),s.velocities[offset+2]*travel);
   quaternion.setFromAxisAngle(position.lengthSq()?axis.copy(position).normalize():axis.set(0,1,0),t*(4+n%7));
   const size=.025+(n%5)*.009;scale.set(size,size*.65,size*1.8);matrix.compose(position,quaternion,scale);s.debris.setMatrixAt(n,matrix);
  }
  if(s.debris.visible)s.debris.instanceMatrix.needsUpdate=true;
  for(let n=0;n<cloudCount&&s.clouds.visible;n++){
   const offset=(fragmentCount+n)*3,ground=n<12,travel=(1-Math.exp(-(ground?2.2:1.6)*t))/(ground?2.2:1.6),rise=ground?.12:Math.min(t,1.8)*.52;
   position.set(s.velocities[offset]*travel,(ground?s.ground-s.point.y+.12:0)+s.velocities[offset+1]*travel+rise,s.velocities[offset+2]*travel);
   const size=(ground?.6:.42)+Math.min(t,2)*(ground?1.65:1.25);scale.set(size,ground?size*.62:size,1);matrix.compose(position,billboard,scale);s.clouds.setMatrixAt(n,matrix);
  }
  if(s.clouds.visible)s.clouds.instanceMatrix.needsUpdate=true;
 }
 return{
  burst(point){
   const s=slots.find(s=>s.age>=8)||slots.reduce((a,b)=>a.age>b.age?a:b);s.age=0;Object.assign(s.point,point);s.ground=floorHeight(point.x,point.z);s.group.position.set(point.x,point.y,point.z);
   let seed=++s.seed*197;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
   for(let n=0;n<fragmentCount+cloudCount;n++){const angle=random()*Math.PI*2,fragment=n<fragmentCount,ground=n>=fragmentCount&&n<fragmentCount+12,speed=fragment?7+random()*11:ground?5+random()*5:1.3+random()*3.5;s.velocities[n*3]=Math.cos(angle)*speed;s.velocities[n*3+1]=fragment?2+random()*7:ground?.05+random()*.25:.6+random()*1.6;s.velocities[n*3+2]=Math.sin(angle)*speed;}
   updateSlot(s);
  },
  update(dt,camera){if(camera)billboard.copy(camera.quaternion);let brightest=null;for(const s of slots){s.age+=dt;updateSlot(s);if(s.age<.14&&(!brightest||s.age<brightest.age))brightest=s;}light.intensity=brightest?32*Math.exp(-brightest.age*28):0;if(brightest)light.position.set(brightest.point.x,brightest.point.y,brightest.point.z);},
  clear(){for(const s of slots){s.age=10;s.group.visible=false;}light.intensity=0;},
  prepare(renderer,camera){for(const s of slots){s.group.visible=true;s.flash.visible=s.clouds.visible=s.debris.visible=s.scorch.visible=true;}const ready=renderer.compileAsync(scene,camera);for(const s of slots)s.group.visible=false;return ready;},
  dispose(){scene.remove(root,light);for(const s of slots){for(const mesh of [s.flash,s.debris,s.clouds,s.scorch])mesh.material.dispose();s.debris.dispose();s.clouds.dispose();}cloudMap.dispose();flashGeo.dispose();cloudGeo.dispose();fragmentGeo.dispose();}
 };
}
