import {test} from 'node:test';
import assert from 'node:assert/strict';
globalThis.location={search:'?map=training'};
const E=await import('../dist/engine.js');
const T=await import('../dist/training.js');
const W=await import('../dist/world-training.js');
const world=await import('../dist/world.js');
const C=await import('../dist/map-catalog.js');
const advance=(g,seconds,input={})=>{for(let t=0;t<seconds-1e-7;t+=1/120)E.step(g,input,1/120);};
function aim(g,e,head=false){const o=E.eye(g.player),dx=e.x-o.x,dz=e.z-o.z;g.player.yaw=Math.atan2(-dx,-dz);g.player.pitch=Math.atan2(e.y+(head?1.62:1)-o.y,Math.hypot(dx,dz));}
function walk(g,to){const path=E.findPath(g.player,to);assert.ok(path.length);let i=0;for(let frame=0;frame<60*100&&i<path.length;frame++){const n=path[i],dx=n.x-g.player.x,dz=n.z-g.player.z;if(Math.hypot(dx,dz)<.16){i++;continue;}g.player.yaw=Math.atan2(-dx,-dz);E.step(g,{forward:1},1/60);}assert.equal(i,path.length,JSON.stringify({to,x:g.player.x,z:g.player.z,next:path[i]}));}

test('Training is its own world and safe practice never creates campaign progress or hostile attacks',()=>{
 const g=E.createGame();assert.equal(g.mapId,'training');assert.equal(g.practice,true);assert.equal(g.phase,'active');assert.equal(E.MISSIONS.length,1);assert.ok(g.enemies.every(e=>e.trainingTarget));
 assert.equal(C.resolveMapId('?map=training'),'training');assert.equal(C.MAPS.length,5);assert.notEqual(C.progressStorageKey('training'),C.progressStorageKey('district'));
 assert.equal(world.zoneAt(g.player),'PRECISION LANES');assert.equal(world.zoneAt({x:20,z:-7}),'GRENADE YARD');assert.equal(world.zoneAt({x:19,z:18}),'TRACKING / REFLEX');assert.equal(world.zoneAt({x:-32,z:27}),'ARMORY');
 E.damagePlayer(g,999,g.player);advance(g,12);assert.equal(g.player.hp,100);assert.equal(g.missionKills,0);assert.deepEqual(g.results,[]);assert.equal(g.events.some(e=>['enemyShot','missionComplete','lost'].includes(e.type)),false);
});
test('All distance lanes have clear body/head hits with the real rifle damage, reset targets and no loot',()=>{
 for(const lane of W.RANGE_LANES){const g=E.createGame({weapon:'rifle'});T.startTraining(g,'precision',{distance:lane.distance});const e=g.enemies.find(e=>e.x===lane.x);assert.equal(g.player.z-e.z,lane.distance);
  aim(g,e);assert.equal(E.shoot(g,{perfect:true}).enemy,e);assert.equal(e.hp,64);assert.equal(g.training.stats.hits,1);assert.equal(g.training.lastHit.damage,36);advance(g,.12);
  aim(g,e,true);assert.ok(E.shoot(g,{perfect:true}).head);assert.equal(e.hp,0);assert.equal(g.training.stats.targets,1);assert.equal(g.training.stats.headshots,1);assert.equal(g.pickups.length,0);assert.equal(g.missionKills,0);
  const backstop=E.traceShot(g,E.eye(g.player),E.direction(g.player.yaw,g.player.pitch));assert.equal(backstop.enemy,null);assert.ok(backstop.surface);assert.ok(Math.abs(backstop.point.z-(lane.z-2.88))<.001);
  advance(g,1.3);assert.equal(e.hp,100);assert.equal(e.state,'range');assert.equal(g.enemies.length,3);
 }
});
test('Unlimited ammo preserves magazines; realistic reload mode and instant refill conserve capacities',()=>{
 const g=E.createGame({weapon:'smg',extendedMags:true});const ammo=g.player.ammo;g.player.yaw=Math.PI;advance(g,4,{shoot:true});assert.ok(g.training.stats.shots>40);assert.equal(g.player.ammo,ammo);
 T.startTraining(g,'precision',{infiniteAmmo:false});g.player.yaw=Math.PI;E.shoot(g);assert.equal(g.player.ammo,49);assert.ok(E.reload(g));advance(g,1.8);assert.equal(g.player.ammo,50);assert.equal(g.player.reserve,E.currentWeapon(g).maxReserve-1);
 g.player.frags=g.player.smokes=0;g.player.hp=33;assert.ok(T.refillTraining(g));assert.equal(g.player.hp,100);assert.equal(g.player.frags,2);assert.equal(g.player.smokes,2);
 for(const w of E.WEAPONS){assert.ok(g.player.inventory[w.id].ammo>=w.magazine);assert.equal(g.player.inventory[w.id].reserve,w.maxReserve);}assert.equal(g.training.stats.shots,1);
});
test('Moving targets stay in their bay, move at different paces and remain hittable without firing back',()=>{
 for(const speed of ['steady','regular','quick']){const g=E.createGame();T.startTraining(g,'tracking',{speed});const initial=g.enemies.map(e=>e.x);advance(g,1);assert.ok(g.enemies.some((e,i)=>Math.abs(e.x-initial[i])>.1));
  for(let i=0;i<360;i++){E.step(g,{},1/60);for(const e of g.enemies)assert.ok(Math.abs(e.x-e.homeX)<=3.101);}
  const e=g.enemies[1];aim(g,e,true);assert.equal(E.shoot(g,{perfect:true}).enemy,e);assert.equal(g.training.stats.headshots,1);assert.equal(g.events.some(e=>e.type==='enemyShot'),false);
 }
});
test('Reflex countdown, target expiry, scoring and a single 30-second completion are enforced by simulation',()=>{
 const g=E.createGame({weapon:'rifle',seed:214});T.startTraining(g,'reflex',{speed:'quick'});assert.equal(E.shoot(g),null);assert.ok(g.enemies.every(e=>e.hp===0));assert.equal(E.switchWeapon(g,'smg'),false);assert.equal(E.throwFrag(g),false);assert.equal(E.throwSmoke(g),false);
 advance(g,3.05);let e=g.enemies.find(e=>e.hp>0);assert.ok(e);assert.equal(g.enemies.filter(e=>e.hp>0).length,1);aim(g,e,true);E.shoot(g,{perfect:true});assert.equal(g.training.stats.headshots,1);advance(g,.3);e=g.enemies.find(e=>e.hp>0);assert.ok(e);advance(g,1.6);assert.ok(g.training.stats.missed>=1);
 for(let i=0;i<120*31;i++){const target=g.enemies.find(e=>e.hp>0);if(target&&g.player.fire===0){aim(g,target,true);E.shoot(g,{perfect:true});}E.step(g,{},1/120);}
 const t=g.training;assert.equal(t.complete,true);assert.equal(t.remaining,0);assert.equal(t.active,false);assert.ok(t.stats.targets>10);assert.equal(t.result.score,t.stats.targets*150);assert.equal(t.result.accuracy,100);assert.equal(t.result.weapon,'rifle');assert.equal(t.result.speed,'quick');assert.equal(g.events.filter(e=>e.type==='trainingComplete').length,1);assert.equal(E.shoot(g),null);assert.equal(g.missionKills,0);assert.deepEqual(g.results,[]);
 const score=t.result.score;advance(g,5);assert.equal(t.result.score,score);assert.equal(g.events.filter(e=>e.type==='trainingComplete').length,1);
});
test('Aborting a drill or restarting clears targets and ordnance without inventing completed results',()=>{
 const g=E.createGame();T.startTraining(g,'reflex');advance(g,4);T.startTraining(g,'grenade');assert.equal(g.training.result,null);assert.equal(g.enemies.length,0);assert.equal(g.events.some(e=>e.type==='trainingComplete'),false);
 E.throwFrag(g);E.throwSmoke(g);assert.equal(g.grenades.length,1);assert.equal(g.smokes.length,1);T.startTraining(g,'precision',{distance:50});assert.equal(g.grenades.length,0);assert.equal(g.smokes.length,0);assert.equal(g.enemies.length,3);assert.equal(g.training.stats.shots,0);assert.equal(g.player.x,-8);
});
test('Grenade rings are measured from the throw line and live explosions give accurate feedback without self-damage',()=>{
 const g=E.createGame();T.startTraining(g,'grenade');for(const ring of W.GRENADE_RINGS)assert.ok(Math.abs(Math.hypot(ring.x-g.player.x,ring.z-g.player.z)-parseInt(ring.label))<.001);
 const ring=W.GRENADE_RINGS[1];E.explodeFrag(g,{x:ring.x,y:0,z:ring.z});assert.equal(g.training.lastBlast.score,100);assert.equal(g.training.lastBlast.distance,0);E.explodeFrag(g,{x:ring.x+2,y:0,z:ring.z});assert.equal(g.training.lastBlast.score,60);
 E.explodeFrag(g,{...g.player});assert.equal(g.player.hp,100);assert.equal(g.training.lastBlast.score,0);assert.ok(E.throwFrag(g));advance(g,2.5);assert.equal(g.grenades.length,0);assert.ok(g.training.lastBlast);assert.equal(g.player.frags,1);
 for(let i=0;i<10;i++){T.refillTraining(g);E.throwSmoke(g);}assert.equal(g.smokes.length,3);
});
test('All station terminals and firing lines are physically reachable from the range entrance',()=>{
 for(const s of W.TRAINING_STATIONS){const g=E.createGame();walk(g,{x:s.x,z:s.z+1.5});assert.equal(T.nearbyTrainingStation(g)?.id,s.id);}
 for(const to of [{x:-16,z:18},{x:-8,z:18},{x:19,z:18},{x:20,z:-7},{x:-32,z:16}]){const g=E.createGame();walk(g,to);assert.ok(Math.hypot(g.player.x-to.x,g.player.z-to.z)<.3);}
});
test('Personal records reject bad data, retain better results and stay separate by weapon and pace',()=>{
 assert.deepEqual(T.cleanRangeRecords({garbage:{score:999}}),{});assert.deepEqual(T.cleanRangeRecords({'rifle:regular':{score:-1,targets:1,accuracy:50}}),{});
 const a={complete:true,weapon:'rifle',speed:'regular',score:450,targets:3,accuracy:75};let records=T.saveRangeRecord({},a);records=T.saveRangeRecord(records,{...a,score:200});assert.equal(records['rifle:regular'].score,450);
 records=T.saveRangeRecord(records,{...a,weapon:'smg',score:300});records=T.saveRangeRecord(records,{...a,speed:'quick',score:150});assert.equal(Object.keys(records).length,3);assert.deepEqual(T.cleanRangeRecords(JSON.parse(JSON.stringify(records))),records);assert.deepEqual(T.saveRangeRecord(records,{...a,score:999,complete:false}),records);
});
test('Target rendering uses five fixed mannequins across repeated sessions and hides downed targets',async()=>{
 const THREE=await import('../dist/vendor/three.module.js'),{buildTrainingTargets}=await import('../dist/training-view.js'),scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),view=buildTrainingTargets({THREE,scene}),g=E.createGame();
 const resources=()=>{const ids=[];scene.traverse(o=>{if(o.isMesh)ids.push([o.uuid,o.geometry.uuid,o.material.uuid]);});return ids;},before=resources();assert.equal(before.length,30);
 for(let i=0;i<60;i++){T.startTraining(g,i%2?'tracking':'precision');advance(g,.1);view.update(g,true,camera);}assert.deepEqual(resources(),before);g.enemies[0].hp=0;view.update(g,true,camera);assert.equal(scene.getObjectByName('range-targets').children[0].visible,false);view.update(g,false,camera);assert.equal(scene.getObjectByName('range-targets').visible,false);
});
test('The complete range builds from its collision layout with bounded static rendering work',async()=>{
 const THREE=await import('../dist/vendor/three.module.js'),{buildLevel}=await import('../dist/level.js');
 const context=new Proxy({},{get:()=>()=>{}});globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>context})};
 const scene=new THREE.Scene(),materials={},geometry=new THREE.BoxGeometry(1,1,1),mat=(name,color,metalness=.1,roughness=.7,emissive=null,intensity=1)=>materials[name]=new THREE.MeshStandardMaterial({color,metalness,roughness,...(emissive?{emissive,emissiveIntensity:intensity}:{})});
 const box=(x,y,z,w,h,d,m,parent=scene)=>{const o=new THREE.Mesh(geometry,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=o.receiveShadow=true;parent.add(o);return o;};
 const ring=(x,y,z,r,t,m,parent=scene)=>{const o=new THREE.Mesh(new THREE.TorusGeometry(r,t,8,40),m);o.position.set(x,y,z);parent.add(o);return o;};
 const label=(text,x,y,z,w,h)=>{const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({transparent:true}));o.position.set(x,y,z);scene.add(o);return o;};
 const level=buildLevel({THREE,scene,box,ring,label,mat,materials,cylinder(){}});assert.ok(level.sun.isDirectionalLight);assert.ok(level.dust);assert.doesNotThrow(()=>level.environment.update(0,new THREE.PerspectiveCamera()));
 const root=scene.getObjectByName('training-ground');assert.ok(root);let draws=0;root.traverse(o=>{if(o.isMesh){draws++;assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));}});assert.ok(draws<30,'Static batches: '+draws);
});
