import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FRAG,fragDamage} from '../dist/frag.js';
import {createGame,explodeFrag} from '../dist/engine.js';
test('Fragmentation damage has a lethal inner blast, useful falloff and a finite ten-metre edge',()=>{
 assert.equal(FRAG.peakDamage,260);assert.equal(fragDamage(0),260);assert.equal(fragDamage(2.75),260);assert.ok(fragDamage(5)>160);assert.ok(fragDamage(6)>100);assert.ok(fragDamage(8)>50);assert.equal(fragDamage(10),0);assert.equal(fragDamage(Infinity),0);assert.equal(fragDamage(NaN),0);let previous=260;for(let d=0;d<11;d+=.1){const damage=fragDamage(d);assert.ok(damage<=previous);previous=damage;}
});
test('A nearby frag kills heavy armour, damages distant opponents and does not reach outside its radius',()=>{
 const g=createGame({practice:true}),base=createGame().enemies[0];g.barrels=[];Object.assign(g.player,{x:20,z:45});g.enemies=[{...base,id:1,x:40,z:44,y:0,hp:200,role:'heavy'},{...base,id:2,x:40,z:38,y:0,hp:100},{...base,id:3,x:40,z:32,y:0,hp:100}];explodeFrag(g,{x:40,y:.2,z:43});assert.equal(g.enemies[0].hp,0);assert.equal(g.enemies[1].hp,0);assert.equal(g.enemies[2].hp,100);assert.equal(g.stats.kills,2);
});
test('Powerful frags still respect hard cover and are dangerous to their thrower at close range',()=>{
 const g=createGame({practice:true}),base=createGame().enemies[0];g.barrels=[];g.enemies=[{...base,id:1,x:-16,z:25.8,y:0,hp:100}];Object.assign(g.player,{x:-16,z:32,y:0});explodeFrag(g,{x:-16,y:.2,z:31});assert.equal(g.enemies[0].hp,100);assert.equal(g.player.hp,0);assert.equal(g.phase,'lost');const safe=createGame({practice:true});safe.barrels=[];Object.assign(safe.player,{x:40,z:45});explodeFrag(safe,{x:40,y:.2,z:34});assert.equal(safe.player.hp,100);
});
