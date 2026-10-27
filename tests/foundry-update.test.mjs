import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step,shoot,reload,switchWeapon,currentWeapon,worldImpact,findPath,floorHeight,eye,lineOfSight} from '../dist/engine.js';
import {recoilKick,spatialMix} from '../dist/combat-feel.js';
import {weaponById} from '../dist/operations.js';
import {ENEMY_PROFILES} from '../dist/enemy-profiles.js';
const advance=(g,seconds,input={})=>{for(let t=0;t<seconds-1e-7;t+=1/120)step(g,input,1/120);};

test('Shotgun shells load individually, conserve reserve and remain loaded after a fire interruption',()=>{
 const g=createGame({practice:true,weapon:'shotgun',extendedMags:true});g.player.ammo=0;g.player.reserve=4;g.player.yaw=Math.PI;
 assert.ok(reload(g));advance(g,.70);assert.equal(g.player.ammo,0);assert.equal(g.player.reserve,4);assert.equal(shoot(g),null);assert.ok(g.player.reload>0);
 advance(g,.07);assert.equal(g.player.ammo,1);assert.equal(g.player.reserve,3);assert.equal(shoot(g),null);assert.equal(g.player.reload,0);
 advance(g,.17);assert.ok(shoot(g));assert.equal(g.player.ammo,0);advance(g,.81);assert.ok(reload(g));advance(g,2);
 assert.equal(g.player.ammo,3);assert.equal(g.player.reserve,0);assert.equal(g.player.reload,0);
});
test('Switching during shell loading keeps completed shells and cancels future insertions',()=>{
 const g=createGame({practice:true,weapon:'shotgun'});g.player.ammo=2;g.player.reserve=10;reload(g);advance(g,1.22);
 assert.equal(g.player.ammo,4);assert.equal(g.player.reserve,8);switchWeapon(g,'rifle');advance(g,5);switchWeapon(g,'shotgun');
 assert.equal(g.player.ammo,4);assert.equal(g.player.reserve,8);assert.equal(g.player.reload,0);
});
test('Recoil follows a repeatable weapon pattern, settles between bursts and is reduced by ADS/crouching',()=>{
 const kicks=[];const g=createGame({practice:true});g.player.yaw=Math.PI;
 for(let i=0;i<4;i++){shoot(g);kicks.push(g.events.findLast(e=>e.type==='shot').kick);advance(g,.11);}
 assert.equal(kicks[0].yaw,0);assert.ok(kicks[1].yaw>0);assert.ok(kicks[3].pitch>kicks[0].pitch);
 advance(g,.4);shoot(g);assert.deepEqual(g.events.findLast(e=>e.type==='shot').kick,kicks[0]);
 const rifle=weaponById('rifle'),hip=recoilKick(rifle,4),ads=recoilKick(rifle,4,true),crouched=recoilKick(rifle,4,true,true);
 assert.ok(hip.pitch>ads.pitch&&ads.pitch>crouched.pitch);assert.deepEqual(recoilKick(rifle,4),hip);
 assert.notDeepEqual(recoilKick(weaponById('smg'),4),hip);
});
test('Impacts report the visible surface and outward normal; pellets produce real marks only at collisions',()=>{
 const metal=worldImpact({x:-16,y:1.64,z:33},{x:0,y:0,z:-1});assert.equal(metal.material,'metal');assert.deepEqual(metal.normal,{x:0,y:0,z:1});assert.ok(Math.abs(metal.point.z-29.7)<.001);
 const concrete=worldImpact({x:0,y:1,z:20},{x:0,y:0,z:-1});assert.equal(concrete.material,'concrete');assert.deepEqual(concrete.normal,{x:0,y:0,z:1});
 const ramp=worldImpact({x:-10,y:5,z:-35},{x:0,y:-1,z:0});assert.ok(ramp.normal.y>.9&&ramp.normal.z>0);assert.equal(worldImpact({x:0,y:30,z:0},{x:0,y:1,z:0}),null);
 const g=createGame({practice:true,weapon:'shotgun'});Object.assign(g.player,{x:-16,z:33,yaw:0});shoot(g,{perfect:true});assert.equal(g.events.find(e=>e.type==='shot').impacts.length,8);
});
test('Directional sound preserves left/right position, fades with distance and muffles behind cover',()=>{
 const left=spatialMix({pan:-.7,distance:8}),right=spatialMix({pan:.7,distance:8}),far=spatialMix({pan:.7,distance:28}),blocked=spatialMix({pan:.7,distance:8,occluded:true});
 assert.equal(left.pan,-.7);assert.equal(right.pan,.7);assert.equal(left.gain,right.gain);assert.ok(far.gain<right.gain);assert.ok(far.frequency<right.frequency);assert.ok(blocked.gain<right.gain*.3);assert.ok(blocked.frequency<right.frequency*.2);
});
function encounter(){const g=createGame({seed:12});g.practice=true;g.phase='active';g.events=[];Object.assign(g.player,{x:40,z:45});g.enemies=g.enemies.slice(0,1);Object.assign(g.enemies[0],{x:40,z:30,y:0,cooldown:0,alert:0});return g;}
test('Moving enemies emit footsteps and an empty enemy magazine creates a real firing pause',()=>{
 const g=encounter(),e=g.enemies[0];e.cooldown=10;advance(g,2);assert.ok(g.events.some(event=>event.type==='enemyStep'));g.events=[];e.hp=0;advance(g,1);assert.ok(!g.events.some(event=>event.type==='enemyStep'));
 const h=encounter(),enemy=h.enemies[0];enemy.roundsFired=ENEMY_PROFILES.rifleman.magazine-1;enemy.burst=1;enemy.shotTimer=0;enemy.alert=1;
 step(h,{},.01);assert.ok(h.events.some(event=>event.type==='enemyReload'));assert.ok(enemy.reloadTime>2);h.events=[];advance(h,1.8);assert.equal(enemy.state,'reloading');assert.ok(!h.events.some(event=>event.type==='enemyShot'));
 advance(h,2);assert.ok(h.events.some(event=>event.type==='enemyShot'));assert.ok(enemy.roundsFired<ENEMY_PROFILES.rifleman.magazine);
});
function walk(g,target){const route=findPath(g.player,target);assert.ok(route.length);let i=0;for(let n=0;n<60*35&&i<route.length;n++){const point=route[i],dx=point.x-g.player.x,dz=point.z-g.player.z;if(Math.hypot(dx,dz)<.15){i++;continue;}g.player.yaw=Math.atan2(-dx,-dz);step(g,{forward:1},1/60);}assert.equal(i,route.length);return g.player;}
test('The foundry has physically connected south, east, north and elevated service routes',()=>{
 for(const target of [{x:-34,z:-36},{x:-23,z:-21},{x:-40,z:-30},{x:-37,z:-23}]){const g=createGame({practice:true,practiceArea:'foundry'});assert.equal(g.player.x,-34);const p=walk(g,target);assert.ok(Math.hypot(p.x-target.x,p.z-target.z)<.4);assert.ok(Math.abs(p.y-floorHeight(target.x,target.z))<.04);}
 assert.equal(lineOfSight({x:-37,y:1.6,z:-23.5},{x:-28,y:1.6,z:-23.5}),false,'furnace is solid protective cover');
 const g=createGame({practice:true});Object.assign(g.player,{x:-40,z:-16.5,y:0,yaw:0});advance(g,3,{forward:1});assert.ok(g.player.y>=2.39);assert.ok(g.player.z<-25);advance(g,3,{forward:-1});assert.equal(g.player.y,0);
});
