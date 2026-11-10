const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
// Near-plane probes keep the full camera clear, not just its centre ray.
export function thirdPersonPosition(eye,yaw,pitch,distanceToWorld,{shoulder=1,aim=0,sprint=0,distance=Infinity}={}){
 const orbitPitch=clamp(pitch,-.65,.25),cp=Math.cos(orbitPitch),boom=4.2-aim*1.35+sprint*.3,side=shoulder*(.72-aim*.16);
 const offset={x:Math.sin(yaw)*cp*boom+Math.cos(yaw)*side,y:-Math.sin(orbitPitch)*boom+.38-aim*.16,z:Math.cos(yaw)*cp*boom-Math.sin(yaw)*side};
 const length=Math.hypot(offset.x,offset.y,offset.z),dir={x:offset.x/length,y:offset.y/length,z:offset.z/length};
 let safe=length;
 for(const [x,y,z] of [[0,0,0],[.18,0,0],[-.18,0,0],[0,.18,0],[0,-.18,0],[0,0,.18],[0,0,-.18]]){
  const hit=distanceToWorld({x:eye.x+x,y:eye.y+y,z:eye.z+z},dir,length+.22);
  safe=Math.min(safe,Math.max(0,hit-.22));
 }
 const resolved=Math.min(safe,distance);
 return{x:eye.x+dir.x*resolved,y:eye.y+dir.y*resolved,z:eye.z+dir.z*resolved,distance:resolved};
}
export class ShoulderCamera{
 constructor(){this.reset();}
 reset(){this.distance=null;this.shoulder=null;this.aim=0;this.sprint=0;}
 update(eye,yaw,pitch,trace,{dt=1/60,shoulder=1,aim=false,sprint=false,reducedMotion=false}={}){
  const blend=1-Math.exp(-Math.max(0,dt)*12);
  this.shoulder=this.shoulder===null||reducedMotion?shoulder:this.shoulder+(shoulder-this.shoulder)*blend;
  this.aim+=(Number(aim)-this.aim)*blend;this.sprint+=(Number(sprint)-this.sprint)*blend;
  const options={shoulder:this.shoulder,aim:this.aim,sprint:reducedMotion?0:this.sprint};
  const safe=thirdPersonPosition(eye,yaw,pitch,trace,options);
  // Retract immediately at obstacles; ease outward to prevent corner pumping.
  this.distance=this.distance===null||safe.distance<this.distance?safe.distance:this.distance+(safe.distance-this.distance)*(1-Math.exp(-dt*5));
  const ratio=safe.distance>0?this.distance/safe.distance:0;
  return{x:eye.x+(safe.x-eye.x)*ratio,y:eye.y+(safe.y-eye.y)*ratio,z:eye.z+(safe.z-eye.z)*ratio,distance:this.distance};
 }
}


/**
 * A neutral TPP camera should frame the operator's upper body and the combat
 * lane, not look along a perfectly level horizon. Player yaw/pitch remains the
 * aim reference; this small composition offset keeps the character in frame.
 */
export function thirdPersonLookTarget(player,{distance=8.5,height=.95,yaw=player.yaw||0,pitch=player.pitch||0}={}){
 const cp=Math.cos(pitch);
 return{
  x:player.x-Math.sin(yaw)*cp*distance,
  y:(player.y||0)+height+Math.sin(pitch)*distance,
  z:player.z-Math.cos(yaw)*cp*distance
 };
}
// Keep the operator outside the camera near plane. When cover squeezes the
// shoulder boom, switch to first-person until there is enough room to recover.
export function thirdPersonClearanceSafe(distance, recovering=false){
 const minimum=recovering?1.35:1.05;
 return Number.isFinite(distance)&&distance>=minimum;
}
