import {SMOKE,smokeVolume} from './smoke.js?v=29.0';

// A single bounded volume per smoke: no overlapping solid spheres or flat cards.
// The small shared 3D noise texture keeps the fragment work bounded on laptops.
export function buildSmokeView({THREE,scene,camera}){
 const size=32,data=new Uint8Array(size**3);let seed=173;
 for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;data[i]=seed>>>24;}
 const noise=new THREE.Data3DTexture(data,size,size,size);
 noise.format=THREE.RedFormat;noise.minFilter=noise.magFilter=THREE.LinearFilter;
 noise.wrapS=noise.wrapT=noise.wrapR=THREE.RepeatWrapping;noise.unpackAlignment=1;noise.needsUpdate=true;
 const geometry=new THREE.SphereGeometry(1,40,24),clouds=new Map();
 const vertexShader=`
 varying vec3 vLocal;
 #include <fog_pars_vertex>
 void main(){
  vLocal=position;
  vec4 mvPosition=modelViewMatrix*vec4(position,1.0);
  gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
 }`;
 const fragmentShader=`
 precision highp sampler3D;
 uniform sampler3D uNoise;
 uniform vec3 uCamera,uScale;
 uniform float uTime,uSeed,uOpacity,uExtinction;
 varying vec3 vLocal;
 #include <fog_pars_fragment>
 float noiseAt(vec3 p){
  return texture(uNoise,p*.13).r*.65+texture(uNoise,p*.29+vec3(.37)).r*.35;
 }
 void main(){
  vec3 ray=normalize(vLocal-uCamera);
  float b=dot(uCamera,ray),c=dot(uCamera,uCamera)-1.0,disc=b*b-c;
  if(disc<=0.0)discard;
  float root=sqrt(disc),entry=max(0.0,-b-root),leave=-b+root;
  float stride=(leave-entry)/20.0,metres=length(ray*uScale)*stride;
  vec3 light=vec3(0.0);float alpha=0.0;
  for(int i=0;i<20;i++){
   vec3 p=uCamera+ray*(entry+(float(i)+.5)*stride);
   vec3 drift=vec3(uTime*.07,-uTime*.11,uTime*.04);
   float n=noiseAt(p*4.5+drift+vec3(uSeed));
   float billow=texture(uNoise,p*.065+drift*.025+vec3(uSeed*.17)).r;
   float radius=length(p);
   float envelope=1.0-smoothstep(.55,1.0,radius+(.5-billow)*.32*smoothstep(.35,1.0,radius));
   float density=envelope*(.6+.8*n)*uOpacity;
   float sampleAlpha=1.0-exp(-density*metres*uExtinction);
   float lighting=clamp(.46+p.y*.28+(n-.5)*.55,0.0,1.0);
   vec3 colour=mix(vec3(.23,.26,.265),vec3(.53,.55,.54),lighting);
   light+=(1.0-alpha)*sampleAlpha*colour;
   alpha+=(1.0-alpha)*sampleAlpha;
   if(alpha>.995)break;
  }
  if(alpha<.003)discard;
  gl_FragColor=vec4(light/max(alpha,.001),alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
 }`;
 function remove(id,mesh){scene.remove(mesh);mesh.material.dispose();clouds.delete(id);}
 return {
  update(game,reducedMotion=false,visible=true){
   for(const s of game.smokes){
    let mesh=clouds.get(s.id);
    if(!mesh){
     const material=new THREE.ShaderMaterial({vertexShader,fragmentShader,transparent:true,depthWrite:false,fog:true,
      uniforms:THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{
       uNoise:{value:noise},uCamera:{value:new THREE.Vector3()},uScale:{value:new THREE.Vector3()},
       uTime:{value:0},uSeed:{value:s.id*.713},uOpacity:{value:1},uExtinction:{value:SMOKE.extinction}
      }])});
     // Uniform cloning must not duplicate the shared texture's GPU allocation.
     material.uniforms.uNoise.value=noise;
     mesh=new THREE.Mesh(geometry,material);mesh.name='smoke-volume';scene.add(mesh);clouds.set(s.id,mesh);
    }
    const v=smokeVolume(s),u=mesh.material.uniforms;
    mesh.visible=visible;mesh.position.set(v.x,v.y,v.z);mesh.scale.set(v.radius,v.height,v.radius);mesh.updateMatrixWorld();
    u.uCamera.value.copy(camera.position);mesh.worldToLocal(u.uCamera.value);u.uScale.value.copy(mesh.scale);
    u.uTime.value=reducedMotion?0:game.time;u.uOpacity.value=v.opacity;
    // Back faces keep the volume visible when the camera enters it.
    mesh.material.side=u.uCamera.value.lengthSq()<1?THREE.BackSide:THREE.FrontSide;
   }
   for(const[id,mesh]of clouds)if(!game.smokes.some(s=>s.id===id))remove(id,mesh);
  },
  clear(){for(const[id,mesh]of clouds)remove(id,mesh);},
  dispose(){this.clear();geometry.dispose();noise.dispose();}
 };
}
