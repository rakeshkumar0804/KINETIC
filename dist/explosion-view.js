// Fixed resources: explosions never change the scene's light count or allocate
// dozens of per-particle materials at the instant a grenade detonates.
export function buildExplosionView({THREE,scene,floorHeight}){
 const poolSize=4,particleCount=48,slots=[],root=new THREE.Group();root.name='explosion-pool';scene.add(root);
 const flashGeo=new THREE.SphereGeometry(1,16,10),ringGeo=new THREE.RingGeometry(.86,1,40),particleGeo=new THREE.IcosahedronGeometry(1,0);
 const matrix=new THREE.Matrix4(),quaternion=new THREE.Quaternion(),position=new THREE.Vector3(),scale=new THREE.Vector3(),colour=new THREE.Color();
 // Lights remain present at zero intensity, so lit materials keep one program.
 const light=new THREE.PointLight('#ffc18a',0,20,2);light.name='pooled-blast-light';scene.add(light);
 for(let i=0;i<poolSize;i++){
  const group=new THREE.Group();group.visible=false;root.add(group);
  const flash=new THREE.Mesh(flashGeo,new THREE.MeshBasicMaterial({color:'#ffb56d',transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));group.add(flash);
  const ring=new THREE.Mesh(ringGeo,new THREE.MeshBasicMaterial({color:'#e3c5a1',transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;group.add(ring);
  const debris=new THREE.InstancedMesh(particleGeo,new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}),particleCount);
  debris.instanceMatrix.setUsage(THREE.DynamicDrawUsage);debris.frustumCulled=false;group.add(debris);
  for(let n=0;n<particleCount;n++){debris.setColorAt(n,colour.set(n<28?'#ffc277':'#79766d'));matrix.makeScale(0,0,0);debris.setMatrixAt(n,matrix);}
  slots.push({group,flash,ring,debris,age:2,point:{x:0,y:0,z:0},ground:0,velocities:new Float32Array(particleCount*3),seed:i+1});
 }
 function updateSlot(s){
  const t=s.age;s.group.visible=t<.95;if(!s.group.visible)return;
  s.flash.visible=t<.23;s.flash.scale.setScalar(.22+t*13);s.flash.material.opacity=Math.max(0,.72-t*3.2);
  s.ring.scale.setScalar(.4+t*10);s.ring.position.y=s.ground-s.point.y+.025;s.ring.material.opacity=Math.max(0,.24-t*.4);
  s.debris.material.opacity=Math.max(0,1-t/1.0);
  for(let n=0;n<particleCount;n++){
   const dust=n>=28,offset=n*3,life=dust?.95:.45+n%5*.065,drag=dust?1.6:2.1,travel=(1-Math.exp(-drag*t))/drag;
   position.set(s.velocities[offset]*travel,Math.max(s.ground-s.point.y+.03,s.velocities[offset+1]*travel-t*t*(dust?.5:6)),s.velocities[offset+2]*travel);
   const size=t>life?0:dust?.10+t*.45:.025;scale.set(size,size,dust?size:size*3);
   matrix.compose(position,quaternion,scale);s.debris.setMatrixAt(n,matrix);
  }
  s.debris.instanceMatrix.needsUpdate=true;
 }
 return {
  burst(point){
   const s=slots.find(s=>s.age>=.95)||slots.reduce((a,b)=>a.age>b.age?a:b);
   s.age=0;Object.assign(s.point,point);s.ground=floorHeight(point.x,point.z);s.group.position.set(point.x,point.y,point.z);
   let seed=++s.seed*197;
   const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
   for(let n=0;n<particleCount;n++){const angle=random()*Math.PI*2,speed=n<28?4+random()*6:1.5+random()*3.5;s.velocities[n*3]=Math.cos(angle)*speed;s.velocities[n*3+1]=1+random()*(n<28?6:2);s.velocities[n*3+2]=Math.sin(angle)*speed;}
   updateSlot(s);
  },
  update(dt){
   let brightest=null;for(const s of slots){s.age+=dt;updateSlot(s);if(s.age<.23&&(!brightest||s.age<brightest.age))brightest=s;}
   light.intensity=brightest?Math.max(0,21-brightest.age*92):0;if(brightest)light.position.set(brightest.point.x,brightest.point.y,brightest.point.z);
  },
  clear(){for(const s of slots){s.age=2;s.group.visible=false;}light.intensity=0;},
  // Compile the instanced colour/transparent variants while the title is open.
  prepare(renderer,camera){for(const s of slots)s.group.visible=true;const ready=renderer.compileAsync(scene,camera);for(const s of slots)s.group.visible=false;return ready;},
  dispose(){scene.remove(root,light);for(const s of slots){s.flash.material.dispose();s.ring.material.dispose();s.debris.material.dispose();s.debris.dispose();}flashGeo.dispose();ringGeo.dispose();particleGeo.dispose();}
 };
}
