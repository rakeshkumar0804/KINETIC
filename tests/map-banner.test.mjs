import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {drawMapBanner,bannerBoxes,MAP_BANNER_MOODS,MAP_CARD_PALETTES,shade} from '../dist/map-preview.js';
import * as district from '../dist/world-district.js';
import {HARBOR,QUARRY} from '../dist/world-expeditions.js';
import {CITADEL} from '../dist/world-citadel.js';
import {SUBSTATION} from '../dist/world-substation.js';

// Rakesh screenshots 2026-12-24 18:51 IST: District 09 banner was the real
// in-game view while Dry Dock/Redstone/Citadel/Substation previews were the
// small card thumbnail stretched across the banner — blurry and empty.
// Non-loaded maps must render a wide banner scene from layout data instead.
const LAYOUTS={district,harbor:HARBOR,quarry:QUARRY,citadel:CITADEL,substation:SUBSTATION};

function fakeCanvas(width=1600,height=560){
 const ops={fill:0,stroke:0,rect:0,colors:new Set()};
 const gradient=()=>({addColorStop(){}});
 const ctx={
  globalAlpha:1,fillStyle:'',strokeStyle:'',lineWidth:1,
  createLinearGradient:gradient,createRadialGradient:gradient,
  fillRect(){ops.rect++;ops.colors.add(String(ctx.fillStyle));},
  beginPath(){},moveTo(){},lineTo(){},closePath(){},arc(){},
  fill(){ops.fill++;ops.colors.add(String(ctx.fillStyle));},
  stroke(){ops.stroke++;ops.colors.add(String(ctx.strokeStyle));}
 };
 return {canvas:{width,height,getContext:()=>ctx},ops};
}

test('every map renders a rich banner scene from its layout',()=>{
 for(const [id,layout] of Object.entries(LAYOUTS)){
  const {canvas,ops}=fakeCanvas();
  const stats=drawMapBanner(canvas,layout,{id});
  assert.ok(stats.boxes>=25,`${id} structures drawn: ${stats.boxes}`);
  assert.equal(stats.zones,layout.ZONES.length,`${id} zone markers`);
  assert.ok(ops.fill>250,`${id} draw ops: ${ops.fill}`);
  assert.ok(ops.colors.size>25,`${id} distinct colours: ${ops.colors.size}`);
 }
});

test('banner moods and palettes are distinct per map',()=>{
 const skies=Object.values(MAP_BANNER_MOODS).map(m=>m.sky.join());
 assert.equal(new Set(skies).size,5);
 const accents=Object.values(MAP_CARD_PALETTES).map(p=>p[4]);
 assert.ok(new Set(accents).size>=3);
 for(const id of Object.keys(LAYOUTS))assert.ok(MAP_BANNER_MOODS[id],id+' mood');
});

test('banner boxes include perimeter, platforms and roofs',()=>{
 const citadel=bannerBoxes(CITADEL);
 assert.ok(citadel.some(b=>b.kind==='perimeter'));
 assert.ok(citadel.some(b=>b.kind==='platform'));
 const districtBoxes=bannerBoxes(district);
 assert.ok(districtBoxes.some(b=>b.kind==='roof'));
 // Painter order: back-to-front by x+z.
 for(let i=1;i<districtBoxes.length;i++)
  assert.ok(districtBoxes[i].x+districtBoxes[i].z>=districtBoxes[i-1].x+districtBoxes[i-1].z-1e-9);
});

test('shade accepts hex and rgb() colours',()=>{
 assert.match(shade('#808080',.5),/^rgb\(192,192,192\)$/);
 assert.match(shade('rgb(128,128,128)',-.5),/^rgb\(64,64,64\)$/);
});

test('lobby preview uses the banner renderer, not the stretched thumbnail',()=>{
 const lobby=readFileSync(new URL('../dist/lobby.js',import.meta.url),'utf8');
 assert.ok(lobby.includes('getMapPreview?.(sel.id)'),'lobby asks caller for banner');
 const game=readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');
 assert.ok(game.includes('drawMapBanner(c,MAP_LAYOUTS[id]'),'game renders banner from layout');
 assert.ok(game.includes('c.width=1600;c.height=560'),'banner at hero resolution');
 assert.ok(game.includes('bannerCache'),'rendered once per map, cached');
 assert.ok(!game.includes("querySelector('.selected canvas')"),'capture fallback no longer stretches thumbnail');
});
