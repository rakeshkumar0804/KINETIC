import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../dist/engine.js';
import {recordFrontlineKill} from '../dist/frontline.js';
import {enemyProfile} from '../dist/enemy-profiles.js';

test('M-60 LMG switches, fires, reloads and respects extended 90-round belt',()=>{
 const g=E.createGame({weapon:'lmg',extendedMags:true});
 g.phase='active';
 assert.equal(g.player.weapon,'lmg');
 assert.equal(E.currentWeapon(g).name,'M-60');
 assert.equal(g.player.ammo,90);
 const shot=E.shoot(g,{ads:true});
 assert.ok(shot);
 assert.equal(g.player.ammo,89);
 assert.equal(E.switchWeapon(g,'rifle'),true);
 assert.equal(g.player.weapon,'rifle');
 assert.equal(E.switchWeapon(g,'lmg'),true);
 assert.equal(g.player.inventory.lmg.ammo,89);
});

test('Grenadier SAPPER profile throws bounded frag grenades at visible targets',()=>{
 const profile=enemyProfile('grenadier');
 assert.equal(profile.name,'SAPPER');
 const g=E.createGame({seed:42});
 g.phase='active';g.time=5;g.enemies=[];g.grenades=[];
 g.player.x=0;g.player.z=46;g.player.y=0;
 g.enemies.push({id:99,role:'grenadier',x:0,y:0,z:28,eye:1.62,hp:115,maxHp:115,yaw:0,vx:0,vz:0,state:'patrol',alert:1,aim:0,cooldown:0,deploy:0,burst:0,shotTimer:0,strife:1,lastAttackAt:-1,fireReady:false,decision:0.5,path:[],pathTimer:0,flank:1,hit:0,deadFor:0,roundsFired:0,reloadTime:0});
 E.step(g,{},1/60);
 assert.ok(g.grenades.some(b=>b.fromEnemy),'grenadier launches an enemy frag');
 assert.ok(g.events.some(e=>e.type==='enemyGrenade'),'enemyGrenade event emitted');
});

test('Frontline killstreaks grant ammo at 3, ordnance at 6, and medkit/heal at 10',()=>{
 const g=E.createGame({runMode:'frontline',seed:19});
 g.frontline.state='fighting';
 g.player.inventory.rifle.reserve=30;
 g.player.frags=0;g.player.smokes=0;g.player.medkits=1;g.player.hp=60;
 for(let i=1;i<=3;i++)recordFrontlineKill(g,100);
 assert.equal(g.player.inventory.rifle.reserve,60);
 assert.ok(g.events.some(e=>e.type==='frontlineStreak'&&e.streak===3));
 for(let i=4;i<=6;i++)recordFrontlineKill(g,100);
 assert.equal(g.player.frags,1);assert.equal(g.player.smokes,1);
 assert.ok(g.events.some(e=>e.type==='frontlineStreak'&&e.streak===6));
 for(let i=7;i<=10;i++)recordFrontlineKill(g,100);
 assert.equal(g.player.medkits,2);assert.equal(g.player.hp,85);
 assert.ok(g.events.some(e=>e.type==='frontlineStreak'&&e.streak===10));
});
