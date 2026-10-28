// Pooled layered blasts: fireball, glowing embers, ground wave, debris, and lingering dust.
export function buildExplosionView({THREE,scene,floorHeight}){
 const poolSize=4,fragmentCount=36,cloudCount=32,lifetime=3.8,slots=[],root=new THREE.Group();root.name='explosion-pool';scene.add(root);
 const flashGeo=new THREE.SphereGeometry(1,14,8),cloudGeo=new THREE.PlaneGeometry(1,1),fragmentGeo=new THREE.IcosahedronGeometry(1,0),fireGeo=new THREE.PlaneGeometry(1,1),waveGeo=new THREE.TorusGeometry(1,.055,6,48),outerWaveGeo=new THREE.TorusGeometry(1,.028,5,48);
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=(a,b,v)=>{const x=clamp((v-a)/(b-a),0,1);return x*x*(3-2*x);};
 // Soft irregular opacity, generated once without images or DOM canvas dependencies.
 const pixels=new Uint8Array(64*64*4);
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){const dx=(x-31.5)/31.5,dy=(y-31.5)/31.5,r=Math.hypot(dx,dy),noise=.78+.12*Math.sin(x*.37+Math.sin(y*.24)*3)+.10*Math.cos(y*.49+x*.13),a=Math.max(0,1-r)*noise,k=(y*64+x)*4;pixels[k]=pixels[k+1]=pixels[k+2]=255;pixels[k+3]=Math.round(Math.min(1,a*a*2)*255);}
 const cloudMap=new THREE.DataTexture(pixels,64,64,THREE.RGBAFormat);cloudMap.needsUpdate=true;cloudMap.magFilter=cloudMap.minFilter=THREE.LinearFilter;
 // Procedural flame texture with irregular tongues and a hot core, created before gameplay.
 const firePixels=new Uint8Array(128*128*4);
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const nx=x/127*2-1,ny=y/127*2-1,a=Math.atan2(ny,nx),r=Math.hypot(nx,ny*1.08);
  const tongue=Math.max(0,Math.sin(a*5+.7+ny*1.6))*.11+Math.max(0,Math.sin(a*11+nx*2))*.045;
  const edge=.67+tongue+.045*Math.sin(x*.19+Math.sin(y*.13)*2.4)+.035*Math.cos(y*.27-x*.11),heat=smooth(-.065,.20,edge-r);
  const core=clamp(1-r/(edge+.01),0,1),white=smooth(.78,.99,core)*.55,k=(y*128+x)*4;
  firePixels[k]=Math.round((190+65*core)*(1-white)+255*white);firePixels[k+1]=Math.round((22+196*Math.pow(core,1.25))*(1-white)+244*white);
  firePixels[k+2]=Math.round((3+58*Math.pow(core,4))*(1-white)+205*white);firePixels[k+3]=Math.round(heat*255);
 }
 const fireMap=new THREE.DataTexture(firePixels,128,128,THREE.RGBAFormat);fireMap.needsUpdate=true;fireMap.magFilter=fireMap.minFilter=THREE.LinearFilter;if(THREE.SRGBColorSpace)fireMap.colorSpace=THREE.SRGBColorSpace;
 const matrix=new THREE.Matrix4(),quaternion=new THREE.Quaternion(),billboard=new THREE.Quaternion(),position=new THREE.Vector3(),scale=new THREE.Vector3(),colour=new THREE.Color(),axis=new THREE.Vector3();
 const light=new THREE.PointLight('#ffad69',0,27,2);light.name='pooled-blast-light';scene.add(light);
 function instances(geometry,material,count,name){const mesh=new THREE.InstancedMesh(geometry,material,count);mesh.name=name;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled=false;return mesh;}
 for(let i=0;i<poolSize;i++){
  const group=new THREE.Group();group.visible=false;root.add(group);
  const flash=new THREE.Mesh(flashGeo,new THREE.MeshBasicMaterial({color:'#fff0c5',transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));flash.name='blast-flash';group.add(flash);
  const fireGroup=new THREE.Group();fireGroup.name='blast-fireball';fireGroup.visible=false;group.add(fireGroup);
  const fireBases=[1,.78,.62],fireMaterials=[],firePlanes=[];
  for(let n=0;n<3;n++){const material=new THREE.MeshBasicMaterial({map:fireMap,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,toneMapped:false});const plane=new THREE.Mesh(fireGeo,material);plane.name='blast-fire-layer-'+(n+1);plane.rotation.y=[0,Math.PI/3,-Math.PI/3][n];plane.rotation.z=[0,.42,-.36][n];fireGroup.add(plane);fireMaterials.push(material);firePlanes.push(plane);}
  const shockwave=new THREE.Mesh(waveGeo,new THREE.MeshBasicMaterial({color:'#ffad61',transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,toneMapped:false}));shockwave.name='blast-shockwave';shockwave.rotation.x=Math.PI/2;shockwave.visible=false;group.add(shockwave);
  const outerWave=new THREE.Mesh(outerWaveGeo,new THREE.MeshBasicMaterial({color:'#ffd49a',transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,toneMapped:false}));outerWave.name='blast-outer-wave';outerWave.rotation.x=Math.PI/2;outerWave.visible=false;group.add(outerWave);
  const embers=instances(fragmentGeo,new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}),22,'blast-embers');group.add(embers);

  const debris=instances(fragmentGeo,new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}),fragmentCount,'blast-fragments');group.add(debris);
  const clouds=instances(cloudGeo,new THREE.MeshBasicMaterial({map:cloudMap,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}),cloudCount,'blast-dust');group.add(clouds);
  const scorch=new THREE.Mesh(cloudGeo,new THREE.MeshBasicMaterial({map:cloudMap,color:'#29251f',transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));scorch.name='blast-scorch';scorch.rotation.x=-Math.PI/2;group.add(scorch);
  for(let n=0;n<fragmentCount;n++){debris.setColorAt(n,colour.set(n%4===0?'#a79a7c':'#4b453b'));matrix.makeScale(0,0,0);debris.setMatrixAt(n,matrix);}for(let n=0;n<22;n++){embers.setColorAt(n,colour.set(n%4===0?'#fff0b0':n%3===0?'#ffad45':'#ff5424'));matrix.makeScale(0,0,0);embers.setMatrixAt(n,matrix);}
  for(let n=0;n<cloudCount;n++){clouds.setColorAt(n,colour.set(n<8?'#c98a4f':n<16?'#a79a80':n<28?'#756e60':'#444643'));matrix.makeScale(0,0,0);clouds.setMatrixAt(n,matrix);}
  slots.push({group,flash,fireGroup,fireMaterials,firePlanes,fireBases,shockwave,outerWave,embers,debris,clouds,scorch,age:10,point:{x:0,y:0,z:0},ground:0,velocities:new Float32Array((fragmentCount+22+cloudCount)*3),seed:i+1});
 }
 function updateSlot(s){
  const t=s.age;s.group.visible=t<8;if(!s.group.visible)return;
  s.flash.visible=t<.12;s.flash.scale.set(.18+t*12,.18+t*10,.18+t*12);s.flash.material.opacity=Math.max(0,1-t/.12);
  s.fireGroup.visible=t<1.05;
  if(s.fireGroup.visible){const growth=t<.15?.35+(t/.15)*3.6:3.95*Math.max(.04,1-(t-.15)/1.12),fade=t<.12?1:Math.max(0,1-(t-.12)/.82);s.fireGroup.position.y=.05+Math.min(t,.22)*.85;
   for(let n=0;n<s.firePlanes.length;n++){const f=[1,.82,.73][n],plane=s.firePlanes[n];plane.scale.set(growth*f,growth*f*1.13,1);plane.rotation.z=[0,.42,-.36][n]+t*[0,.75,-.58][n];s.fireMaterials[n].opacity=s.fireBases[n]*fade;}
  }
  const grounded=s.point.y-s.ground<1.6;
  s.shockwave.visible=t<.9&&grounded;s.shockwave.position.y=s.ground-s.point.y+.035;s.shockwave.scale.setScalar(.18+t*7.2);s.shockwave.material.opacity=Math.max(0,.9*(1-t/.9));
  s.outerWave.visible=t<.82&&grounded;s.outerWave.position.y=s.ground-s.point.y+.052;s.outerWave.scale.setScalar(.1+t*8.3);s.outerWave.material.opacity=Math.max(0,.58*(1-t/.82));
  s.scorch.position.y=s.ground-s.point.y+.018;s.scorch.scale.setScalar(3.6);s.scorch.material.opacity=Math.max(0,.38*(1-t/8));s.scorch.visible=grounded;
  s.debris.visible=t<1.5;s.debris.material.opacity=Math.max(0,1-t/1.5);
  s.clouds.visible=t<lifetime;s.clouds.material.opacity=Math.min(1,.25+t*10)*Math.max(0,1-t/lifetime)*.85;
  for(let n=0;n<fragmentCount&&s.debris.visible;n++){
   const offset=n*3,travel=(1-Math.exp(-1.4*t))/1.4;
   position.set(s.velocities[offset]*travel,Math.max(s.ground-s.point.y+.025,s.velocities[offset+1]*t-9*t*t),s.velocities[offset+2]*travel);
   quaternion.setFromAxisAngle(position.lengthSq()?axis.copy(position).normalize():axis.set(0,1,0),t*(4+n%7));
   const size=.025+(n%5)*.009;scale.set(size,size*.65,size*1.8);matrix.compose(position,quaternion,scale);s.debris.setMatrixAt(n,matrix);
  }
  if(s.debris.visible)s.debris.instanceMatrix.needsUpdate=true;
  s.embers.visible=t<.85;s.embers.material.opacity=Math.max(0,1-t/.85);
  for(let n=0;n<22&&s.embers.visible;n++){const offset=(fragmentCount+n)*3,travel=(1-Math.exp(-2*t))/2;position.set(s.velocities[offset]*travel,Math.max(s.ground-s.point.y+.04,s.velocities[offset+1]*t-8.5*t*t),s.velocities[offset+2]*travel);quaternion.setFromAxisAngle(position.lengthSq()?axis.copy(position).normalize():axis.set(0,1,0),t*(9+n%9));const size=(.018+n%4*.007)*Math.max(.22,1-t/.85);scale.set(size,size,size*1.5);matrix.compose(position,quaternion,scale);s.embers.setMatrixAt(n,matrix);}if(s.embers.visible)s.embers.instanceMatrix.needsUpdate=true;
  for(let n=0;n<cloudCount&&s.clouds.visible;n++){
   const offset=(fragmentCount+22+n)*3,ground=n<12,travel=(1-Math.exp(-(ground?2.2:1.6)*t))/(ground?2.2:1.6),rise=ground?.12:Math.min(t,1.8)*.52;
   position.set(s.velocities[offset]*travel,(ground?s.ground-s.point.y+.12:0)+s.velocities[offset+1]*travel+rise,s.velocities[offset+2]*travel);
   const size=(ground?.9:.66)+Math.min(t,2)*(ground?2.2:1.65);scale.set(size,ground?size*.62:size,1);matrix.compose(position,billboard,scale);s.clouds.setMatrixAt(n,matrix);
  }
  if(s.clouds.visible)s.clouds.instanceMatrix.needsUpdate=true;
 }
 return{
  burst(point){
   const s=slots.find(s=>s.age>=8)||slots.reduce((a,b)=>a.age>b.age?a:b);s.age=0;Object.assign(s.point,point);s.ground=floorHeight(point.x,point.z);s.group.position.set(point.x,point.y,point.z);
   let seed=++s.seed*197;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
   for(let n=0;n<fragmentCount+22+cloudCount;n++){const angle=random()*Math.PI*2,fragment=n<fragmentCount,ember=n>=fragmentCount&&n<fragmentCount+22,ground=n>=fragmentCount+22&&n<fragmentCount+34,speed=fragment?7+random()*11:ember?10+random()*11:ground?5+random()*5:1.3+random()*3.5;s.velocities[n*3]=Math.cos(angle)*speed;s.velocities[n*3+1]=fragment?2+random()*7:ember?2+random()*8:ground?.05+random()*.25:.6+random()*1.6;s.velocities[n*3+2]=Math.sin(angle)*speed;}
   updateSlot(s);
  },
  update(dt,camera){if(camera)billboard.copy(camera.quaternion);let brightest=null;for(const s of slots){s.age+=dt;updateSlot(s);s.fireGroup.quaternion.copy(billboard);if(s.age<.32&&(!brightest||s.age<brightest.age))brightest=s;}light.intensity=brightest?80*Math.exp(-brightest.age*10):0;if(brightest)light.position.set(brightest.point.x,brightest.point.y,brightest.point.z);},
  clear(){for(const s of slots){s.age=10;s.group.visible=false;}light.intensity=0;},
  prepare(renderer,camera){for(const s of slots){s.group.visible=true;s.flash.visible=s.fireGroup.visible=s.shockwave.visible=s.outerWave.visible=s.embers.visible=s.clouds.visible=s.debris.visible=s.scorch.visible=true;}const ready=renderer.compileAsync(scene,camera);for(const s of slots)s.group.visible=false;return ready;},
  dispose(){scene.remove(root,light);for(const s of slots){for(const mesh of [s.flash,s.debris,s.embers,s.clouds,s.scorch,s.shockwave,s.outerWave])mesh.material.dispose();for(const m of s.fireMaterials)m.dispose();s.debris.dispose();s.embers.dispose();s.clouds.dispose();}cloudMap.dispose();fireMap.dispose();flashGeo.dispose();cloudGeo.dispose();fragmentGeo.dispose();fireGeo.dispose();waveGeo.dispose();outerWaveGeo.dispose();}
 };
}
