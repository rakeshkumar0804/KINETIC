import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step,shoot,reload,switchWeapon,advanceMission,currentMission,currentWeapon,WEAPONS,MISSIONS,eye,lineOfSight,findPath,floorHeight,resupply} from '../dist/engine.js';
import {cleanProgress,recordMission,unlockedMission} from '../dist/operations.js';
import {keyCode} from '../dist/input.js';
const advance=(g,seconds,input={})=>{for(let t=0;t<seconds-1e-7;t+=1/120)step(g,input,1/120);};
function target(g,{distance=6,hp=1000,y=1}={}){Object.assign(g.player,{x:40,z:44,y:0,yaw:0,pitch:Math.atan2(y-1.64,distance)});const e={id:900,x:40,z:44-distance,y:0,hp,eye:1.62,yaw:0,state:'patrol',cooldown:999,hit:0,alert:0,aim:0,burst:0,path:[],pathTimer:999,decision:999,flank:1,strife:1,role:'rifleman',deploy:999};g.enemies=[e];return e;}
test('Weapon slots keep separate magazines, switching cancels reload without creating ammunition',()=>{
 const g=createGame({practice:true});shoot(g,{perfect:true});assert.equal(g.player.ammo,29);advance(g,.2);reload(g);advance(g,.5);assert.ok(switchWeapon(g,'smg'));assert.equal(g.player.reload,0);assert.equal(g.player.ammo,40);assert.equal(shoot(g),null);advance(g,.3);shoot(g);assert.equal(g.player.ammo,39);assert.ok(switchWeapon(g,'rifle'));assert.equal(g.player.ammo,29);assert.equal(g.player.reserve,150);advance(g,.3);reload(g);advance(g,1.9);assert.equal(g.player.ammo,30);assert.equal(g.player.reserve,149);assert.equal(g.player.inventory.smg.ammo,39);assert.equal(switchWeapon(g,'invalid'),false);
 for(const w of WEAPONS)assert.equal(keyCode({key:w.key}),`Digit${w.key}`);
});
test('All four weapons enforce their own magazine, cadence and reload duration',()=>{
 for(const w of WEAPONS){const g=createGame({practice:true,weapon:w.id});g.player.yaw=Math.PI;g.player.ammo=1;shoot(g);assert.equal(g.player.ammo,0,w.id);assert.equal(shoot(g),null);advance(g,w.interval+.01);assert.ok(reload(g));advance(g,w.shellTime?.2:w.reload-.1);assert.equal(g.player.ammo,0);assert.equal(shoot(g),null);advance(g,w.shellTime?w.reload:.11);assert.equal(g.player.ammo,w.magazine);assert.equal(g.player.reserve,w.reserve-w.magazine);}
 const smg=createGame({practice:true,weapon:'smg'});smg.player.yaw=Math.PI;advance(smg,1,{shoot:true});assert.ok(smg.stats.shots>=15&&smg.stats.shots<=16);
});
test('Marksman fire needs a fresh trigger pull; holding the trigger does not auto-fire',()=>{const g=createGame({practice:true,weapon:'marksman'});g.player.yaw=Math.PI;advance(g,2,{shoot:true});assert.equal(g.stats.shots,1);step(g,{shoot:false},1/60);advance(g,.4,{shoot:true});assert.equal(g.stats.shots,2);assert.equal(g.player.ammo,10);});
test('Shotgun pellets count as one shell and one accuracy hit, with strong range falloff',()=>{
 const near=createGame({practice:true,weapon:'shotgun'}),e=target(near);shoot(near,{perfect:true});assert.equal(near.player.ammo,7);assert.equal(near.stats.shots,1);assert.equal(near.stats.hits,1);assert.equal(e.hp,840);assert.equal(near.events.find(e=>e.type==='shot').points.length,8);
 const far=createGame({practice:true,weapon:'shotgun'}),f=target(far,{distance:30});shoot(far,{perfect:true});assert.ok(1000-f.hp<30);assert.equal(far.stats.hits,1);
});
test('SMG range falls off; reinforced heavy armour survives one marksman headshot',()=>{
 const close=createGame({practice:true,weapon:'smg'}),a=target(close);shoot(close,{perfect:true});const far=createGame({practice:true,weapon:'smg'}),b=target(far,{distance:30});shoot(far,{perfect:true});assert.ok(1000-a.hp>1000-b.hp);
 const rifle=createGame({practice:true}),heavy=target(rifle,{hp:200,y:1.62});shoot(rifle,{perfect:true});assert.equal(heavy.hp,100);
 const marksman=createGame({practice:true,weapon:'marksman'}),h=target(marksman,{hp:200,y:1.62});shoot(marksman,{perfect:true});assert.equal(h.hp,25);marksman.player.fire=0;shoot(marksman,{perfect:true});assert.equal(h.hp,0);assert.equal(marksman.stats.kills,1);
});
test('Caches refill every weapon pool within its own capacity',()=>{const g=createGame({practice:true});Object.assign(g.player,{x:-5,z:47});for(const w of WEAPONS)g.player.inventory[w.id].reserve=0;assert.ok(resupply(g));for(const w of WEAPONS)assert.equal(g.player.inventory[w.id].reserve,w.magazine*2);assert.equal(resupply(g),false);});
test('Clearing the first squad does not finish a mission; reinforcements respect the target and active cap',()=>{
 const g=createGame({seed:91});g.phase='active';const first=g.enemies.length;assert.ok(first<currentMission(g).target);
 for(const e of g.enemies)e.hp=0;g.missionKills=first;
 advance(g,2.5);assert.equal(g.phase,'active');assert.ok(g.enemies.some(e=>e.hp>0));assert.ok(g.missionSpawned>first);
 const incoming=g.enemies.find(e=>e.hp>0);assert.ok(Math.hypot(incoming.x-g.player.x,incoming.z-g.player.z)>17);
 for(const e of g.enemies)e.cooldown=999;advance(g,15);assert.ok(g.enemies.filter(e=>e.hp>0).length<=currentMission(g).cap);assert.ok(g.missionSpawned<=currentMission(g).target);
});
test('Completion is frozen until explicit advance; the next mission has its own target and fresh equipment',()=>{
 const g=createGame({seed:8});g.phase='active';g.missionKills=10;g.missionSpawned=10;g.enemies=[];g.player.hp=51;g.player.medkits=0;g.player.inventory.smg.ammo=2;g.objectives.index=currentMission(g).tasks.length;Object.assign(g.player,currentMission(g).extraction);advance(g,3.1);assert.equal(g.phase,'missionComplete');assert.equal(g.results.length,1);const before={time:g.time,health:g.player.hp,kills:g.stats.kills};advance(g,30,{shoot:true,forward:1});assert.equal(g.phase,'missionComplete');assert.deepEqual({time:g.time,health:g.player.hp,kills:g.stats.kills},before);assert.equal(shoot(g),null);assert.equal(switchWeapon(g,'smg'),false);assert.ok(advanceMission(g));assert.equal(g.missionIndex,1);assert.equal(currentMission(g).target,15);assert.equal(g.missionKills,0);assert.equal(g.player.hp,100);assert.equal(g.player.medkits,2);assert.equal(g.player.inventory.smg.ammo,40);assert.equal(g.phase,'ready');advance(g,5);assert.equal(g.phase,'ready');assert.equal(advanceMission(g),false);
});
test('Later missions introduce specialist enemies, and all insertion points connect to combat routes',()=>{
 for(let i=0;i<MISSIONS.length;i++){const g=createGame({missionIndex:i,seed:20});assert.equal(g.missionSpawned,MISSIONS[i].cap);assert.equal(g.player.y,floorHeight(g.player.x,g.player.z));for(const e of g.enemies)assert.ok(findPath(g.player,e).length);if(i>=2)assert.ok(g.enemies.some(e=>e.role==='marksman'));if(i>=3)assert.ok(g.enemies.some(e=>e.role==='heavy'));}
});
test('Both service-deck ramps are physically climbable and return to ground level',()=>{
 for(const x of [33,38]){const g=createGame({practice:true});Object.assign(g.player,{x,z:4,y:0,yaw:0});advance(g,2.1,{forward:1});assert.ok(g.player.y>2.79,`${x}: ${g.player.y}`);assert.ok(g.player.z<-7);advance(g,2.4,{forward:-1});assert.equal(g.player.y,0);}
});
test('Saved unlocks are difficulty-specific, survive JSON persistence and do not skip an uncleared mission',()=>{
 let p=cleanProgress(null);assert.equal(unlockedMission(p,'standard'),0);p=recordMission(p,'standard',0,1200,65);p=cleanProgress(JSON.parse(JSON.stringify(p)));assert.equal(unlockedMission(p,'standard'),1);assert.equal(unlockedMission(p,'veteran'),0);p=recordMission(p,'standard',0,800,52);assert.equal(p.completed.standard.breach.score,1200);p=recordMission(p,'standard',3,1800,95);assert.equal(unlockedMission(p,'standard'),1);assert.deepEqual(cleanProgress({version:99,completed:{}}),cleanProgress(null));assert.equal(unlockedMission(cleanProgress({version:1,completed:{standard:{breach:{score:'bad',seconds:50}}}}),'standard'),0);
});
