import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {drawMapCard,mapCardBoxes,MAP_CARD_PALETTES} from '../dist/map-preview.js';
import {resolveInitialMode,LOBBY_MODE_KEY} from '../dist/frontline-ui.js';
import {bannerLine} from '../dist/lobby.js';
import {MAPS} from '../dist/map-catalog.js';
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

test('deploy panel is grouped without step numbers, current cache versions',()=>{
 const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
 assert.equal((html.match(/class="deploy-group/g)||[]).length,3);
 assert.doesNotMatch(html,/deploy-step/,'incomplete step numbers removed');
 assert.match(html,/lobby\.css\?v=34\.1/);
 assert.match(html,/map-preview\.js\?v=34\.0/);
 assert.match(html,/game\.js\?v=34\.5/);
 assert.match(html,/lobby\.js\?v=34\.2/);
 assert.match(html,/frontline-ui\.js\?v=34\.5/);
 const css=readFileSync(new URL('../dist/lobby.css',import.meta.url),'utf8');
 assert.match(css,/\.deploy-panel \.deploy-group\{/);
 assert.doesNotMatch(css,/^\.deploy-group\{/m,'group rules stay scoped to the deploy panel');
 assert.doesNotMatch(css,/deploy-step/,'step number styles removed with the numbers');
});

test('first visit defaults to Story with START HERE, choice is remembered',()=>{
 assert.deepEqual(resolveInitialMode({mapId:'district',returning:false}),{mode:'story',startHere:true});
 // Substation has no story chapter: Endless default, tag still guides to Story.
 assert.deepEqual(resolveInitialMode({mapId:'substation',returning:false}),{mode:'frontline',startHere:true});
 // Returning players keep the old Endless default and see no tag.
 assert.deepEqual(resolveInitialMode({mapId:'district',returning:true}),{mode:'frontline',startHere:false});
 // Remembered choice wins over both defaults.
 assert.deepEqual(resolveInitialMode({mapId:'district',savedMode:'campaign',returning:false}),{mode:'campaign',startHere:false});
 assert.deepEqual(resolveInitialMode({mapId:'district',savedMode:'frontline',returning:false}),{mode:'frontline',startHere:false});
 assert.deepEqual(resolveInitialMode({mapId:'harbor',savedMode:'story',returning:true}),{mode:'story',startHere:false});
 // Saved Story on a non-story map falls back safely.
 assert.deepEqual(resolveInitialMode({mapId:'substation',savedMode:'story',returning:true}),{mode:'frontline',startHere:false});
 assert.equal(LOBBY_MODE_KEY,'kinetic-lobby-mode-v1','kinetic- prefix keeps save export/import working');
 const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
 assert.match(html,/id="mode-story-tag" class="start-here" hidden>START HERE</);
 const ui=readFileSync(new URL('../dist/frontline-ui.js',import.meta.url),'utf8');
 assert.match(ui,/localStorage\.setItem\(LOBBY_MODE_KEY,selectedMode\)/,'explicit choice persists');
 const game=readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');
 assert.match(game,/frontlineUI\.rememberMode\(\)/,'playing persists the mode too');
});

test('explicit ?mode= link wins over first-visit and saved defaults',()=>{
 assert.deepEqual(resolveInitialMode({requestedMode:'frontline',mapId:'district',returning:false}),{mode:'frontline',startHere:false});
 assert.deepEqual(resolveInitialMode({requestedMode:'campaign',mapId:'district',savedMode:'story',returning:false}),{mode:'campaign',startHere:false});
 assert.deepEqual(resolveInitialMode({requestedMode:'story',mapId:'district',savedMode:'frontline',returning:true}),{mode:'story',startHere:false});
 // Invalid/story-on-substation params fall through to saved/default logic.
 assert.deepEqual(resolveInitialMode({requestedMode:'story',mapId:'substation',returning:false}),{mode:'frontline',startHere:true});
 assert.deepEqual(resolveInitialMode({requestedMode:'bogus',mapId:'district',returning:false}),{mode:'story',startHere:true});
});

test('banner line matches the selected mode on every map',()=>{
 for(const map of MAPS){
  assert.equal(bannerLine(map,'story'),map.route,map.id+' story keeps its route line');
  assert.match(bannerLine(map,'frontline'),/hold zones/);
  assert.doesNotMatch(bannerLine(map,'frontline'),/sabotage|extract/);
  assert.match(bannerLine(map,'campaign'),/Eight operations/);
 }
});

test('small grey lobby text is brighter and larger, scoped to the lobby',()=>{
 const css=readFileSync(new URL('../dist/lobby.css',import.meta.url),'utf8');
 assert.match(css,/#lobby-map-slot \.map-choice small\{font-size:10px;color:#b9cdd8/);
 assert.match(css,/\.lobby-shell \.lobby-footer\{font-size:12px;color:#a9bfcc\}/);
 assert.match(css,/\.lobby-shell \.lobby-footer>span:last-child\{font-size:11px/);
 assert.match(css,/\.deploy-panel \.game-mode-switch \.start-here\{/);
});

test('self-written mode param never overrides first-visit Story default',()=>{
 const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
 // Arrival mode is captured by the inline boot script, before the module.
 assert.match(html,/arrivalMode:new URLSearchParams\(location\.search\)\.get\('mode'\)/);
 assert.ok(html.indexOf('arrivalMode')<html.indexOf('game.js?v=34.5'),'arrival captured before engine module');
 const ui=readFileSync(new URL('../dist/frontline-ui.js',import.meta.url),'utf8');
 assert.match(ui,/boot&&'arrivalMode' in boot\?boot\.arrivalMode/,'explicit link means arrival param only');
 // While START HERE is showing, menu() must not write a mode param that a
 // reload would read back as an explicit Endless/Story link.
 assert.match(ui,/if\(startHere\)url\.searchParams\.delete\('mode'\)/);
 assert.match(ui,/if\(startHere\)u\.searchParams\.delete\('mode'\)/,'map links keep first-visit state too');
 // Exact reported case: plain arrival, no saved data -> Story + tag.
 assert.deepEqual(resolveInitialMode({requestedMode:null,mapId:'district',returning:false}),{mode:'story',startHere:true});
 // Genuine shared link still wins.
 assert.deepEqual(resolveInitialMode({requestedMode:'frontline',mapId:'district',returning:false}),{mode:'frontline',startHere:false});
});

test('initial mode debug reason is exposed for fresh-browser verification',()=>{
 const ui=readFileSync(new URL('../dist/frontline-ui.js',import.meta.url),'utf8');
 assert.match(ui,/window\.__nbsInitialMode=/);
 assert.match(ui,/reason:.*first visit|first visit/);
 assert.match(ui,/console\.info\('\[NBS\] initial mode'/);
});
