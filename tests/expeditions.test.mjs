import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createGame,step,damagePlayer,heal,RULES} from '../dist/engine.js';
import {MAPS,resolveMapId,progressStorageKey} from '../dist/map-catalog.js';
const advance=(g,s)=>{for(let t=0;t<s-1e-7;t+=1/120)step(g,{},1/120);};
test('Recovery starts after five safe seconds, stops on damage, caps at 70 and leaves medkits useful',()=>{
 const g=createGame({practice:true});damagePlayer(g,60,{x:0,z:0});advance(g,4.9);assert.equal(g.player.hp,40);advance(g,.3);assert.ok(g.player.hp>41&&g.player.hp<42);
 damagePlayer(g,4,{x:0,z:0});const hp=g.player.hp;advance(g,4.9);assert.equal(g.player.hp,hp);advance(g,5);assert.equal(g.player.hp,70);assert.equal(g.player.medkits,2);assert.ok(heal(g));advance(g,RULES.healTime+.1);assert.equal(g.player.hp,100);assert.equal(g.player.medkits,1);
 damagePlayer(g,100,{x:0,z:0});advance(g,20);assert.equal(g.player.hp,0);assert.equal(g.phase,'lost');
});
test('A full squad shares limited firing slots, giving the player a response window',()=>{
 for(const [difficulty,cap] of [['recruit',2],['standard',3],['veteran',4]]){
  const g=createGame({difficulty,seed:12,missionIndex:4});g.practice=true;g.phase='active';g.events=[];Object.assign(g.player,{x:40,z:46});const base=g.enemies[0];
  g.enemies=Array.from({length:6},(_,i)=>({...base,id:i+1,x:35+i*2,z:31,y:0,role:'rifleman',hp:100,maxHp:100,alert:1,cooldown:0,aim:0,burst:0,path:[],lastSeen:null}));let firstHit=null;let peak=0;let shotCount=0;
  for(let i=0;i<120*3;i++){step(g,{},1/120);const firing=g.enemies.filter(e=>e.hp>0&&(e.burst>0||e.aim>0)).length;peak=Math.max(peak,firing);assert.ok(firing<=cap,`${difficulty}: ${firing} attackers`);for(const e of g.events){if(e.type==='damage'&&firstHit===null)firstHit=g.time;if(e.type==='enemyShot')shotCount++;}g.events=[];}
  assert.equal(peak,cap);assert.ok(shotCount>0);assert.ok(firstHit===null||firstHit>.25,'attack has a visible wind-up');if(difficulty==='recruit')assert.ok(g.player.hp>0,'Recruit offers a response window even when standing exposed');
 }
});
test('Map URLs are validated and save keys keep the existing District campaign separate',()=>{
 assert.equal(resolveMapId(''),'district');assert.equal(resolveMapId('?map=unknown'),'district');assert.equal(progressStorageKey('district'),'kinetic-missions-v1');assert.equal(new Set(MAPS.map(m=>progressStorageKey(m.id))).size,MAPS.length);for(const m of MAPS)assert.equal(resolveMapId('?map='+m.id),m.id);
});
for(const id of ['harbor','quarry','citadel'])test(`${id}: all spawns, caches, ramps and the full 174-kill campaign work`,{timeout:180000},()=>{
 const result=spawnSync(process.execPath,['scripts/verify-map.mjs',id],{cwd:new URL('../',import.meta.url),encoding:'utf8',timeout:170000});assert.equal(result.status,0,result.stdout+'\n'+result.stderr);const report=JSON.parse(result.stdout.trim());assert.equal(report.kills,174);assert.equal(report.missionResults,8);
});
