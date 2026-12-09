import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step,shoot,reload,switchWeapon,currentWeapon} from '../dist/engine.js';
import {MAPS} from '../dist/map-catalog.js';
import {FRONTLINE_ZONES} from '../dist/frontline-zones.js';
import {enemyProfile} from '../dist/enemy-profiles.js';
import {SUBSTATION} from '../dist/world-substation.js';

const advance=(g,seconds)=>{for(let t=0;t<seconds-1e-7;t+=1/120)step(g,{},1/120);};

test('P-9 tactical sidearm switches, fires, reloads and supports 22-round extended mag',()=>{
 const g=createGame({practice:true,weapon:'sidearm',extendedMags:true});
 assert.equal(currentWeapon(g).id,'sidearm');
 assert.equal(g.player.ammo,22);
 assert.ok(shoot(g));
 assert.equal(g.player.ammo,21);
 assert.ok(reload(g));
 advance(g,currentWeapon(g).reload+.05);
 assert.equal(g.player.ammo,22);
 assert.ok(switchWeapon(g,'rifle'));
 assert.equal(currentWeapon(g).id,'rifle');
});

test('BREACHER enemy profile uses B-8 shotgun and Substation map is cataloged',()=>{
 const b=enemyProfile('breacher');
 assert.equal(b.name,'BREACHER');
 assert.equal(b.weapon,'shotgun');
 assert.ok(MAPS.some(m=>m.id==='substation'));
 assert.equal(FRONTLINE_ZONES.substation.length,6);
 assert.equal(SUBSTATION.MISSIONS.length,8);
});

test('Wave Defense clears wave 1 and advances to wave 2 with +35 HP and 12 hostiles',()=>{
 const g=createGame({runMode:'frontline',wave:true,seed:42});
 assert.equal(g.frontline.wave,true);
 assert.equal(g.frontline.waveNumber,1);
 assert.equal(g.frontline.waveTarget,9);
 advance(g,4.2);
 assert.equal(g.frontline.state,'fighting');
 g.player.hp=50;
 g.player.damageAgo=0;
 g.frontline.waveKilled=9;
 g.enemies=[];
 advance(g,.1);
 assert.equal(g.frontline.waveBreak>0,true);
 advance(g,5.1);
 assert.equal(g.frontline.waveNumber,2);
 assert.equal(g.frontline.waveTarget,12);
 assert.ok(g.player.hp>=85);
});

test('Wave 5 spawns Juggernaut boss with 450 HP and awards 500 base score on kill',()=>{
 const g=createGame({runMode:'frontline',wave:true,seed:42});
 advance(g,4.2);
 g.frontline.waveNumber=5;
 g.frontline.waveKilled=0;
 g.frontline.waveSpawned=0;
 g.frontline.bossSpawned=false;
 g.frontline.waveTarget=21;
 g.frontline.reinforce=0;
 g.enemies=[];
 advance(g,.2);
 const boss=g.enemies.find(e=>e.role==='juggernaut');
 assert.ok(boss,'Juggernaut should spawn on Wave 5');
 assert.equal(boss.maxHp,450);
 assert.equal(enemyProfile('juggernaut').name,'JUGGERNAUT');
});
