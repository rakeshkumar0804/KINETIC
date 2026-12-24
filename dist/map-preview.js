// Small isometric previews use the same cover positions as the playable maps.
// Thumbnails frame the built-up content (not the whole arena incl. perimeter
// walls) and draw platforms/roofs too, so sparse maps still read as places.
export const MAP_CARD_PALETTES={
 district:['#2b3a42','#7d8f96','#c3d2d2','#42545c','#f3b27e'],
 harbor:['#173c47','#5f8a94','#b7d3d6','#2f5b68','#72e8ff'],
 quarry:['#6e4f36','#c99a68','#f0cd9c','#96694a','#ffd9a0'],
 citadel:['#31463f','#82988a','#ccd2b4','#4c6659','#f3b27e'],
 substation:['#1e3a4d','#648da9','#b9def2','#33566e','#72e8ff']
};
export function mapCardBoxes(layout){
 const boxes=[];
 for(const b of layout.COVER||[])if(b.kind!=='perimeter')boxes.push({x:b.x,z:b.z,w:b.w,d:b.d,y:b.y||0,h:b.h||1});
 for(const p of layout.PLATFORMS||[])boxes.push({x:(p.x0+p.x1)/2,z:(p.z0+p.z1)/2,w:p.x1-p.x0,d:p.z1-p.z0,y:0,h:p.h||1,platform:true});
 for(const r of layout.ROOFS||[])boxes.push({x:r.x,z:r.z,w:r.w,d:r.d,y:Math.max(0,(r.y||0)-(r.thickness||1)),h:r.thickness||1,roof:true});
 return boxes.sort((a,b)=>(a.x+a.z)-(b.x+b.z)||(a.y-b.y));
}
export function drawMapCard(canvas,layout,map){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 const [bg,side,top,shadow,accent]=MAP_CARD_PALETTES[map.id]||MAP_CARD_PALETTES.district;
 const sky=c.createLinearGradient(0,0,0,h);sky.addColorStop(0,bg);sky.addColorStop(.55,'#101e28');sky.addColorStop(1,'#08131c');
 c.fillStyle=sky;c.fillRect(0,0,w,h);
 const boxes=mapCardBoxes(layout);
 // Frame the content bounds (with a margin), not the full arena: Citadel and
 // Substation arenas are large and square, which shrank their cover to specks.
 let x0=1/0,x1=-1/0,z0=1/0,z1=-1/0;
 for(const b of boxes){x0=Math.min(x0,b.x-b.w/2);x1=Math.max(x1,b.x+b.w/2);z0=Math.min(z0,b.z-b.d/2);z1=Math.max(z1,b.z+b.d/2);}
 if(!boxes.length){const a=layout.ARENA;x0=a.x0;x1=a.x1;z0=a.z0;z1=a.z1;}
 const pad=7;x0-=pad;x1+=pad;z0-=pad;z1+=pad;
 const span=(x1-x0)+(z1-z0),cx=(x0+x1)/2,cz=(z0+z1)/2;
 const scale=Math.min((w-18)/span,(h-16)/(span*.36));
 const point=(x,z,y=0)=>[w*.5+(x-cx-z+cz)*scale,h*.54+(x-cx+z-cz)*scale*.36-y*scale*1.55];
 const poly=(pts,color)=>{c.fillStyle=color;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();c.fill();};
 // Ground slab with a lit top edge so the map reads as a raised diorama.
 const g=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]].map(([x,z])=>point(x,z));
 poly([g[1],point(x1,z0,-2.2),point(x1,z1,-2.2),g[2]],'#0a141c');
 poly([g[2],point(x1,z1,-2.2),point(x0,z1,-2.2),g[3]],'#0d1a24');
 poly(g,shadow);
 c.strokeStyle=accent+'55';c.lineWidth=1;c.beginPath();g.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();c.stroke();
 for(const b of boxes){
  const x=b.x-b.w/2,z=b.z-b.d/2,height=Math.max(b.h,1.1);
  const p=[point(x,z,b.y+height),point(x+b.w,z,b.y+height),point(x+b.w,z+b.d,b.y+height),point(x,z+b.d,b.y+height)];
  poly([p[1],point(x+b.w,z,b.y),point(x+b.w,z+b.d,b.y),p[2]],shadow);
  poly([p[2],point(x+b.w,z+b.d,b.y),point(x,z+b.d,b.y),p[3]],side);
  poly(p,b.platform?side:top);
  c.strokeStyle=b.roof?accent+'88':bg+'90';c.lineWidth=.7;c.stroke();
 }
 // Zone landmarks: small accent diamonds so each map has focal points.
 for(const zone of layout.ZONES||[]){
  const [zx,zy]=point(zone.x,zone.z,0),r=3.2;
  poly([[zx,zy-r],[zx+r,zy],[zx,zy+r],[zx-r,zy]],accent);
 }
 const vignette=c.createLinearGradient(0,0,0,h);vignette.addColorStop(0,'#06121a00');vignette.addColorStop(1,'#06121a55');c.fillStyle=vignette;c.fillRect(0,0,w,h);
}
