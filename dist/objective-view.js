import {objectiveGoal} from './objectives.js?v=29.1';
// Small world markers and visible fused projectiles. No global enemy outlines.
export function buildObjectiveView({THREE,scene,box,cylinder,ring,materials}){
 const root=new THREE.Group();scene.add(root);const amber=new THREE.MeshBasicMaterial({color:'#ffca78'}),green=new THREE.MeshBasicMaterial({color:'#93efbc'}),grenadeMat=new THREE.MeshStandardMaterial({color:'#5a634b',roughness:.85,metalness:.2}),lightMat=new THREE.MeshBasicMaterial({color:'#ff8d58'});
 const marker=new THREE.Group();root.add(marker);const ground=ring(0,.035,0,2.5,.027,amber,marker);ground.rotation.x=-Math.PI/2;
 const device=new THREE.Group();marker.add(device);box(0,.19,0,.5,.38,.35,materials.dark,device);box(0,.39,0,.44,.035,.28,amber,device);cylinder(0,.7,0,.024,.6,materials.edge,device,8);
 const diamond=new THREE.Mesh(new THREE.OctahedronGeometry(.18),amber);diamond.position.y=1.5;marker.add(diamond);
 const grenadeGeo=new THREE.IcosahedronGeometry(.12,1),fuses=new Map();
 return{update(g,time,visible){
  root.visible=visible;const goal=objectiveGoal(g);marker.visible=!!goal&&visible;
  if(goal){marker.position.set(goal.x,goal.y||0,goal.z);const exfil=goal.kind==='extract';ground.scale.setScalar(goal.radius/2.5);ground.material=diamond.material=exfil?green:amber;device.visible=!exfil;diamond.rotation.y=time*.8;diamond.position.y=1.5+Math.sin(time*2)*.08;}
  const ids=new Set(g.grenades.map(b=>b.id));for(const [id,mesh] of fuses)if(!ids.has(id)){root.remove(mesh);fuses.delete(id);}
  for(const b of g.grenades){let mesh=fuses.get(b.id);if(!mesh){mesh=new THREE.Group();mesh.add(new THREE.Mesh(grenadeGeo,grenadeMat));const light=new THREE.Mesh(grenadeGeo,lightMat);light.scale.setScalar(.27);light.position.y=.13;mesh.add(light);root.add(mesh);fuses.set(b.id,mesh);}mesh.position.set(b.x,b.y,b.z);mesh.rotation.set(time*7,time*4,0);mesh.children[1].visible=Math.sin(time*(b.fuse<.65?32:14))>0;}
 }};
}
