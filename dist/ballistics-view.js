// Fixed pools keep sustained fire, buckshot, impacts and brass at six draw calls.
export function buildBallistics({THREE,scene,floorHeight}){
 const root=new THREE.Group();root.name='combat-effects';scene.add(root);
 const matrix=new THREE.Matrix4(),position=new THREE.Vector3(),scale=new THREE.Vector3(),quaternion=new THREE.Quaternion(),axis=new THREE.Vector3(0,0,1),normal=new THREE.Vector3(),colour=new THREE.Color(),velocity=new THREE.Vector3();
 const markGeo=new THREE.PlaneGeometry(1,1),caseGeo=new THREE.CylinderGeometry(.011,.012,.052,8),shellGeo=new THREE.CylinderGeometry(.018,.018,.07,10),sparkGeo=new THREE.BoxGeometry(.025,.025,.065);
 function markTexture(metal){const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,8,64,64,60);g.addColorStop(0,'#070909');g.addColorStop(.25,'#151917f0');g.addColorStop(.58,metal?'#9b9b8fa0':'#b4aa9280');g.addColorStop(1,'#22251c00');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);ctx.strokeStyle=metal?'#c6c2b57f':'#24251e9f';ctx.lineWidth=3;for(let i=0;i<9;i++){const a=i*2.4,r=30+(i%3)*9;ctx.beginPath();ctx.moveTo(64+Math.cos(a)*12,64+Math.sin(a)*12);ctx.lineTo(64+Math.cos(a+.12)*r,64+Math.sin(a+.12)*r);ctx.stroke();}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
 function pool(geometry,material,count){const mesh=new THREE.InstancedMesh(geometry,material,count);mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled=false;root.add(mesh);matrix.makeScale(0,0,0);for(let i=0;i<count;i++)mesh.setMatrixAt(i,matrix);return{mesh,count,cursor:0,life:new Float32Array(count),data:new Float32Array(count*10)};}
 const marks=Object.fromEntries(['metal','concrete'].map(type=>[type,pool(markGeo,new THREE.MeshBasicMaterial({map:markTexture(type==='metal'),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),40)]));
 const cases={brass:pool(caseGeo,new THREE.MeshStandardMaterial({color:'#bd9856',metalness:.55,roughness:.38}),24),shell:pool(shellGeo,new THREE.MeshStandardMaterial({color:'#a6442c',metalness:.16,roughness:.6}),12)};
 const sparks=pool(sparkGeo,new THREE.MeshBasicMaterial({transparent:true,opacity:.8,depthWrite:false}),160);
 for(let i=0;i<sparks.count;i++)sparks.mesh.setColorAt(i,colour.set('#ffc179'));
 const traceCount=48,traceLife=new Float32Array(traceCount),traceMax=new Float32Array(traceCount),traceColours=new Float32Array(traceCount*3),tracePositions=new Float32Array(traceCount*6),traceData=new Float32Array(traceCount*6);let traceCursor=0;
 const traceGeometry=new THREE.BufferGeometry();traceGeometry.setAttribute('position',new THREE.BufferAttribute(tracePositions,3).setUsage(THREE.DynamicDrawUsage));traceGeometry.setAttribute('color',new THREE.BufferAttribute(traceData,3).setUsage(THREE.DynamicDrawUsage));
 const traces=new THREE.LineSegments(traceGeometry,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));traces.frustumCulled=false;root.add(traces);
 const allPools=[...Object.values(marks),...Object.values(cases),sparks];
 function hide(p,i){matrix.makeScale(0,0,0);p.mesh.setMatrixAt(i,matrix);p.mesh.instanceMatrix.needsUpdate=true;}
 return {
  impact(hit,small=false){if(!hit||hit.distance>75)return;const p=marks[hit.material]||marks.concrete,i=p.cursor++%p.count;normal.set(hit.normal.x,hit.normal.y,hit.normal.z);position.set(hit.point.x,hit.point.y,hit.point.z).addScaledVector(normal,.015);quaternion.setFromUnitVectors(axis,normal);scale.setScalar(small?.12:.19);matrix.compose(position,quaternion,scale);p.mesh.setMatrixAt(i,matrix);p.mesh.instanceMatrix.needsUpdate=true;p.life[i]=45;},
  eject(origin,orientation,weapon){const p=weapon==='shotgun'?cases.shell:cases.brass,i=p.cursor++%p.count,o=i*10;p.life[i]=3;p.data[o]=origin.x;p.data[o+1]=origin.y;p.data[o+2]=origin.z;velocity.set(1.4+Math.random()*.7,.9+Math.random()*.5,.35+Math.random()*.3).applyQuaternion(orientation);p.data[o+3]=velocity.x;p.data[o+4]=velocity.y;p.data[o+5]=velocity.z;p.data[o+6]=Math.random()*6;p.data[o+7]=Math.random()*6;p.data[o+8]=1;p.data[o+9]=floorHeight(origin.x,origin.z)+.025;},
  burst(point,color,count=7){colour.set(color);for(let n=0;n<count;n++){const i=sparks.cursor++%sparks.count,o=i*10;sparks.life[i]=.28+Math.random()*.26;sparks.data[o]=point.x;sparks.data[o+1]=point.y;sparks.data[o+2]=point.z;sparks.data[o+3]=(Math.random()-.5)*4.6;sparks.data[o+4]=.4+Math.random()*3.4;sparks.data[o+5]=(Math.random()-.5)*4.6;sparks.mesh.setColorAt(i,colour);}sparks.mesh.instanceColor.needsUpdate=true;},
  tracer(a,b,enemy=false){const i=traceCursor++%traceCount,o=i*6;traceLife[i]=traceMax[i]=enemy?.12:.06;tracePositions.set([a.x,a.y,a.z,b.x,b.y,b.z],o);colour.set(enemy?'#ff7847':'#fff4d1');traceColours.set([colour.r,colour.g,colour.b],i*3);traceGeometry.attributes.position.needsUpdate=true;},
  update(dt){
   for(const p of Object.values(marks))for(let i=0;i<p.count;i++)if(p.life[i]>0&&(p.life[i]-=dt)<=0)hide(p,i);
   for(const p of Object.values(cases)){
    let dirty=false;for(let i=0;i<p.count;i++){if(p.life[i]<=0)continue;dirty=true;if((p.life[i]-=dt)<=0){hide(p,i);continue;}
     const o=i*10;p.data[o+4]-=dt*8;p.data[o]+=p.data[o+3]*dt;p.data[o+1]+=p.data[o+4]*dt;p.data[o+2]+=p.data[o+5]*dt;p.data[o+6]+=dt*7*p.data[o+8];p.data[o+7]+=dt*9*p.data[o+8];
     const ground=floorHeight(p.data[o],p.data[o+2])+.025;
     if(p.data[o+1]<ground){p.data[o+1]=ground;p.data[o+4]=p.data[o+8]<1?0:Math.abs(p.data[o+4])*.23;p.data[o+3]*=.4;p.data[o+5]*=.4;p.data[o+8]*=.25;}
     position.set(p.data[o],p.data[o+1],p.data[o+2]);quaternion.setFromAxisAngle(axis,p.data[o+7]);scale.setScalar(1);matrix.compose(position,quaternion,scale);p.mesh.setMatrixAt(i,matrix);
    }if(dirty)p.mesh.instanceMatrix.needsUpdate=true;
   }
   let sparksDirty=false;for(let i=0;i<sparks.count;i++){if(sparks.life[i]<=0)continue;sparksDirty=true;if((sparks.life[i]-=dt)<=0){hide(sparks,i);continue;}const o=i*10;sparks.data[o]+=sparks.data[o+3]*dt;sparks.data[o+1]+=sparks.data[o+4]*dt;sparks.data[o+2]+=sparks.data[o+5]*dt;sparks.data[o+4]-=6*dt;position.set(sparks.data[o],sparks.data[o+1],sparks.data[o+2]);quaternion.identity();scale.setScalar(Math.min(1,sparks.life[i]*4));matrix.compose(position,quaternion,scale);sparks.mesh.setMatrixAt(i,matrix);}if(sparksDirty)sparks.mesh.instanceMatrix.needsUpdate=true;
   let tracesDirty=false;for(let i=0;i<traceCount;i++){if(traceLife[i]<=0)continue;traceLife[i]=Math.max(0,traceLife[i]-dt);tracesDirty=true;const strength=traceLife[i]/traceMax[i]*.75;for(let end=0;end<2;end++)for(let c=0;c<3;c++)traceData[i*6+end*3+c]=traceColours[i*3+c]*strength;}if(tracesDirty)traceGeometry.attributes.color.needsUpdate=true;
  },
  clear(){for(const p of allPools){p.life.fill(0);p.cursor=0;matrix.makeScale(0,0,0);for(let i=0;i<p.count;i++)p.mesh.setMatrixAt(i,matrix);p.mesh.instanceMatrix.needsUpdate=true;}traceLife.fill(0);traceData.fill(0);tracePositions.fill(0);traceGeometry.attributes.color.needsUpdate=traceGeometry.attributes.position.needsUpdate=true;},
  prepare(renderer,camera){return renderer.compileAsync(scene,camera);},
  dispose(){scene.remove(root);for(const p of allPools){p.mesh.material.map?.dispose();p.mesh.material.dispose();p.mesh.dispose();}for(const g of [markGeo,caseGeo,shellGeo,sparkGeo,traceGeometry])g.dispose();traces.material.dispose();}
 };
}
