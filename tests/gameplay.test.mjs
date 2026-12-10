import {spawnSync} from 'node:child_process';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step,shoot,reload,dash,heal,throwSmoke,combatSight,advanceMission,MISSIONS,direction,eye,lineOfSight,findPath,RULES,COVER,ARENA,SPAWNS,PLAYER_SPAWN,ZONES} from '../dist/engine.js';
import {MovementInput,keyCode} from '../dist/input.js';
const advance=(g,seconds,input={})=>{for(let t=0;t<seconds-1e-7;t+=1/120)step(g,input,1/120);};
const active=()=>{const g=createGame({seed:42});g.practice=true;g.phase='active';g.events=[];g.enemies.forEach(e=>e.cooldown=999);return g;};
function aim(g,e,y=1.62){const p=g.player,dx=e.x-p.x,dz=e.z-p.z;p.yaw=Math.atan2(-dx,-dz);p.pitch=Math.atan2((e.y||0)+y-p.y-p.eye,Math.hypot(dx,dz));}
test('New runs stay safe until the player actually moves, then start a three-second countdown',()=>{const g=createGame({seed:5});advance(g,6,{shoot:true});assert.equal(g.phase,'ready');assert.equal(g.player.hp,100);assert.equal(g.player.ammo,30);advance(g,.4,{forward:1});assert.equal(g.phase,'countdown');assert.ok(g.stats.distance>1.5);advance(g,3);assert.equal(g.phase,'active');assert.equal(g.enemies.length,4);});
test('Physical WASD, key-only events and arrow keys all move the player out of spawn',()=>{
 for(const event of [{code:'KeyW',key:'w'},{code:'',key:'w'},{code:'Unidentified',key:'W'},{code:'ArrowUp',key:'ArrowUp'}]){
  let now=0;const input=new MovementInput(()=>now),g=createGame({practice:true});input.down(event);
  for(let i=0;i<120;i++){now+=1000/120;step(g,input.movement(),1/120);}
  assert.ok(g.player.z<PLAYER_SPAWN.z-5,JSON.stringify(event));assert.ok(g.stats.distance>5);input.up(event);assert.equal(input.movement().forward,0);
 }
 const g=createGame({practice:true});const input=new MovementInput(()=>1000);input.down({key:'d'});advance(g,.6,input.movement());assert.ok(g.player.x>3);input.clear();assert.deepEqual(input.movement(),{forward:0,strafe:0});
});
test('Very short key taps survive a frame; opposite keys cancel and pause clears held input',()=>{
 let now=0;const input=new MovementInput(()=>now);input.down({code:'KeyW'});now=3;input.up({code:'KeyW'});assert.equal(input.movement().forward,1);now=60;assert.equal(input.movement().forward,0);
 input.down({key:'w'});input.down({key:'s'});assert.equal(input.movement().forward,0);input.clear();assert.equal(input.has('KeyW'),false);assert.equal(keyCode({code:'Unidentified',key:'r'}),'KeyR');
});
test('Input between slow frames is applied once and can start a combat match',()=>{
 let now=0;const input=new MovementInput(()=>now),g=createGame({seed:5});
 for(let i=0;i<8;i++){
  input.down({key:'w'});now+=80;input.up({key:'w'});now+=100;
  const movement=input.movement();assert.equal(movement.forward,1);step(g,movement,.05);
  assert.equal(input.movement().forward,0);now+=20;
 }
 assert.ok(g.stats.distance>1.5);assert.equal(g.phase,'countdown');
 input.down({key:'ArrowRight'});assert.equal(input.movement().strafe,1);now+=100;input.up({key:'ArrowRight'});assert.equal(input.movement().strafe,0);
 input.down({key:'w'});now+=60;input.up({key:'w'});input.clear();assert.equal(input.movement().forward,0);
});
test('The expanded map has traversable routes from spawn to every district and enemy spawn',()=>{
 assert.equal((ARENA.x1-ARENA.x0)*(ARENA.z1-ARENA.z0),10752);
 for(const target of [...ZONES,...SPAWNS]){const path=findPath(PLAYER_SPAWN,target);assert.ok(path.length>0,JSON.stringify(target));for(const p of path)for(const c of COVER)assert.ok(!(p.y<(c.y||0)+c.h-.03&&p.y+1.8>(c.y||0)&&p.x>c.x-c.w/2-.35&&p.x<c.x+c.w/2+.35&&p.z>c.z-c.d/2-.35&&p.z<c.z+c.d/2+.35));}
 const g=createGame({practice:true}),route=findPath(g.player,{x:-21,z:0});let i=0;
 for(let frame=0;frame<60*40&&i<route.length;frame++){const target=route[i];if(Math.hypot(target.x-g.player.x,target.z-g.player.z)<.15){i++;continue;}aim(g,target);step(g,{forward:1},1/60);}
 assert.equal(i,route.length);assert.ok(g.stats.distance>35);assert.equal(g.phase,'active');assert.equal(g.player.hp,100);
});
test('Rifle headshots eliminate once and body shots require three hits',()=>{
 const g=active();g.player.z=12;g.enemies=g.enemies.slice(0,1);const e=g.enemies[0];Object.assign(e,{x:0,y:0,z:24,hp:90});aim(g,e);assert.equal(shoot(g,{perfect:true}).head,true);assert.equal(e.hp,0);assert.equal(g.stats.kills,1);assert.equal(g.stats.headshots,1);assert.equal(shoot(g),null);assert.equal(g.player.ammo,29);
 const h=active();h.player.z=12;h.enemies=h.enemies.slice(0,1);Object.assign(h.enemies[0],{x:0,y:0,z:24,hp:90});aim(h,h.enemies[0],1);for(let i=0;i<3;i++){h.player.fire=0;shoot(h,{perfect:true});}assert.equal(h.stats.kills,1);assert.equal(h.stats.headshots,0);
});
test('Containers and relay walls block bullets; low cover allows a head peek',()=>{
 const g=active();Object.assign(g.player,{x:-16,z:33});Object.assign(g.enemies[0],{x:-16,z:23});g.enemies=g.enemies.slice(0,1);aim(g,g.enemies[0]);assert.equal(shoot(g,{perfect:true}).enemy,null);assert.equal(g.enemies[0].hp,100);
 assert.equal(lineOfSight({x:0,y:1.6,z:-20},{x:0,y:1.6,z:-10}),false);
 Object.assign(g.player,{x:0,z:20});Object.assign(g.enemies[0],{x:0,z:12});g.player.fire=0;aim(g,g.enemies[0]);assert.ok(shoot(g,{perfect:true}).enemy);assert.equal(lineOfSight({x:0,y:1,z:20},{x:0,y:1,z:12}),false);
});
test('Reloads conserve ammunition and block firing until complete',()=>{const g=active();g.player.ammo=7;g.player.reserve=5;assert.equal(reload(g),true);assert.equal(reload(g),false);assert.equal(shoot(g),null);advance(g,1);assert.equal(g.player.ammo,7);advance(g,.9);assert.equal(g.player.ammo,12);assert.equal(g.player.reserve,0);assert.equal(reload(g),false);});
test('Automatic fire obeys cadence and empty magazines trigger reload',()=>{const g=active();g.player.yaw=Math.PI;advance(g,1,{shoot:true});assert.ok(g.stats.shots>=9&&g.stats.shots<=10);g.player.ammo=1;g.player.fire=0;advance(g,.3,{shoot:true});assert.equal(g.player.ammo,0);assert.ok(g.player.reload>0);advance(g,1.9);assert.equal(g.player.ammo,30);});
test('Walking, sprinting, diagonal movement, jumping and dashing obey cover and map bounds',()=>{
 const g=active();Object.assign(g.player,{x:-16,z:32});assert.ok(dash(g));assert.equal(dash(g),false);advance(g,.5,{forward:1});assert.ok(g.player.z>=29.7+RULES.radius-.01);
 const h=createGame({practice:true});advance(h,.4,{strafe:1,forward:1});assert.ok(Math.hypot(h.player.vx,h.player.vz)<=RULES.speed+.001);advance(h,.2,{forward:1,sprint:true});assert.ok(Math.hypot(h.player.vx,h.player.vz)>8);advance(h,.1,{jump:true});assert.ok(h.player.y>.3);advance(h,1);assert.equal(h.player.y,0);assert.ok(h.player.grounded);
 Object.assign(h.player,{x:30,z:38,y:0,yaw:Math.PI});advance(h,2,{forward:1,strafe:-1});assert.ok(h.player.x<=ARENA.x1-RULES.radius+.01&&h.player.z<=ARENA.z1-RULES.radius+.01);
});
test('Enemy damage ends a match and pickups cannot be reused',()=>{
 const g=createGame({seed:4});g.phase='active';Object.assign(g.player,{x:0,z:12});g.enemies=g.enemies.slice(0,1);Object.assign(g.enemies[0],{x:0,z:8,cooldown:0});advance(g,80);assert.equal(g.phase,'lost');const t=g.time;advance(g,2,{shoot:true});assert.equal(g.time,t);
 const h=createGame({practice:true});h.player.hp=50;h.player.reserve=0;h.pickups=[{id:1,type:'health',active:true,...PLAYER_SPAWN},{id:2,type:'ammo',active:true,...PLAYER_SPAWN}];advance(h,.02);assert.equal(h.player.hp,85);assert.equal(h.player.reserve,30);advance(h,.02);assert.equal(h.player.hp,85);assert.equal(h.player.reserve,30);
});
test('District campaign: all targets, field objectives and extractions complete through normal play',{timeout:180000},()=>{
 const result=spawnSync(process.execPath,['scripts/verify-map.mjs','district'],{cwd:new URL('../',import.meta.url),encoding:'utf8',timeout:170000});assert.equal(result.status,0,result.stdout+'\n'+result.stderr);const report=JSON.parse(result.stdout.trim());assert.equal(report.kills,174);assert.equal(report.extractions,8);
});

test('operator movement tuning raises walk, sprint and crouch pace without changing firing cadence',()=>{
 assert.equal(RULES.speed,7.8);assert.equal(RULES.sprint,11.2);assert.equal(RULES.crouchSpeed,3.9);
 assert.equal(RULES.fireInterval,.105);
});

test('jump impulse is increased for a clearly higher but controlled jump',()=>{
 assert.equal(RULES.jump,7.8);
 const g=createGame({practice:true});
 advance(g,.3,{jump:true});
 assert.ok(g.player.y>1.2&&g.player.y<1.5,'jump should reach about 1.3 metres by 0.3 seconds');
 advance(g,.5);
 assert.equal(g.player.y,0);
 assert.equal(g.player.grounded,true);
 assert.equal(RULES.fireInterval,.105);
});
