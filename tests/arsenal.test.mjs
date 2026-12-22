import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step,shoot,reload,switchWeapon,advanceMission,currentWeapon,resupply,enemyBulletDamage} from '../dist/engine.js';
import {WEAPONS,MISSIONS} from '../dist/operations.js';

const capacities={rifle:40,smg:50,shotgun:10,marksman:20,lmg:90,sidearm:22};
const advance=(g,seconds)=>{for(let t=0;t<seconds-1e-7;t+=1/120)step(g,{},1/120);};

test('Extended magazines load, fire and reload at their own capacity without creating ammo',()=>{
 for(const base of WEAPONS){
  const g=createGame({practice:true,weapon:base.id,extendedMags:true}),w=currentWeapon(g);
  assert.equal(g.player.ammo,capacities[base.id]);assert.equal(w.magazine,capacities[base.id]);assert.ok(w.reload>base.reload);
  for(let i=0;i<3;i++){assert.ok(shoot(g));advance(g,w.interval+.01);}
  assert.equal(g.player.ammo,capacities[base.id]-3);assert.ok(reload(g));advance(g,base.shellTime?w.reloadStart+.01:base.reload);
  assert.ok(g.player.reload>0,'the extra reload time is enforced');if(!w.shellTime)assert.equal(shoot(g),null);
  advance(g,w.shellTime?w.reload:w.reload-base.reload+.02);assert.equal(g.player.ammo,capacities[base.id]);assert.equal(g.player.reserve,base.reserve-3);
  assert.equal(createGame({practice:true,weapon:base.id}).player.ammo,base.magazine,'standard loadouts remain available');
 }
});
test('Switching cancels an extended reload and preserves each weapon inventory',()=>{
 const g=createGame({practice:true,extendedMags:true});shoot(g);advance(g,.2);reload(g);advance(g,.5);
 assert.ok(switchWeapon(g,'smg'));assert.equal(g.player.reload,0);assert.equal(g.player.ammo,50);
 advance(g,.3);shoot(g);assert.equal(g.player.ammo,49);switchWeapon(g,'rifle');
 assert.equal(g.player.ammo,39);assert.equal(g.player.reserve,150);assert.equal(g.player.inventory.smg.ammo,49);
});
test('Extended resupply uses the fitted magazine and never exceeds reserve limits',()=>{
 const g=createGame({practice:true,extendedMags:true});Object.assign(g.player,{x:-5,z:47});
 for(const w of WEAPONS)g.player.inventory[w.id].reserve=0;
 assert.ok(resupply(g));for(const w of WEAPONS)assert.equal(g.player.inventory[w.id].reserve,capacities[w.id]*2);
 const h=createGame({practice:true,extendedMags:true});Object.assign(h.player,{x:-5,z:47});
 for(const w of WEAPONS)h.player.inventory[w.id].reserve=w.maxReserve-1;
 assert.ok(resupply(h));for(const w of WEAPONS)assert.equal(h.player.inventory[w.id].reserve,w.maxReserve);
});
test('The next mission retains the attachment and restores full extended magazines',()=>{
 const g=createGame({extendedMags:true});g.phase='active';g.enemies=[];g.missionKills=10;g.missionSpawned=10;
 for(const w of WEAPONS)g.player.inventory[w.id].ammo=0;
 g.objectives.index=1;Object.assign(g.player,{x:-34,z:-10,y:0});for(let i=0;i<380;i++)step(g,{},1/120);assert.equal(g.phase,'missionComplete');assert.ok(advanceMission(g));assert.equal(g.player.extendedMags,true);
 for(const w of WEAPONS)assert.equal(g.player.inventory[w.id].ammo,capacities[w.id]);
});
test('Three actual rifle hits leave 88 HP, with a visible warning and spaced shots',()=>{
 const g=createGame({seed:12});g.practice=true;g.phase='active';g.events=[];Object.assign(g.player,{x:40,z:45});g.enemies=g.enemies.slice(0,1);
 Object.assign(g.enemies[0],{x:40,z:30,y:0,cooldown:0,alert:0,yaw:Math.PI});let hits=0,warned=false;const shots=[];
 for(let i=0;i<120*10&&hits<3;i++){
  step(g,{},1/120);warned ||= g.enemies[0].state==='aiming';
  for(const e of g.events){if(e.type==='enemyShot'){assert.ok(warned);shots.push(g.time);}if(e.type==='damage'){assert.equal(e.amount,4);hits++;}}
  g.events=[];
 }
 assert.equal(hits,3);assert.equal(g.player.hp,88);assert.equal(g.phase,'active');assert.ok(shots[0]>.5&&shots[0]<2,'reaction warning before the first shot');assert.ok(shots[1]-shots[0]>=.12-1e-6);assert.ok(shots[1]-shots[0]<.15,'rifle burst is responsive');
});
test('Later Standard missions keep rifle bursts survivable while specialists remain stronger',()=>{
 for(let missionIndex=0;missionIndex<MISSIONS.length;missionIndex++){
  const g=createGame({missionIndex,difficulty:'standard'});
  const rifle=enemyBulletDamage(g,{role:'rifleman'},10),heavy=enemyBulletDamage(g,{role:'heavy'},10),marksman=enemyBulletDamage(g,{role:'marksman'},10);
  assert.ok(rifle*3<=18);assert.ok(heavy>rifle&&marksman>heavy);assert.ok(marksman*3<=48);
  assert.ok(enemyBulletDamage(g,{role:'rifleman'},60)<rifle,'distant rifle shots lose damage');
 }
});
