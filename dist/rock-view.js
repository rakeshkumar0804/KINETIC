// Merge the collision prisms into one sandstone mesh. UVs use metres, avoiding
// stretched timber-like bands on long canyon walls.
export function buildRockMesh(THREE,volumes,material){
 const positions=[],uvs=[],colors=[];
 function triangle(a,b,c,ua,ub,uc,tint){for(const [p,uv]of [[a,ua],[b,ub],[c,uc]]){positions.push(...p);uvs.push(...uv);colors.push(tint,tint*.98,tint*.94);}}
 for(const [index,v]of volumes.entries()){
  const points=v.polygon,y0=v.y||0,y1=y0+v.h,tint=.88+(Math.sin(v.x*7+v.z*3+index)*.5+.5)*.18;
  let u=0;
  for(let i=0;i<points.length;i++){
   const p=points[i],q=points[(i+1)%points.length],next=u+Math.hypot(q.x-p.x,q.z-p.z)/4;
   const a=[p.x,y0,p.z],b=[q.x,y0,q.z],c=[q.x,y1,q.z],d=[p.x,y1,p.z];
   triangle(a,d,b,[u,y0/4],[u,y1/4],[next,y0/4],tint);
   triangle(b,d,c,[next,y0/4],[u,y1/4],[next,y1/4],tint);
   triangle([v.x,y1,v.z],c,d,[v.x/4,v.z/4],[q.x/4,q.z/4],[p.x/4,p.z/4],tint*1.035);
   u=next;
  }
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();geometry.computeBoundingSphere();
 const finish=material.clone();finish.vertexColors=true;
 const mesh=new THREE.Mesh(geometry,finish);mesh.castShadow=mesh.receiveShadow=true;return mesh;
}
