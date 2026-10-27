import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step,shoot,reload} from '../dist/engine.js';
const advance=(g,s,input={})=>{for(let t=0;t<s-1e-7;t+=1/120)step(g,input,1/120);};
function practice(options={}){const g=createGame({practice:true,seed:2026,...options});Object.assign(g.player,{x:40,z:45,y:0,yaw:0,pitch:0});return g;}

test('The B-8 fires on a half-second pump cycle with one shell and eight pellets per blast',()=>{
 const g=practice({weapon:'shotgun',extendedMags:true});shoot(g);assert.equal(g.player.ammo,9);assert.equal(g.events.find(e=>e.type==='shot').points.length,8);advance(g,.49);assert.equal(shoot(g),null);advance(g,.02);assert.ok(shoot(g));assert.equal(g.player.ammo,8);
 assert.equal(g.events.filter(e=>e.type==='shotgunPump').length,1);advance(g,.2);assert.equal(g.events.filter(e=>e.type==='shotgunPump').length,2);advance(g,.5);assert.equal(g.events.filter(e=>e.type==='shotgunPump').length,2);assert.equal(g.stats.shots,2);
 const held=practice({weapon:'shotgun'});advance(held,1.6,{shoot:true});assert.equal(held.stats.shots,4);assert.equal(held.player.ammo,4);
});

test('Aimed buckshot has a smaller pattern and reliably hits a centred close target',()=>{
 const pattern=ads=>{const g=practice({weapon:'shotgun'});shoot(g,{ads});const e=g.events.find(e=>e.type==='shot');return Math.max(...e.points.map(p=>Math.hypot(Math.atan2(p.x-e.origin.x,-(p.z-e.origin.z)),Math.atan2(p.y-e.origin.y,Math.hypot(p.x-e.origin.x,p.z-e.origin.z)))));};assert.ok(pattern(true)<pattern(false)*.65);
 for(let seed=1;seed<=12;seed++){const g=practice({weapon:'shotgun',seed}),e={...createGame({seed:1}).enemies[0],x:40,y:0,z:39,hp:1000,eye:1.62};g.enemies=[e];g.player.pitch=Math.atan2(.9-g.player.eye,6);shoot(g,{ads:true});assert.equal(1000-e.hp,160);}
});

test('A loaded shell can interrupt reloading promptly without duplicating ammunition',()=>{
 const g=practice({weapon:'shotgun'});g.player.ammo=0;g.player.reserve=4;assert.ok(reload(g));advance(g,.76);assert.equal(g.player.ammo,1);assert.equal(g.player.reserve,3);assert.equal(shoot(g),null);assert.equal(g.player.reload,0);advance(g,.09);assert.ok(shoot(g));assert.equal(g.player.ammo,0);advance(g,1);assert.equal(g.player.reserve,3);assert.equal(g.player.ammo,0);
});
