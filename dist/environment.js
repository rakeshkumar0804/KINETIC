// Authored industrial dressing. All textures are generated locally at startup.
import {COVER as G_COVER,ROOFS as G_ROOFS} from './world.js?v=31.6';

export function buildEnvironment({THREE,scene,box,cylinder,ring,label,mat,materials,cover:COVER=G_COVER,roofs:ROOFS=G_ROOFS}){
 let seed=9081;
 const rand=()=>{seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296;};
 const canvas=(w=512,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')];};
 function surface(kind){
  const [c,ctx]=canvas();
  ctx.fillStyle={concrete:'#8b8c82',road:'#42494a',metal:'#c0bbae',brick:'#796252'}[kind];ctx.fillRect(0,0,512,512);
  // Fine aggregate, mottled paint, runoff and broken seams at several scales.
  for(let i=0;i<16000;i++){const a=rand()*.16;ctx.fillStyle=i%2?`rgba(18,24,23,${a})`:`rgba(237,231,207,${a})`;const s=rand()*2+.5;ctx.fillRect(rand()*512,rand()*512,s,s);}
  for(let i=0;i<55;i++){const x=rand()*512,y=rand()*512,r=12+rand()*74,g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(26,30,25,${rand()*.17})`);g.addColorStop(1,'rgba(26,30,25,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);}
  if(kind==='brick'){for(let y=0;y<512;y+=32){ctx.fillStyle='#303c39';ctx.fillRect(0,y,512,2);for(let x=(y/32%2)*32;x<512;x+=64){ctx.fillRect(x,y,2,32);ctx.fillStyle=`rgba(196,151,107,${rand()*.12})`;ctx.fillRect(x+3,y+3,59,26);ctx.fillStyle='#303c39';}}}
  if(kind==='metal'){
   for(let i=0;i<110;i++){const x=rand()*512,y=rand()*512;ctx.fillStyle=`rgba(102,48,21,${.08+rand()*.25})`;ctx.fillRect(x,y,rand()*8+1,rand()*130+12);}
   ctx.fillStyle='#443a3066';ctx.fillRect(0,0,512,8);ctx.fillRect(0,504,512,8);
   for(let i=0;i<35;i++){ctx.strokeStyle='#e7dcc688';ctx.lineWidth=.5;const x=rand()*512,y=rand()*512;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+rand()*35,y+rand()*9);ctx.stroke();}
  }
  if(kind==='road'||kind==='concrete'){
   for(let i=0;i<8;i++){let x=rand()*512,y=rand()*512;ctx.strokeStyle=kind==='road'?'#171f2170':'#333a374a';ctx.lineWidth=kind==='road'?1.7:1;ctx.beginPath();ctx.moveTo(x,y);for(let j=0;j<7;j++){x+=(rand()-.5)*50;y+=rand()*27;ctx.lineTo(x,y);}ctx.stroke();}
  }
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.anisotropy=4;return tex;
 }
 const concrete=surface('concrete'),road=surface('road'),metal=surface('metal'),brick=surface('brick');
 for(const name of ['wall','floor','asphalt','cargoBlue','cargoOrange','cargoWhite','roof','brick']){
  const m=materials[name],t=(name==='asphalt'?road:name==='brick'?brick:name.startsWith('cargo')||name==='roof'?metal:concrete).clone();
  t.needsUpdate=true;if(name==='floor')t.repeat.set(30,35);if(name==='asphalt')t.repeat.set(4,14);if(name==='roof')t.repeat.set(3,3);
  m.map=t;m.bumpMap=name==='floor'||name==='asphalt'?null:t;m.bumpScale=.035;m.roughness=.9;m.needsUpdate=true;
 }
 // Keep asphalt at a consistent six-metre texture scale on short and long roads.
 scene.traverse(o=>{if(!o.isMesh||o.material!==materials.asphalt)return;const m=o.material.clone(),t=road.clone();t.repeat.set(o.scale.x/6,o.scale.z/6);t.needsUpdate=true;m.map=t;m.bumpMap=null;m.color.set('#b1b9b8');o.material=m;});
 materials.floor.color.set('#b1afa0');materials.wall.color.set('#c4c0ac');materials.asphalt.color.set('#b1b9b8');
 materials.cargoBlue.color.set('#446d79');materials.cargoOrange.color.set('#a85a38');materials.cargoWhite.color.set('#9a9c82');materials.roof.color.set('#697675');materials.brick.color.set('#c0a58c');
 mat('soot','#222c2d',.12,.96);mat('rust','#70402a',.35,.94);mat('rubble','#77796c',.02,1);mat('sandbag','#74745b',0,1);
 mat('windows','#253b43',.55,.28);mat('amber','#f4bc69',.15,.55,'#e78539',2.2);mat('sectorBlue','#3c6b74',.15,.85);
 // A cloudy evening dome replaces the featureless background and cone mountains.
 const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{},vertexShader:`varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,fragmentShader:`
  varying vec3 vDir;
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
  void main(){vec3 d=normalize(vDir);float h=max(d.y,0.);vec3 col=mix(vec3(.57,.43,.31),vec3(.12,.21,.27),smoothstep(0.,.65,h));vec2 p=d.xz/(.22+h)*3.;float n=noise(p)*.6+noise(p*2.1)*.27+noise(p*4.2)*.13;float clouds=smoothstep(.42,.69,n)*smoothstep(.02,.22,h);col=mix(col,vec3(.18,.23,.26),clouds*.8);float sun=pow(max(dot(d,normalize(vec3(-.7,.29,.5))),0.),38.);col+=vec3(.5,.24,.08)*sun;gl_FragColor=vec4(col,1.);}`});
 const sky=new THREE.Mesh(new THREE.SphereGeometry(205,32,16),skyMat);sky.renderOrder=-10;scene.add(sky);
 // Wrecked cargo trucks are real solid cover, using the shared collision bounds.
 for(const c of COVER.filter(c=>c.kind==='wreck')){
  const g=new THREE.Group();g.position.set(c.x,0,c.z);scene.add(g);
  box(0,.62,0,c.w,.55,c.d,materials.soot,g);box(0,1.25,c.d*.12,c.w-.12,.8,c.d*.65,materials.rust,g);
  box(0,1.45,-c.d*.32,c.w-.08,1.5,c.d*.29,materials.cargoBlue,g);
  box(0,1.8,-c.d*.468,c.w-.4,.5,.035,materials.windows,g);box(0,2.22,-c.d*.32,c.w,.12,c.d*.3,materials.dark,g);
  box(0,.86,-c.d*.5,c.w,.15,.08,materials.edge,g);
  for(const x of [-c.w*.5,c.w*.5])for(const z of [-c.d*.32,c.d*.3]){const wheel=cylinder(x,.48,z,.48,.28,materials.soot,g,12);wheel.rotation.z=Math.PI/2;}
  for(const x of [-c.w*.34,c.w*.34])box(x,.97,-c.d*.506,.35,.17,.04,materials.pale,g);
  for(let z=-c.d*.13;z<c.d*.4;z+=.7)for(const x of [-c.w*.48,c.w*.48])box(x,1.42,z,.08,1.1,.08,materials.edge,g);
 }
 // Container end doors, latches, repair patches and faded serial numbers.
 for(const [i,c] of COVER.entries()){
  const y=c.y||0;
  if(c.kind==='cargo'){
   for(const x of [-.2,.2])box(c.x+x*c.w,y+1.5,c.z+c.d/2+.065,.045,2.7,.07,materials.rust);
   box(c.x,y+1.5,c.z+c.d/2+.07,.035,2.85,.035,materials.dark);
   for(const x of [-.2,.2])box(c.x+x*c.w,y+1.4,c.z+c.d/2+.12,.25,.05,.06,materials.edge);
   label(`SCU ${String(1000+i*13)} / 09`,c.x-c.w*.16,y+2.54,c.z+c.d/2+.08,Math.min(c.w*.66,3.6),.28,'#d1cead',null,60);
   box(c.x+c.w*.3,y+.8,c.z+c.d/2+.025,c.w*.22,.5,.028,materials.rust).castShadow=false;
  }
  if(c.kind==='wall'&&c.h>5){
   const alongX=c.w>c.d,length=alongX?c.w:c.d;
   for(let a=-length/2+1.1;a<length/2-.5;a+=2.8){
    const x=c.x+(alongX?a:c.w/2+.032),z=c.z+(alongX?c.d/2+.032:a),width=alongX?1.65:.06,depth=alongX?.06:1.65;
    box(x,y+c.h-1.35,z,width,.85,depth,materials.windows);
    box(x,y+c.h-1.35,z,alongX?.045:.08,.89,alongX?.08:.045,materials.rust);
    box(x,y+c.h-1.35,z,width+.025,.04,depth+.025,materials.edge);
   }
   const stripe=box(c.x,y+1.6,c.z,c.w+.055,.4,c.d+.055,c.x<-20?materials.rust:materials.sectorBlue);stripe.castShadow=false;
  }
  if(c.kind==='barrier'&&c.h<1.5&&c.w>2&&y===0){
   // Broken edges and a few sandbags sit within the existing protective footprint.
   for(let j=0;j<3;j++){const b=box(c.x-c.w*.3+j*c.w*.3,c.h-.08,c.z,.7,.18,c.d*.7,materials.sandbag);b.rotation.y=(rand()-.5)*.16;}
  }
 }
 // Facade braces and rooftop mechanical equipment add scale without closing doors.
 for(const r of ROOFS){if(r.foundry)continue;
  for(const x of [r.x-r.w*.39,r.x+r.w*.39]){
   box(x,r.y/2,r.z-r.d/2+.05,.2,r.y,.25,materials.rust);
   box(x,r.y+.8,r.z+1,1.4,1.25,2,materials.dark);box(x,r.y+1.45,r.z+1,1.5,.1,2.1,materials.edge);
   for(let n=0;n<5;n++)box(x-.5+n*.25,r.y+.9,r.z+2.02,.07,.6,.04,materials.edge);
  }
  for(let n=0;n<4;n++)box(r.x-r.w*.35+n*r.w*.23,r.y+.20,r.z-r.d*.2,1.2,.08,r.d*.35,materials.windows);
 }
 // Pipe bridges across lanes: supports stay embedded in existing cargo/wall cover.
 function beam(a,b,width,material){const va=new THREE.Vector3(...a),vb=new THREE.Vector3(...b),delta=vb.clone().sub(va),m=box(...va.clone().add(vb).multiplyScalar(.5).toArray(),width,delta.length(),width,material);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());return m;}
 for(const z of [14,43]){
  for(const x of [-12,12])box(x,4.4,z,.22,8.8,.24,materials.rust);
  for(const y of [7.6,8.7])box(0,y,z,25,.16,.2,materials.rust);
  for(let x=-12;x<12;x+=3)beam([x,7.6,z],[x+3,8.7,z],.12,materials.rust);
  for(const off of [-.38,.38]){const pipe=cylinder(0,8.15,z+off,.24,26,materials.edge,scene,12);pipe.rotation.z=Math.PI/2;}
 }
 // Relay radio mast, antenna arms, suspended service cables.
 for(const x of [-1,1])for(const z of [-1,1])beam([x,5.5,z-10],[x*.34,18,z*.34-10],.13,materials.edge);
 for(let y=7;y<18;y+=2){beam([-1,y,-11],[1,y+2,-9],.075,materials.rust);box(0,y,-10,2,.09,2,materials.dark);}
 box(0,18.4,-10,.13,3,.13,materials.rust);box(0,19.7,-10,.2,.2,.2,materials.red);
 for(const y of [14,16.5]){box(0,y,-10,5,.1,.1,materials.edge);box(-2.3,y,-10,.15,1.3,.15,materials.pale);box(2.3,y,-10,.15,1.3,.15,materials.pale);}
 function cable(a,b,sag){const pts=[];for(let i=0;i<=24;i++){const t=i/24;pts.push(new THREE.Vector3(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-Math.sin(t*Math.PI)*sag,a[2]+(b[2]-a[2])*t));}scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:'#151f22'})));}
 cable([-46,9.8,25],[-46,9.8,-10],2.2);cable([46,9.8,25],[46,9.8,-10],2.2);cable([-12,8.8,43],[12,8.8,14],2);cable([0,17,-10],[21,14,-34],2.8);
 // Shallow scatter is decorative; substantial wrecks remain in world collision data.
 for(let i=0;i<230;i++){
  const c=COVER[Math.floor(rand()*COVER.length)];if(c.y||c.kind==='wreck')continue;
  const x=c.x+(rand()-.5)*(c.w+2),z=c.z+c.d/2+.25+rand()*.8;
  const chunk=box(x,.025+rand()*.035,z,.07+rand()*.3,.05+rand()*.08,.1+rand()*.32,i%3?materials.rubble:materials.rust);chunk.rotation.y=rand()*6.28;chunk.castShadow=false;
 }
 // Ground decals: tyre scuffs, oil stains, shell impacts and worn loading zones.
 const [decalCanvas,dc]=canvas();
 for(let i=0;i<35;i++){const x=256+(rand()-.5)*220,y=256+(rand()-.5)*220,r=20+rand()*85,g=dc.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(12,20,19,.17)');g.addColorStop(1,'rgba(12,20,19,0)');dc.fillStyle=g;dc.fillRect(x-r,y-r,r*2,r*2);}
 const stain=new THREE.CanvasTexture(decalCanvas),stainMat=new THREE.MeshBasicMaterial({map:stain,transparent:true,opacity:.72,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 for(const [x,z,s] of [[3,40,9],[-20,32,7],[22,20,8],[-34,-16,8],[6,-23,9],[35,-29,9],[-6,8,7],[24,45,9]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(s,s),stainMat);m.rotation.x=-Math.PI/2;m.rotation.z=rand()*6.28;m.position.set(x,.05,z);scene.add(m);}
 for(const x of [-2.9,-2.3,2.3,2.9])for(let z=30;z<51;z+=.32)box(x,.035,z,.18,.008,.18,materials.soot).castShadow=false;
 for(const [text,x,z,color] of [['09',0,42,'#d7ba75'],['RELAY',0,1,'#94c7c7'],['FOUNDRY',-34,-10,'#bd784e']]){const sign=label(text,x,.055,z,text==='09'?4:8,text==='09'?3:1,color,null,110);sign.rotation.x=-Math.PI/2;}
 // Tall refinery silhouettes beyond the perimeter frame the playable district.
 for(let i=0;i<21;i++){
  const side=i%3,x=side===0?-68-rand()*19:side===1?68+rand()*19:(rand()-.5)*126,z=side===2?-74-rand()*12:-52+Math.floor(i/3)*18,h=12+rand()*23,w=9+rand()*10,d=8+rand()*12;
  box(x,h/2,z,w,h,d,materials.soot);box(x,h+.3,z,w+.4,.6,d+.4,materials.roof);
  for(let y=4;y<h-1;y+=3.6)for(let px=-w/2+1;px<w/2;px+=2.8)box(x+px,y,z+d/2+.03,1.2,1.4,.04,(i+Math.round(y))%5===0?materials.amber:materials.windows);
  if(i%3===0){cylinder(x,h+5,z,.6,10,materials.rust,scene,12);box(x,h+10.2,z,.18,.2,.18,materials.red);}
 }
 // Soft smoke is confined to chimneys and the outskirts, above combat visibility.
 const [smokeCanvas,sc]=canvas(128),gradient=sc.createRadialGradient(64,64,0,64,64,63);gradient.addColorStop(0,'rgba(118,120,112,.55)');gradient.addColorStop(.5,'rgba(100,106,102,.32)');gradient.addColorStop(1,'rgba(80,91,93,0)');sc.fillStyle=gradient;sc.fillRect(0,0,128,128);
 const smokeTexture=new THREE.CanvasTexture(smokeCanvas),smoke=[];
 for(const [x,y,z] of [[-39,12.7,-28],[-29,12.7,-28],[70,23,-47],[-69,25,16]])for(let i=0;i<10;i++){
  const t=i/10,sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:smokeTexture,transparent:true,opacity:Math.sin(t*Math.PI)*.31,depthWrite:false,color:'#87918d',rotation:rand()*6.28}));sprite.position.set(x+t*8,y+t*17,z);sprite.scale.setScalar(2.2+t*9);scene.add(sprite);smoke.push({sprite,x,y,z,offset:t,drift:rand()*2});
 }
 // Warm practical lighting and cold relay indicators make sectors distinguishable.
 for(const [x,y,z,w,color] of [[-34,4.7,-12.1,11,'#e6a061'],[0,4.8,-3.66,12,'#79c9d0'],[36.5,5.3,-25.5,15,'#e3b379']]){
  box(x,y,z,w,.07,.08,color==='#79c9d0'?materials.teal:materials.amber);
  const light=new THREE.PointLight(color,22,10,2);light.position.set(x,y-.5,z+1.5);scene.add(light);
 }
 return {update(time,camera,motion=true){sky.position.copy(camera.position);if(!motion)return;for(const p of smoke){const t=(time*.045+p.offset)%1;p.sprite.position.set(p.x+t*8,p.y+t*17,p.z+Math.sin(t*4+p.drift)*1.8);p.sprite.scale.setScalar(2.2+t*9);p.sprite.material.opacity=Math.sin(t*Math.PI)*.31;}}};
}
