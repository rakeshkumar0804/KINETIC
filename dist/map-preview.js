// Small isometric previews use the same cover positions as the playable maps.
export function drawMapCard(canvas,layout,map){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,a=layout.ARENA;
 const palettes={district:['#233239','#718087','#91a5a6','#515f64'],harbor:['#16343e','#577a82','#9dbabe','#3b6671'],quarry:['#624734','#bd8c5c','#e3b889','#875e42'],citadel:['#293d3c','#73867d','#b3b7a2','#506660'],substation:['#1c3242','#577b94','#9ec9e8','#344f63']};
 const [bg,side,top,shadow]=palettes[map.id]||palettes.district;
 const gradient=c.createLinearGradient(0,0,w,h);gradient.addColorStop(0,bg);gradient.addColorStop(1,'#0a1720');c.fillStyle=gradient;c.fillRect(0,0,w,h);
 const scale=Math.min((w-32)/((a.x1-a.x0)+(a.z1-a.z0)),(h-30)/(((a.x1-a.x0)+(a.z1-a.z0))*.36));
 const cx=(a.x0+a.x1)/2,cz=(a.z0+a.z1)/2;
 const point=(x,z,y=0)=>[w*.5+(x-cx-z+cz)*scale,h*.49+(x-cx+z-cz)*scale*.36-y*scale*.9];
 const poly=(pts,color)=>{c.fillStyle=color;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();c.fill();};
 poly([[a.x0,a.z0],[a.x1,a.z0],[a.x1,a.z1],[a.x0,a.z1]].map(([x,z])=>point(x,z)),shadow);
 for(const b of [...layout.COVER].sort((x,y)=>(x.x+x.z)-(y.x+y.z))){
  const x=b.x-b.w/2,z=b.z-b.d/2,y=b.y||0,height=b.h||1;
  const p=[point(x,z,y+height),point(x+b.w,z,y+height),point(x+b.w,z+b.d,y+height),point(x,z+b.d,y+height)];
  poly([p[1],point(x+b.w,z,y),point(x+b.w,z+b.d,y),p[2]],shadow);
  poly([p[2],point(x+b.w,z+b.d,y),point(x,z+b.d,y),p[3]],side);poly(p,top);
  c.strokeStyle=bg+'60';c.lineWidth=.6;c.stroke();
 }
 const vignette=c.createLinearGradient(0,0,0,h);vignette.addColorStop(0,'#06121a00');vignette.addColorStop(1,'#06121a66');c.fillStyle=vignette;c.fillRect(0,0,w,h);
}
