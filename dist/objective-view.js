import {objectiveGoal} from './objectives.js?v=33.5';
// Small world markers and visible fused projectiles. No global enemy outlines.
export function buildObjectiveView({THREE,scene,box,cylinder,ring,materials}){
 const root=new THREE.Group();scene.add(root);const amber=new THREE.MeshBasicMaterial({color:'#ffca78'}),green=new THREE.MeshBasicMaterial({color:'#93efbc'}),grenadeMat=new THREE.MeshStandardMaterial({color:'#5a634b',roughness:.85,metalness:.2}),lightMat=new THREE.MeshBasicMaterial({color:'#ff8d58'});
 const marker=new THREE.Group();root.add(marker);const ground=ring(0,.035,0,2.5,.06,amber,marker);ground.rotation.x=-Math.PI/2;
 const beamMat=new THREE.MeshBasicMaterial({color:'#ffb347',transparent:true,opacity:.16,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
 const beam=new THREE.Mesh(new THREE.CylinderGeometry(1,1,34,24,1,true),beamMat);beam.position.y=17;beam.renderOrder=5;marker.add(beam);
 const discMat=new THREE.MeshBasicMaterial({color:'#ffb347',transparent:true,opacity:.14,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
 const disc=new THREE.Mesh(new THREE.CircleGeometry(2.5,40),discMat);disc.rotation.x=-Math.PI/2;disc.position.y=.02;disc.renderOrder=4;marker.add(disc);
 const device=new THREE.Group();marker.add(device);box(0,.19,0,.5,.38,.35,materials.dark,device);box(0,.39,0,.44,.035,.28,amber,device);cylinder(0,.7,0,.024,.6,materials.edge,device,8);
 const diamond=new THREE.Mesh(new THREE.OctahedronGeometry(.18),amber);diamond.position.y=1.5;marker.add(diamond);
 const grenadeGeo=new THREE.IcosahedronGeometry(.12,1),fuses=new Map();
 return{update(g,time,visible){
  root.visible=visible;const goal=objectiveGoal(g);marker.visible=!!goal&&visible;
  if(goal){marker.position.set(goal.x,goal.y||0,goal.z);const exfil=goal.kind==='extract';ground.scale.setScalar(goal.radius/2.5);disc.scale.setScalar(goal.radius/2.5);beam.scale.set(goal.radius*.62,1,goal.radius*.62);beamMat.color.set(exfil?'#57e89a':'#ffb347');discMat.color.set(exfil?'#57e89a':'#ffb347');beamMat.opacity=.13+Math.sin(time*2.4)*.035;ground.material=diamond.material=exfil?green:amber;device.visible=!exfil;diamond.rotation.y=time*.8;diamond.position.y=1.5+Math.sin(time*2)*.08;}
  const ids=new Set(g.grenades.map(b=>b.id));for(const [id,mesh] of fuses)if(!ids.has(id)){root.remove(mesh);fuses.delete(id);}
  for(const b of g.grenades){let mesh=fuses.get(b.id);if(!mesh){mesh=new THREE.Group();mesh.add(new THREE.Mesh(grenadeGeo,grenadeMat));const light=new THREE.Mesh(grenadeGeo,lightMat);light.scale.setScalar(.27);light.position.y=.13;mesh.add(light);root.add(mesh);fuses.set(b.id,mesh);}mesh.position.set(b.x,b.y,b.z);mesh.rotation.set(time*7,time*4,0);mesh.children[1].visible=Math.sin(time*(b.fuse<.65?32:14))>0;}
 }};
}
