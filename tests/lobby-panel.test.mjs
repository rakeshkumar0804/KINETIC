import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {drawMapCard,mapCardBoxes,MAP_CARD_PALETTES} from '../dist/map-preview.js';
import {CITADEL} from '../dist/world-citadel.js';
import {SUBSTATION} from '../dist/world-substation.js';

test('map card palettes cover all five maps with distinct colours',()=>{
 assert.deepEqual(Object.keys(MAP_CARD_PALETTES).sort(),['citadel','district','harbor','quarry','substation']);
 const tops=Object.values(MAP_CARD_PALETTES).map(p=>p[2]);
 assert.equal(new Set(tops).size,5,'each map thumbnail needs its own top colour');
});

test('map card boxes include platforms and roofs, exclude perimeter walls',()=>{
 for(const layout of [CITADEL,SUBSTATION]){
  const boxes=mapCardBoxes(layout);
  assert.ok(boxes.length>10);
  assert.ok(boxes.some(b=>b.platform),'platform geometry must be drawn');
  assert.ok(!boxes.some(b=>b.w>=90||b.d>=90),'perimeter walls must not shrink the thumbnail');
 }
 assert.ok(mapCardBoxes(CITADEL).some(b=>b.roof),'citadel roofs must be drawn');
});

test('drawMapCard paints boxes and zone landmarks for sparse maps',()=>{
 for(const [layout,id] of [[CITADEL,'citadel'],[SUBSTATION,'substation']]){
  let fills=0;
  const ctx={createLinearGradient:()=>({addColorStop(){}}),beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){fills++;},fillRect(){fills++;},stroke(){},set fillStyle(v){},set strokeStyle(v){},set lineWidth(v){}};
  drawMapCard({width:420,height:230,getContext:()=>ctx},layout,{id});
  assert.ok(fills>mapCardBoxes(layout).length,'boxes plus ground and zone diamonds should paint');
 }
});

test('deploy panel is grouped into steps with current cache versions',()=>{
 const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
 assert.equal((html.match(/class="deploy-group/g)||[]).length,3);
 assert.match(html,/deploy-step">1</);
 assert.match(html,/deploy-step">2</);
 assert.match(html,/lobby\.css\?v=34\.0/);
 assert.match(html,/map-preview\.js\?v=34\.0/);
 assert.match(html,/game\.js\?v=34\.0/);
 const css=readFileSync(new URL('../dist/lobby.css',import.meta.url),'utf8');
 assert.match(css,/\.deploy-panel \.deploy-group\{/);
 assert.doesNotMatch(css,/^\.deploy-group\{/m,'group rules stay scoped to the deploy panel');
});
