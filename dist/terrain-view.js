import {rampVertices,rampHeight} from './terrain.js?v=22.1';
export function buildRamp({THREE,scene,box},r,material,stripeMaterial){
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(rampVertices(r),3));geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,material);mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);
 const axis=r.axis||'z',pitch=Math.atan(r.h/(r[axis+'1']-r[axis+'0']))*(r.high==='max'?-1:1);
 for(const side of [-1,1]){const x=axis==='x'?(r.x0+r.x1)/2:side<0?r.x0+.15:r.x1-.15,z=axis==='z'?(r.z0+r.z1)/2:side<0?r.z0+.15:r.z1-.15,length=Math.hypot(r.h,r[axis+'1']-r[axis+'0']);const stripe=box(x,rampHeight(r,x,z)+.025,z,axis==='x'?length:.12,.025,axis==='z'?length:.12,stripeMaterial);if(axis==='x')stripe.rotation.z=-pitch;else stripe.rotation.x=pitch;stripe.castShadow=false;}
}
