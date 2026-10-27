// Convex sandstone outlines shared by the renderer, movement and ballistics.
// Every outline fits inside the authored cover footprint, keeping routes open.
const cross=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
export function rockOutline(c,scale=1){
 let seed=(Math.imul(Math.round(c.x*97),73856093)^Math.imul(Math.round(c.z*89),19349663))>>>0;
 const points=[];
 for(let i=0;i<16;i++){
  const a=i*Math.PI/8;seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const r=.94+(seed/4294967296)*.06,co=Math.cos(a),si=Math.sin(a);
  points.push({x:c.x+Math.sign(co)*Math.sqrt(Math.abs(co))*c.w*.5*scale*r,z:c.z+Math.sign(si)*Math.sqrt(Math.abs(si))*c.d*.5*scale*r});
 }
 points.sort((a,b)=>a.x-b.x||a.z-b.z);
 const lower=[],upper=[];
 for(const p of points){while(lower.length>1&&cross(lower.at(-2),lower.at(-1),p)<=0)lower.pop();lower.push(p);}
 for(const p of [...points].reverse()){while(upper.length>1&&cross(upper.at(-2),upper.at(-1),p)<=0)upper.pop();upper.push(p);}
 return lower.slice(0,-1).concat(upper.slice(0,-1));
}
export function polygonPlanes(points){return points.map((a,i)=>{const b=points[(i+1)%points.length],length=Math.hypot(b.x-a.x,b.z-a.z),nx=(b.z-a.z)/length,nz=-(b.x-a.x)/length;return{nx,nz,c:nx*a.x+nz*a.z};});}
export function overlapsSolid(b,x,z,r=0){
 if(x<=b.x0-r||x>=b.x1+r||z<=b.z0-r||z>=b.z1+r)return false;
 return !b.planes||b.planes.every(p=>p.nx*x+p.nz*z<p.c+r);
}
export function rayPrism(o,d,b,max=160){
 let lo=0,hi=max;
 const planes=[...b.planes.map(p=>[p.nx,0,p.nz,p.c]),[0,1,0,b.y1],[0,-1,0,-b.y0]];
 for(const [nx,ny,nz,c]of planes){const q=nx*o.x+ny*o.y+nz*o.z-c,v=nx*d.x+ny*d.y+nz*d.z;if(Math.abs(v)<1e-9){if(q>0)return Infinity;continue;}const t=-q/v;if(v>0)hi=Math.min(hi,t);else lo=Math.max(lo,t);if(lo>hi)return Infinity;}
 return lo>=0&&lo<=max?lo:Infinity;
}
