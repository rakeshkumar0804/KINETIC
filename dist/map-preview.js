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

// ---- Lobby preview banner -------------------------------------------------
// Non-loaded maps get a wide, high-resolution isometric scene drawn from the
// same layout data as the playable map — skyline, shaded structures with lit
// windows, ground grid, zone beams — instead of the small card thumbnail
// stretched across the banner. Rendered once per map and cached by caller.
export const MAP_BANNER_MOODS={
 district:{sky:['#3a2c33','#8a5a44','#c97e52'],horizon:'#5c4038',ground:'#2e3436',grid:'#46525a',sun:'#ffb37e',skyline:'towers'},
 harbor:{sky:['#10242f','#1d4552','#3d7a86'],horizon:'#27505c',ground:'#22333a',grid:'#3a5560',sun:'#a8ecff',skyline:'cranes'},
 quarry:{sky:['#33231c','#7a4c30','#c98a54'],horizon:'#6e4630',ground:'#4a3626',grid:'#6e5238',sun:'#ffd9a0',skyline:'mesas'},
 citadel:{sky:['#1c2a2c','#38504c','#6d8a7c'],horizon:'#41584f',ground:'#2c3a34',grid:'#46584e',sun:'#f3d9ae',skyline:'towers'},
 substation:{sky:['#0e1e30','#1c3a54','#35648c'],horizon:'#26465e',ground:'#22323e',grid:'#38566c',sun:'#a8dcff',skyline:'pylons'}
};
const KIND_TINT={cargo:.16,machine:-.12,rock:-.14,wall:0,barrier:-.06,tower:.05,rail:.22,crate:.14,wreck:-.18,tank:-.08,reactor:.2,furnace:.24,support:-.04,perimeter:-.1};
function hexRgb(hex){if(hex[0]!=='#'){const p=hex.match(/[\d.]+/g).map(Number);return[p[0],p[1],p[2]];}const n=parseInt(hex.slice(1),16);return[n>>16&255,n>>8&255,n&255];}
function rgba(hex,a){const[r,g,b]=hexRgb(hex);return `rgba(${r},${g},${b},${a})`;}
export function shade(hex,amt){ // amt -1..1 toward black/white
 const[r,g,b]=hexRgb(hex),t=amt<0?0:255,p=Math.abs(amt);
 const f=v=>Math.round(v+(t-v)*p);
 return `rgb(${f(r)},${f(g)},${f(b)})`;
}
function hash(n){let x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);}
export function bannerBoxes(layout){
 const boxes=[];
 for(const b of layout.COVER||[])boxes.push({x:b.x,z:b.z,w:b.w,d:b.d,y:b.y||0,h:b.h||1,kind:b.kind||'barrier'});
 for(const p of layout.PLATFORMS||[])boxes.push({x:(p.x0+p.x1)/2,z:(p.z0+p.z1)/2,w:p.x1-p.x0,d:p.z1-p.z0,y:0,h:p.h||1,kind:'platform'});
 for(const r of layout.ROOFS||[])boxes.push({x:r.x,z:r.z,w:r.w,d:r.d,y:Math.max(0,(r.y||0)-(r.thickness||1)),h:r.thickness||1,kind:'roof'});
 return boxes.sort((a,b)=>(a.x+a.z)-(b.x+b.z)||(a.y-b.y));
}
export function drawMapBanner(canvas,layout,map){
 const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
 const mood=MAP_BANNER_MOODS[map.id]||MAP_BANNER_MOODS.district;
 const[bg,side,top,shadow,accent]=MAP_CARD_PALETTES[map.id]||MAP_CARD_PALETTES.district;
 const poly=(pts,color,alpha=1)=>{c.globalAlpha=alpha;c.fillStyle=color;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fill();c.globalAlpha=1;};
 const line=(pts,color,width=1,alpha=1)=>{c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=width;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke();c.globalAlpha=1;};
 // Sky + low sun glow.
 const sky=c.createLinearGradient(0,0,0,H*.62);
 sky.addColorStop(0,mood.sky[0]);sky.addColorStop(.55,mood.sky[1]);sky.addColorStop(1,mood.sky[2]);
 c.fillStyle=sky;c.fillRect(0,0,W,H);
 const sunX=W*(.68+hash(map.id.length*7)*.14),sunY=H*.30;
 const glow=c.createRadialGradient(sunX,sunY,0,sunX,sunY,H*.62);
 glow.addColorStop(0,rgba(mood.sun,.5));glow.addColorStop(.18,rgba(mood.sun,.22));
 glow.addColorStop(.45,rgba(mood.sun,.09));glow.addColorStop(1,rgba(mood.sun,0));
 c.fillStyle=glow;c.fillRect(sunX-H*.62,sunY-H*.62,H*1.24,H*1.24);
 // Distant skyline silhouettes per map mood.
 const horizon=H*.335,seed=map.id.split('').reduce((s,ch)=>s+ch.charCodeAt(0),0);
 const sil=shade(mood.horizon,-.25);
 for(let i=0,x=-40;x<W+40;i++){
  const r1=hash(seed+i*3.1),r2=hash(seed+i*7.7);
  if(mood.skyline==='mesas'){
   const w=180+r1*320,hgt=H*(.10+r2*.16);
   poly([[x,horizon],[x+w*.18,horizon-hgt],[x+w*.82,horizon-hgt],[x+w,horizon]],sil,.85);
   x+=w*.72;
  }else if(mood.skyline==='cranes'){
   const w=90+r1*90,hgt=H*(.16+r2*.2);
   poly([[x,horizon],[x,horizon-hgt],[x+7,horizon-hgt],[x+7,horizon]],sil,.9);
   poly([[x-30,horizon-hgt],[x+w,horizon-hgt],[x+w,horizon-hgt+6],[x-30,horizon-hgt+6]],sil,.9);
   line([[x+w-8,horizon-hgt+6],[x+w-8,horizon-hgt*.45]],sil,3,.9);
   x+=w+50+r2*90;
  }else if(mood.skyline==='pylons'){
   const w=70+r1*50,hgt=H*(.18+r2*.18),cx=x+w/2;
   poly([[x,horizon],[cx-5,horizon-hgt],[cx+5,horizon-hgt],[x+w,horizon]],sil,.85);
   line([[cx-w*.75,horizon-hgt*.92],[cx+w*.75,horizon-hgt*.92]],sil,4,.85);
   line([[cx-w*.55,horizon-hgt*.72],[cx+w*.55,horizon-hgt*.72]],sil,4,.85);
   x+=w+70+r2*110;
  }else{
   const w=46+r1*86,hgt=H*(.12+r2*.30);
   poly([[x,horizon],[x,horizon-hgt],[x+w,horizon-hgt],[x+w,horizon]],sil,.88);
   for(let wy=horizon-hgt+12;wy<horizon-10;wy+=17)for(let wx=x+8;wx<x+w-8;wx+=15)
    if(hash(wx*1.3+wy)>.62)poly([[wx,wy],[wx+5,wy],[wx+5,wy+7],[wx,wy+7]],mood.sun,.5);
   x+=w+8+r2*36;
  }
 }
 // Isometric projection framed to fill the wide banner; vertical crop is
 // intentional — the scene bleeds off the edges like a camera shot.
 const boxes=bannerBoxes(layout),arena=layout.ARENA;
 let x0=arena.x0,x1=arena.x1,z0=arena.z0,z1=arena.z1;
 const spanX=x1-x0,spanZ=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2;
 const s=(W*.94)/(spanX+spanZ),squash=.365,lift=1.55;
 const P=(x,z,y=0)=>[W*.5+(x-cx-(z-cz))*s,H*.665+((x-cx)+(z-cz))*s*squash-y*s*lift];
 // Ground: slab bleeding past the frame, grid, speckle, arena edge glow.
 const gExt=26;
 poly([P(x0-gExt,z0-gExt),P(x1+gExt,z0-gExt),P(x1+gExt,z1+gExt),P(x0-gExt,z1+gExt)],mood.ground);
 for(let gx=Math.ceil(x0/8)*8;gx<=x1;gx+=8)line([P(gx,z0),P(gx,z1)],mood.grid,1,.45);
 for(let gz=Math.ceil(z0/8)*8;gz<=z1;gz+=8)line([P(x0,gz),P(x1,gz)],mood.grid,1,.45);
 for(let i=0;i<260;i++){
  const px=x0+hash(seed+i*1.7)*spanX,pz=z0+hash(seed+i*2.9)*spanZ,[sx,sy]=P(px,pz);
  if(sy>H||sy<0)continue;
  poly([[sx,sy],[sx+3,sy+1],[sx+1,sy+3]],hash(i)>.5?mood.grid:shade(mood.ground,-.3),.5);
 }
 const edge=[P(x0,z0),P(x1,z0),P(x1,z1),P(x0,z1)];
 line([...edge,edge[0]],accent,2,.4);
 // Zone glow discs under structures.
 for(const zone of layout.ZONES||[]){
  const[zx,zy]=P(zone.x,zone.z),rx=9*s,ry=rx*squash;
  for(const[k,a]of[[1,.10],[.66,.14],[.4,.2]]){
   const pts=[];for(let i=0;i<20;i++){const t=i/20*Math.PI*2;pts.push([zx+Math.cos(t)*rx*k,zy+Math.sin(t)*ry*k]);}
   poly(pts,accent,a);
  }
 }
 // Roads linking zones + deterministic ground props fill sparse maps.
 const zones=layout.ZONES||[];
 for(let i=0;i<zones.length-1;i++){
  line([P(zones[i].x,zones[i].z),P(zones[i+1].x,zones[i+1].z)],shade(mood.ground,-.35),Math.max(10,4.4*s),.5);
  line([P(zones[i].x,zones[i].z),P(zones[i+1].x,zones[i+1].z)],accent,2,.22);
 }
 const props=[];
 for(let i=0;i<30;i++){
  const px=x0+6+hash(seed+i*3.7)*(spanX-12),pz=z0+6+hash(seed+i*5.3)*(spanZ-12);
  if(boxes.some(b=>Math.abs(b.x-px)<b.w/2+2&&Math.abs(b.z-pz)<b.d/2+2))continue;
  props.push({x:px,z:pz,w:1.6+hash(i*1.3)*2.2,d:1.6+hash(i*2.1)*2.2,y:0,h:.8+hash(i*3.9)*1.1,kind:i%3?'crate':'cargo'});
 }
 boxes.push(...props);boxes.sort((a,b)=>(a.x+a.z)-(b.x+b.z)||(a.y-b.y));
 // Structures with cast shadows, per-kind tint, lit windows on tall faces.
 for(const b of boxes){
  const x=b.x-b.w/2,z=b.z-b.d/2,hgt=Math.max(b.h,b.kind==='perimeter'?b.h:1.0);
  const tint=(KIND_TINT[b.kind]??0)+(hash(b.x*3.1+b.z*7.3)-.5)*.14;
  const topC=b.kind==='platform'?shade(side,.1):shade(top,tint-.07);
  const eastC=shade(side,tint-.16),southC=shade(shadow,tint+.05);
  if(b.y===0&&b.kind!=='platform'){
   const sh=hgt*.85;
   poly([P(x+sh,z+sh*.35),P(x+b.w+sh,z+sh*.35),P(x+b.w+sh,z+b.d+sh*.35),P(x+sh,z+b.d+sh*.35)],'#000000',.28);
  }
  const t=[P(x,z,b.y+hgt),P(x+b.w,z,b.y+hgt),P(x+b.w,z+b.d,b.y+hgt),P(x,z+b.d,b.y+hgt)];
  poly([t[1],P(x+b.w,z,b.y),P(x+b.w,z+b.d,b.y),t[2]],eastC);
  poly([t[2],P(x+b.w,z+b.d,b.y),P(x,z+b.d,b.y),t[3]],southC);
  poly(t,topC);
  line([t[3],t[2],t[1]],shade(top,.35),1.4,.55);
  if(b.kind==='roof'){const ix=b.w*.09,iz=b.d*.09;
   poly([P(x+ix,z+iz,b.y+hgt),P(x+b.w-ix,z+iz,b.y+hgt),P(x+b.w-ix,z+b.d-iz,b.y+hgt),P(x+ix,z+b.d-iz,b.y+hgt)],shade(topC,-.14),.8);}
  if(b.kind==='platform')for(let gx=x+6;gx<x+b.w-2;gx+=6)line([P(gx,z,b.y+hgt),P(gx,z+b.d,b.y+hgt)],mood.grid,1,.5);
  if(hgt>=2.8&&b.w>=3&&b.d>=3&&!['rock','platform','roof','perimeter','rail'].includes(b.kind)){ // lit windows on the two visible faces
   const rows=Math.min(4,Math.floor(hgt/1.4));
   for(let r=0;r<rows;r++){
    const wy=b.y+hgt-(r+.65)*(hgt/(rows+.4));
    const colsS=Math.max(1,Math.floor(b.w/2.6)),colsE=Math.max(1,Math.floor(b.d/2.6));
    for(let i=0;i<colsS;i++){if(hash(b.x+i*13+r*7)>.34)continue;
     const wx=x+(i+.5)*(b.w/colsS);
     poly([P(wx-.32,z+b.d,wy),P(wx+.32,z+b.d,wy),P(wx+.32,z+b.d,wy-.55),P(wx-.32,z+b.d,wy-.55)],mood.sun,.75);}
    for(let i=0;i<colsE;i++){if(hash(b.z+i*17+r*11)>.3)continue;
     const wz=z+(i+.5)*(b.d/colsE);
     poly([P(x+b.w,wz-.32,wy),P(x+b.w,wz+.32,wy),P(x+b.w,wz+.32,wy-.55),P(x+b.w,wz-.32,wy-.55)],mood.sun,.55);}
   }
  }
  if(b.kind==='rail'||b.kind==='reactor')line([t[3],t[2]],accent,2.5,.8);
  if(b.kind==='rock')for(const f of[.35,.62]){const yy=b.y+hgt*f;
   line([P(x+b.w,z,yy),P(x+b.w,z+b.d,yy),P(x,z+b.d,yy)],shade(shadow,-.25),2,.35);}
 }
 // Zone beams + diamonds above the scene.
 for(const zone of layout.ZONES||[]){
  const[zx,zy]=P(zone.x,zone.z);
  const beam=c.createLinearGradient(0,zy-H*.15,0,zy);
  beam.addColorStop(0,rgba(accent,0));beam.addColorStop(1,rgba(accent,.42));
  c.globalAlpha=.42;c.fillStyle=beam;
  c.beginPath();c.moveTo(zx-7,zy-H*.15);c.lineTo(zx+7,zy-H*.15);c.lineTo(zx+19,zy);c.lineTo(zx-19,zy);c.closePath();c.fill();c.globalAlpha=1;
  for(const[gr,ga]of[[26,.14],[14,.2]]){c.globalAlpha=ga;c.fillStyle=accent;c.beginPath();c.arc(zx,zy,gr,0,Math.PI*2);c.fill();c.globalAlpha=1;}
  const r=7;poly([[zx,zy-r],[zx+r,zy],[zx,zy+r],[zx-r,zy]],accent,.95);
  poly([[zx,zy-r*.45],[zx+r*.45,zy],[zx,zy+r*.45],[zx-r*.45,zy]],'#ffffff',.9);
 }
 // Atmosphere: far fog, bottom shade for the title text, edge vignette.
 const fog=c.createLinearGradient(0,H*.2,0,H*.64);
 fog.addColorStop(0,rgba(mood.sky[2],.85));fog.addColorStop(1,rgba(mood.sky[2],0));
 c.globalAlpha=.3;c.fillStyle=fog;c.fillRect(0,H*.2,W,H*.44);c.globalAlpha=1;
 const shadeB=c.createLinearGradient(0,H*.42,0,H);
 shadeB.addColorStop(0,'rgba(4,10,16,0)');shadeB.addColorStop(1,'rgba(4,10,16,.82)');
 c.fillStyle=shadeB;c.fillRect(0,H*.42,W,H*.58);
 const shadeL=c.createLinearGradient(0,0,W*.62,0);
 shadeL.addColorStop(0,'rgba(4,10,16,.55)');shadeL.addColorStop(1,'rgba(4,10,16,0)');
 c.fillStyle=shadeL;c.fillRect(0,0,W*.62,H);
 const vig=c.createLinearGradient(0,0,0,H);
 vig.addColorStop(0,'rgba(0,0,0,.28)');vig.addColorStop(.25,'rgba(0,0,0,0)');vig.addColorStop(1,'rgba(0,0,0,.35)');
 c.fillStyle=vig;c.fillRect(0,0,W,H);
 return {boxes:boxes.length,zones:(layout.ZONES||[]).length};
}
