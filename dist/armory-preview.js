import * as THREE from './vendor/three.module.js';
import {buildWeaponModels} from './weapons-view.js?v=30.0';
const ORDER=['rifle','smg','shotgun','marksman','lmg','sidearm'],SLOT_X=[-1.65,-.99,-.33,.33,.99,1.65];
// One static preview context: render on open/selection/resize, never in a continuous loop.
export function createArmoryPreview(canvas){
 let renderer,models,selected='rifle',extended=true;
 const scene=new THREE.Scene(),mount=new THREE.Group();scene.add(mount);
 const camera=new THREE.OrthographicCamera(-1.95,1.95,.55,-.55,.1,30);camera.position.set(.15,.42,4);camera.lookAt(0,0,0);
 scene.add(new THREE.HemisphereLight('#d8e9ff','#4c5054',2.4));
 const key=new THREE.DirectionalLight('#fff1db',4);key.position.set(-1,3,4);scene.add(key);
 const rim=new THREE.DirectionalLight('#f4b276',3);rim.position.set(2,1,-2);scene.add(rim);
 const fill=new THREE.DirectionalLight('#9bc3df',1.7);fill.position.set(-3,0,1);scene.add(fill);
 const marker=new THREE.Mesh(new THREE.PlaneGeometry(.43,.018),new THREE.MeshBasicMaterial({color:'#eab184',transparent:true,opacity:.9,depthWrite:false}));
 marker.position.z=.22;mount.add(marker);
 function prepare(){
  if(renderer)return true;
  try{
   renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
   renderer.setClearColor(0,0);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;
   renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.3;
   models=buildWeaponModels({THREE,camera:mount,muzzleMat:new THREE.MeshBasicMaterial(),displayOnly:true});return true;
  }catch{renderer=null;canvas.hidden=true;return false;}
 }
 function draw(){
  if(!canvas.getClientRects().length||!prepare())return;
  const width=canvas.clientWidth,height=canvas.clientHeight;if(!width||!height)return;
  renderer.setSize(width,height,false);const aspect=width/height;
  for(const[id,m]of models){
   m.root.visible=true;m.setExtended(extended);m.root.scale.setScalar(id===selected?.31:.285);
   m.root.position.set(SLOT_X[ORDER.indexOf(id)],0,0);m.root.rotation.set(.035,-Math.PI/2+.18,-.05);
  }
  scene.updateMatrixWorld(true);
  const bounds=new THREE.Box3();
  for(const id of ORDER)models.get(id)?.root.traverseVisible(o=>{if(o.isMesh)bounds.expandByObject(o);});
  const centre=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());
  for(const m of models.values())m.root.position.sub(centre);
  marker.position.set(SLOT_X[ORDER.indexOf(selected)]-centre.x,bounds.min.y-.10,.22);
  const halfHeight=Math.max(size.x/(2*aspect)*1.14,size.y*.74,.27);
  camera.left=-halfHeight*aspect;camera.right=halfHeight*aspect;camera.top=halfHeight;camera.bottom=-halfHeight;camera.updateProjectionMatrix();
  renderer.render(scene,camera);
 }
 const observer=new ResizeObserver(draw);observer.observe(canvas);
 return{show(id,isExtended){selected=ORDER.includes(id)?id:'rifle';extended=!!isExtended;draw();},dispose(){observer.disconnect();renderer?.dispose();}};
}
