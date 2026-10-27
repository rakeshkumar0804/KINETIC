import assert from 'node:assert/strict';
const mapId=process.argv[2];globalThis.location={search:'?map='+mapId};
const E=await import('../dist/engine.js');
const W=await import('../dist/world.js?v=20.1');
const O=await import('../dist/operations.js');
const {FRONTLINE_ZONES}=await import('../dist/frontline-zones.js');
assert.equal(W.MAP.id,mapId);assert.equal(E.MISSIONS.length,8);
const advance=(g,seconds,input={})=>{for(let t=0;t<seconds-1e-7;t+=1/120)E.step(g,input,1/120);};
function walk(g,target){const route=E.findPath(g.player,target);assert.ok(route.length||Math.hypot(target.x-g.player.x,target.z-g.player.z)<.3,`No path to ${JSON.stringify(target)}`);let i=0;for(let n=0;n<60*90&&i<route.length;n++){const point=route[i],dx=point.x-g.player.x,dz=point.z-g.player.z;if(Math.hypot(dx,dz)<.16){i++;continue;}g.player.yaw=Math.atan2(-dx,-dz);E.step(g,{forward:1},1/60);}assert.equal(i,route.length,`Stuck ${JSON.stringify({target,player:{x:g.player.x,z:g.player.z,y:g.player.y},next:route[i]})}`);}
for(const s of W.SPAWNS){assert.ok(!E.SOLIDS.some(b=>W.floorHeight(s.x,s.z)<b.y1-.03&&W.floorHeight(s.x,s.z)+1.8>b.y0&&s.x>b.x0-.4&&s.x<b.x1+.4&&s.z>b.z0-.4&&s.z<b.z1+.4),`Blocked spawn ${JSON.stringify(s)}`);assert.ok(E.findPath(W.PLAYER_SPAWN,s).length);}
for(const cache of W.SUPPLIES){const g=E.createGame({practice:true});walk(g,cache);assert.equal(E.nearbySupply(g)?.id,cache.id);g.player.medkits=0;assert.ok(E.resupply(g));assert.equal(g.player.medkits,1);assert.ok(Math.abs(g.player.y-(cache.y||0))<.1);}
for(const r of W.RAMPS){const g=E.createGame({practice:true}),axis=r.axis||'z',highMax=r.high==='max',start={x:(r.x0+r.x1)/2,z:(r.z0+r.z1)/2,y:0};start[axis]=highMax?r[axis+'0']-.5:r[axis+'1']+.5;start.yaw=axis==='x'?(highMax?-Math.PI/2:Math.PI/2):(highMax?Math.PI:0);Object.assign(g.player,start);const length=r[axis+'1']-r[axis+'0'];advance(g,(length+1.5)/E.RULES.speed,{forward:1});assert.ok(g.player.y>=r.h-.05,`Ramp up ${JSON.stringify(r)}: ${g.player.y}`);advance(g,(length+2)/E.RULES.speed,{forward:-1});assert.ok(g.player.y<.05,'Ramp down');}
for(const m of E.MISSIONS)for(const target of [...m.tasks,m.extraction]){const g=E.createGame({practice:true});walk(g,target);assert.ok(Math.abs(g.player.y-(target.y||0))<.1,`Objective height ${target.label}`);assert.ok(E.lineOfSight(E.eye(g.player),{x:target.x,y:(target.y||0)+.9,z:target.z}),`Objective is obstructed: ${target.label}`);}

for(const target of FRONTLINE_ZONES[mapId]){const g=E.createGame({practice:true});walk(g,target);assert.ok(Math.abs(g.player.y-target.y)<.1,`Frontline zone height: ${target.label}`);assert.ok(E.lineOfSight(E.eye(g.player),{x:target.x,y:target.y+.9,z:target.z}),`Frontline zone obstructed: ${target.label}`);}
for(let i=0;i<E.MISSIONS.length;i++){const g=E.createGame({missionIndex:i,seed:20});assert.equal(g.mapId,mapId);assert.equal(g.missionSpawned,E.MISSIONS[i].cap,`Mission ${i} cannot fill wave`);for(const e of g.enemies){assert.ok(E.findPath(g.player,e).length);assert.ok(Math.hypot(e.x-g.player.x,e.z-g.player.z)>18);}g.practice=true;g.phase='active';g.enemies=[];walk(g,E.MISSIONS[i].focus);}
if(mapId==='citadel'){const g=E.createGame({practice:true});for(const start of [{x:15.32,z:-13,y:0},{x:-27.81,z:-17.02,y:0}]){Object.assign(g.player,start);walk(g,{x:10,z:-29,y:3});assert.equal(g.player.y,3);}}
if(mapId==='harbor'){const g=E.createGame({practice:true});Object.assign(g.player,{x:31.8875,z:-5.5047,y:0});walk(g,{x:20,z:-24,y:3.2});assert.equal(g.player.y,3.2);}
const frontline=E.createGame({runMode:'frontline',seed:44});advance(frontline,4.1);assert.equal(frontline.frontline.state,'fighting');assert.equal(frontline.enemies.length,5);assert.ok(frontline.enemies.every(e=>E.findPath(frontline.player,e).length));
if(process.argv.includes('--layout-only')){console.log(mapId+': all spawns, supplies, objectives and ramps traversed');process.exit(0);}
// Clear the real campaign with aiming, navigation and medkits, without teleporting or damage cheats.
const g=E.createGame({seed:10,difficulty:'standard',extendedMags:true});let path=[],pathTimer=0;
// Aim the effective sight line, including recoverable recoil, like moving the mouse.
function aim(e,firing=false){const p=g.player,dx=e.x-p.x,dz=e.z-p.z;p.yaw=Math.atan2(-dx,-dz)-(firing?p.recoilYaw:0);p.pitch=Math.atan2((e.y||0)+1.62-p.y-p.eye,Math.hypot(dx,dz))-(firing?p.recoilPitch:0);}
for(let t=0;t<60*2400&&!['won','lost'].includes(g.phase);t++){
 if(g.phase==='missionComplete'){assert.ok(E.advanceMission(g));path=[];pathTimer=0;}
 let input=g.phase==='ready'?{forward:1}:{};
 if(g.phase==='active'){
  const visible=g.enemies.filter(e=>e.hp>0&&E.combatSight(g,E.eye(g.player),{x:e.x,y:e.y+1.62,z:e.z})).sort((a,b)=>Math.hypot(a.x-g.player.x,a.z-g.player.z)-Math.hypot(b.x-g.player.x,b.z-g.player.z));
  if(visible.length){aim(visible[0],true);input={shoot:true,ads:true};}
  else{const goal=E.objectiveGoal(g),enemy=g.enemies.filter(e=>e.hp>0).sort((a,b)=>Math.hypot(a.x-g.player.x,a.z-g.player.z)-Math.hypot(b.x-g.player.x,b.z-g.player.z))[0],destination=g.objectives.contested?enemy:goal||enemy;
   if(goal&&E.objectiveInRange(g,goal)&&E.lineOfSight(E.eye(g.player),{x:goal.x,y:(goal.y||0)+.9,z:goal.z})&&!g.objectives.contested){input={interact:true};path=[];pathTimer=0;}
   else if(destination){if(pathTimer--<=0||!path.length){path=E.findPath(g.player,destination);pathTimer=30;}while(path.length&&Math.hypot(path[0].x-g.player.x,path[0].z-g.player.z)<.25)path.shift();if(path.length){aim(path[0]);g.player.pitch=0;input={forward:1};}}
  }
  if(g.player.hp<65&&g.player.medkits&&!g.player.healing){if(visible.length&&g.player.smokes){aim(visible[0]);E.throwSmoke(g);E.heal(g);}else if(!visible.length)E.heal(g);}
  if(g.player.healing)input={};if(g.player.ammo===0&&!g.player.healing)E.reload(g);
 }
 E.step(g,input,1/60);g.events=[];
}
assert.equal(g.phase,'won',JSON.stringify({mapId,phase:g.phase,mission:g.round,kills:g.stats.kills,time:g.time,hp:g.player.hp,ammo:g.player.ammo,reserve:g.player.reserve,position:[g.player.x,g.player.z],objectives:g.objectives,goal:E.objectiveGoal(g)}));assert.equal(g.stats.kills,E.MISSIONS.reduce((n,m)=>n+m.target,0));assert.ok(g.results.every((r,i)=>r.extracted&&r.objectives===E.MISSIONS[i].tasks.length));
let progress=O.cleanProgress(null);for(const result of g.results)progress=O.recordMission(progress,'standard',result.index,result.score,result.seconds);assert.equal(Object.keys(O.cleanProgress(JSON.parse(JSON.stringify(progress))).completed.standard).length,E.MISSIONS.length);assert.equal(O.unlockedMission(progress,'recruit'),0);
console.log(JSON.stringify({mapId,caches:W.SUPPLIES.length,spawns:W.SPAWNS.length,ramps:W.RAMPS.length,kills:g.stats.kills,missionResults:g.results.length,objectives:g.results.reduce((n,r)=>n+r.objectives,0),extractions:g.results.length}));
