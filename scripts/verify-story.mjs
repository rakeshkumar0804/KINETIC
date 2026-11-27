import assert from 'node:assert/strict';
const mapId=process.argv[3]||'district';
globalThis.location={search:`?map=${mapId}`};
const E=await import('../dist/engine.js');
const {storyChapter,storyCheckpoint,cleanCheckpoint}=await import('../dist/story.js');
const chapter=storyChapter(mapId);
const difficulty=process.argv[2]||'standard';
const g=E.createGame({runMode:'story',difficulty,seed:27,extendedMags:true});
let path=[],pathTimer=0,previous=-1,visited=[],checkpoints=[],peak=0;
function aim(e,firing=false){const p=g.player,dx=e.x-p.x,dz=e.z-p.z;p.yaw=Math.atan2(-dx,-dz)-(firing?p.recoilYaw:0);p.pitch=Math.atan2((e.y||0)+1.62-p.y-p.eye,Math.hypot(dx,dz))-(firing?p.recoilPitch:0);}
for(let t=0;t<60*900&&!g.story.result;t++){
 if(g.story.stage!==previous){previous=g.story.stage;visited.push(previous);checkpoints.push(cleanCheckpoint(JSON.parse(JSON.stringify(storyCheckpoint(g))),chapter.id));path=[];pathTimer=0;}
 let input={};
 if(g.story.state==='fighting'){
  const visible=g.enemies.filter(e=>e.hp>0&&E.combatSight(g,E.eye(g.player),{x:e.x,y:e.y+1.62,z:e.z})).sort((a,b)=>Math.hypot(a.x-g.player.x,a.z-g.player.z)-Math.hypot(b.x-g.player.x,b.z-g.player.z));
  if(visible.length){aim(visible[0],true);input={shoot:true,ads:true};}
  else{
   const goal=E.objectiveGoal(g),enemy=g.enemies.filter(e=>e.hp>0).sort((a,b)=>Math.hypot(a.x-g.player.x,a.z-g.player.z)-Math.hypot(b.x-g.player.x,b.z-g.player.z))[0];
   const clear=goal.kind==='hold'&&(g.objectives.contested||g.objectives.progress>=goal.seconds)&&enemy;
   const destination=clear||goal;
   if(!clear&&E.objectiveInRange(g,goal)&&E.lineOfSight(E.eye(g.player),{x:goal.x,y:goal.y+.9,z:goal.z})){input={interact:true};path=[];pathTimer=0;}
   else if(destination){if(pathTimer--<=0||!path.length){path=E.findPath(g.player,destination);pathTimer=30;}while(path.length&&Math.hypot(path[0].x-g.player.x,path[0].z-g.player.z)<.25)path.shift();if(path.length){aim(path[0]);g.player.pitch=0;input={forward:1};}}
  }
  if(g.player.hp<65&&g.player.medkits&&!g.player.healing){if(visible.length&&g.player.smokes){aim(visible[0]);E.throwSmoke(g);E.heal(g);}else if(!visible.length)E.heal(g);}
  if(g.player.healing)input={};if(g.player.ammo===0&&!g.player.healing)E.reload(g);
 }
 E.step(g,input,1/60);peak=Math.max(peak,g.enemies.length);g.events=[];
}
assert.equal(g.story.result?.reason,'extracted',JSON.stringify({difficulty,stage:g.story.stage,result:g.story.result,position:[g.player.x,g.player.y,g.player.z],health:g.player.hp,time:g.time,spawned:g.missionSpawned,alive:g.enemies.filter(e=>e.hp>0).map(e=>({x:e.x,z:e.z,state:e.state})),objective:g.objectives}));
assert.deepEqual(visited,[0,1,2,3]);assert.equal(g.phase,'storyComplete');assert.equal(g.results.length,0);assert.equal(g.missionKills,0);assert.ok(peak<12);assert.equal(g.objectives.extracted,true);
for(const cp of checkpoints){const restored=E.createGame({runMode:'story',difficulty,storyCheckpoint:cp});assert.equal(restored.story.stage,cp.stage);assert.equal(restored.player.hp,100);assert.equal(restored.player.frags,2);assert.equal(restored.player.inventory.rifle.ammo,30);assert.ok(E.findPath(restored.player,chapter.stages[cp.stage]).length||E.objectiveInRange(restored));}
console.log(JSON.stringify({map:mapId,difficulty,checkpoints:visited.length,seconds:Math.round(g.story.elapsed),kills:g.stats.kills,health:Math.round(g.player.hp),peakAgents:peak,result:g.story.result.reason}));
