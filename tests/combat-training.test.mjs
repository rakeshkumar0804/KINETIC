import {test} from 'node:test';
import assert from 'node:assert/strict';
globalThis.location={search:'?map=combat'};
const E=await import('../dist/engine.js');
const C=await import('../dist/combat-training.js');
const W=await import('../dist/world-combat.js');
const maps=await import('../dist/map-catalog.js');
const advance=(g,seconds,input={})=>{for(let t=0;t<seconds-1e-7;t+=1/60)E.step(g,input,1/60);};
function aim(g,e){const o=E.eye(g.player),p=E.eye(e);g.player.yaw=Math.atan2(-(p.x-o.x),-(p.z-o.z));g.player.pitch=Math.atan2(p.y-o.y,Math.hypot(p.x-o.x,p.z-o.z));}
function walk(g,to){const path=E.findPath(g.player,to);assert.ok(path.length,JSON.stringify(to));let i=0;for(let n=0;n<60*100&&i<path.length;n++){const p=path[i],dx=p.x-g.player.x,dz=p.z-g.player.z;if(Math.hypot(dx,dz)<.16){i++;continue;}g.player.yaw=Math.atan2(-dx,-dz);E.step(g,{forward:1},1/60);}assert.equal(i,path.length,JSON.stringify({to,next:path[i],position:g.player}));}

test('Combat Academy is distinct from the safe range and the four campaigns',async()=>{
 const range=await import('../dist/world-training.js'),g=E.createGame({seed:3});assert.equal(g.mapId,'combat');assert.equal(g.practice,true);assert.equal(g.training,undefined);assert.equal(maps.MAPS.length,5);assert.equal(maps.resolveMapId('?map=combat'),'combat');
 assert.notDeepEqual(W.COMBAT_WORLD.COVER,range.TRAINING_WORLD.COVER);assert.ok(E.RAMPS.length);assert.equal(E.zoneAt(g.player),'STAGING AREA');assert.notEqual(maps.progressStorageKey('combat'),maps.progressStorageKey('training'));assert.notEqual(maps.progressStorageKey('combat'),maps.progressStorageKey('district'));
 assert.equal(g.combat.state,'countdown');assert.equal(g.combat.timer,4);assert.equal(g.enemies.length,0);assert.equal(E.shoot(g),null);assert.equal(E.throwFrag(g),false);E.damagePlayer(g,100,g.player);assert.equal(g.player.hp,100);
});
test('First contact has a countdown, distant spawns and campaign agents that move, shoot and damage the player',()=>{
 const g=E.createGame({seed:821,difficulty:'recruit'});advance(g,3.8);assert.equal(g.enemies.length,0);advance(g,.25);assert.equal(g.combat.state,'fighting');assert.equal(g.enemies.length,6);
 for(const e of g.enemies){assert.ok(Math.hypot(e.x-g.player.x,e.z-g.player.z)>18);assert.ok(e.deploy>0);assert.ok(e.maxHp>=90);assert.equal(e.trainingTarget,undefined);}
 const positions=new Map(g.enemies.map(e=>[e.id,{x:e.x,z:e.z}]));let moved=0;for(let t=0;t<55;t+=1){advance(g,1);for(const e of g.enemies){const o=positions.get(e.id);if(o)moved=Math.max(moved,Math.hypot(e.x-o.x,e.z-o.z));}}assert.ok(moved>3);assert.ok(g.events.some(e=>e.type==='enemyShot'));assert.ok(g.events.some(e=>e.type==='damage'));assert.ok(g.stats.damage>0);assert.ok(g.stats.damage>0);assert.equal(g.events.some(e=>e.type==='missionComplete'),false);
});
test('Real hit, healing, finite ammunition, smoke and grenade mechanics work during endless combat',()=>{
 const g=E.createGame({seed:5,weapon:'rifle'});advance(g,4.1);const enemy=g.enemies[0];Object.assign(enemy,{x:4,z:25,y:0,deploy:0});const before=g.player.ammo;aim(g,enemy);assert.equal(E.shoot(g,{perfect:true}).enemy,enemy);assert.equal(enemy.hp,0);assert.equal(g.stats.kills,1);assert.equal(g.player.ammo,before-1);assert.equal(g.missionKills,0);
 E.damagePlayer(g,40,enemy);assert.equal(g.player.hp,60);assert.ok(E.heal(g));g.enemies=[];advance(g,2.7);assert.equal(g.player.hp,100);assert.equal(g.player.medkits,2);assert.ok(E.switchWeapon(g,'shotgun'));advance(g,.3);assert.ok(E.throwFrag(g));assert.ok(E.throwSmoke(g));assert.equal(g.player.frags,1);assert.equal(g.player.smokes,1);
});
test('Endless combat continues past the old kill target, with real hits and bounded reinforcements',()=>{
 const g=E.createGame({seed:204,difficulty:'standard',weapon:'rifle',extendedMags:true}),roles=new Set();let peak=0;
 for(let i=0;i<60*300;i++){
  const c=g.combat,alive=g.enemies.filter(e=>e.hp>0).length;peak=Math.max(peak,alive);assert.ok(alive<=c.plan.cap);assert.ok(g.enemies.length<=c.plan.cap+4);assert.ok(g.pickups.length<=C.COMBAT_LIMITS.pickups);
  if(c.state==='fighting'){
   if(g.player.reserve<60&&c.refillCooldown===0)C.refillCombatTraining(g);
   if(g.player.ammo===0)E.reload(g);
   if(g.player.hp<50&&g.player.medkits>0&&!g.player.healing)E.heal(g);
   if(g.player.fire===0&&!g.player.reload&&!g.player.healing)for(const e of g.enemies){if(e.hp<=0)continue;roles.add(e.role);if(!E.lineOfSight(E.eye(g.player),E.eye(e)))continue;aim(g,e);E.shoot(g,{perfect:true});break;}
  }
  E.step(g,{},1/60);g.events.length=0;
 }
 assert.ok(g.stats.kills>40,'Kills: '+g.stats.kills);assert.equal(peak,8);assert.equal(roles.size,4);assert.equal(g.phase,'active');assert.equal(g.combat.result,null);assert.ok(Math.abs(g.combat.elapsed-300)<.01);assert.ok(g.missionSpawned>40);assert.equal(g.missionKills,0);assert.deepEqual(g.results,[]);assert.ok(g.combat.bestStreak>0);
});
test('Knockouts respawn without losing session stats, give temporary protection and clear old ordnance',()=>{
 const g=E.createGame({difficulty:'veteran',seed:99});advance(g,4.2);g.stats.kills=7;g.combat.streak=7;g.combat.bestStreak=7;E.throwSmoke(g);E.throwFrag(g);E.damagePlayer(g,1000,g.enemies[0]);
 assert.equal(g.phase,'active');assert.equal(g.combat.state,'respawning');assert.equal(g.combat.result,null);assert.equal(g.combat.deaths,1);assert.equal(g.combat.streak,0);assert.equal(g.combat.bestStreak,7);assert.equal(g.events.some(e=>['combatComplete','lost'].includes(e.type)),false);
 const position={x:g.player.x,z:g.player.z};advance(g,2.9,{forward:1,shoot:true});assert.deepEqual({x:g.player.x,z:g.player.z},position);assert.equal(g.player.hp,0);assert.equal(g.grenades.length,0);assert.equal(g.smokes.length,0);assert.equal(E.heal(g),false);
 advance(g,.2);assert.equal(g.combat.state,'fighting');assert.equal(g.player.hp,100);assert.equal(g.stats.kills,7);assert.equal(g.player.frags,2);assert.equal(g.player.medkits,3);assert.ok(g.combat.elapsed>7);assert.ok(g.combat.protection>0);assert.ok(g.enemies.every(e=>e.cooldown<5));E.damagePlayer(g,999,g.player);assert.equal(g.player.hp,100);
 advance(g,3.1);assert.equal(g.combat.protection,0);const before=g.player.hp;E.damagePlayer(g,5,g.player);assert.equal(g.player.hp,before-5);assert.equal(g.combat.deaths,1);
});
test('Only explicit leaving ends training, freezes results and allows a clean restart',()=>{
 const g=E.createGame({difficulty:'standard'});advance(g,4.2);assert.equal(C.nearCombatExit(g),false);Object.assign(g.player,W.COMBAT_WORLD.EXIT);assert.equal(C.nearCombatExit(g),true);
 assert.ok(C.finishCombatTraining(g));assert.equal(g.phase,'trainingComplete');assert.equal(g.combat.state,'complete');const result={...g.combat.result},time=g.time,position={x:g.player.x,z:g.player.z};advance(g,10,{shoot:true,forward:1});assert.deepEqual(g.combat.result,result);assert.equal(g.time,time);assert.deepEqual({x:g.player.x,z:g.player.z},position);assert.equal(C.finishCombatTraining(g),false);assert.equal(g.events.filter(e=>e.type==='combatComplete').length,1);assert.equal(g.events.some(e=>['missionComplete','lost'].includes(e.type)),false);
 assert.ok(C.startCombatTraining(g));assert.equal(g.combat.result,null);assert.equal(g.combat.elapsed,0);assert.equal(g.combat.deaths,0);assert.equal(g.combat.state,'countdown');assert.equal(g.player.hp,100);assert.equal(g.stats.kills,0);assert.equal(g.enemies.length,0);assert.equal(g.grenades.length,0);assert.equal(g.smokes.length,0);assert.equal(g.difficulty,'standard');
});
test('Field refills preserve health and magazine reloads; supplies regenerate and drops expire',()=>{
 const g=E.createGame({seed:82});advance(g,4.1);g.enemies=[];g.combat.reinforce=100;g.player.hp=45;g.player.ammo=2;g.player.reserve=0;g.player.medkits=0;g.player.frags=0;g.player.smokes=0;
 assert.ok(C.refillCombatTraining(g));assert.equal(g.player.hp,45);assert.equal(g.player.ammo,2);assert.equal(g.player.reserve,E.currentWeapon(g).maxReserve);assert.equal(g.player.medkits,3);assert.equal(g.player.frags,2);assert.equal(g.combat.refillCooldown,30);g.player.reserve=0;assert.equal(C.refillCombatTraining(g),false);advance(g,30.1);assert.ok(C.refillCombatTraining(g));
 Object.assign(g.player,{x:-23,z:25,medkits:1});assert.ok(E.resupply(g));const cache=g.supplies.find(s=>s.id==='academy-stage');assert.ok(cache.used);assert.equal(E.resupply(g),false);advance(g,20.1);assert.equal(cache.used,false);assert.ok(E.resupply(g));
 g.pickups.push({id:'stale',active:true,x:20,z:20,y:0,createdAt:g.time-46},{id:'fresh',active:true,x:21,z:20,y:0,createdAt:g.time});advance(g,.02);assert.deepEqual(g.pickups.map(p=>p.id),['fresh']);
});
test('Elapsed time counts upwards across hours and has no automatic deadline',()=>{
 assert.equal(C.formatCombatTime(0),'00:00');assert.equal(C.formatCombatTime(3599.9),'59:59');assert.equal(C.formatCombatTime(3600),'01:00:00');assert.equal(C.formatCombatTime(86401),'24:00:01');
 const g=E.createGame();g.combat.elapsed=3599;advance(g,2);assert.ok(g.combat.elapsed>3600.99);assert.equal(g.combat.result,null);assert.equal(g.phase,'active');
});
test('Every spawn, supply cache and elevated route can be reached with normal player collision',()=>{
 for(const point of [...W.COMBAT_WORLD.SPAWNS,...W.COMBAT_WORLD.SUPPLIES,W.COMBAT_WORLD.EXIT,{x:-17,z:-10},{x:0,z:0}]){const g=E.createGame();g.combat.timer=10000;walk(g,point);assert.ok(Math.hypot(g.player.x-point.x,g.player.z-point.z)<.35,JSON.stringify({point,actual:{x:g.player.x,z:g.player.z}}));assert.ok(Math.abs(g.player.y-E.floorHeight(point.x,point.z))<.15);}
 const g=E.createGame();g.combat.timer=10000;walk(g,{x:16,z:-25});assert.equal(g.player.y,2);walk(g,{x:0,z:29});assert.equal(g.player.y,0);
});
test('Cover blocks incoming fire and difficulty still uses the campaign damage profiles',()=>{
 assert.equal(E.lineOfSight({x:-23,y:1.6,z:14},{x:-23,y:1.6,z:8}),false);assert.equal(E.lineOfSight({x:-17,y:1.6,z:14},{x:-17,y:1.6,z:8}),true);
 for(const difficulty of ['recruit','standard','veteran']){const g=E.createGame({difficulty,seed:17});advance(g,4.1);assert.equal(g.difficulty,difficulty);assert.equal(g.enemies.length,C.COMBAT_PRESSURE[difficulty]);assert.equal(g.combat.plan.cap,C.COMBAT_PRESSURE[difficulty]);assert.equal(E.DIFFICULTIES[difficulty].attackers,{recruit:2,standard:3,veteran:4}[difficulty]);}
});
test('The new arena builds with matching collision and a bounded number of static render batches',async()=>{
 const THREE=await import('../dist/vendor/three.module.js'),{buildLevel}=await import('../dist/level.js');const context=new Proxy({},{get:()=>()=>{}});globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>context})};
 const scene=new THREE.Scene(),materials={},geo=new THREE.BoxGeometry(1,1,1),mat=(name,color,metalness=.1,roughness=.7,emissive=null,intensity=1)=>materials[name]=new THREE.MeshStandardMaterial({color,metalness,roughness,...(emissive?{emissive,emissiveIntensity:intensity}:{})});
 const box=(x,y,z,w,h,d,m,parent=scene)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=o.receiveShadow=true;parent.add(o);return o;};
 const label=(text,x,y,z,w,h)=>{const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({transparent:true}));o.position.set(x,y,z);scene.add(o);return o;};
 const level=buildLevel({THREE,scene,box,label,mat,materials});assert.ok(level.sun);assert.ok(level.dust);const root=scene.getObjectByName('combat-academy');assert.ok(root);let draws=0;root.traverse(o=>{if(o.isMesh){draws++;assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));}});assert.ok(draws<40,'Static batches: '+draws);
});
