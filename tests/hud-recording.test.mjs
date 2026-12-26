import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {playDestination} from '../dist/lobby-navigation.js';
import {keyCode,DEFAULT_BINDS} from '../dist/input.js';

const game=readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');
const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
const css=readFileSync(new URL('../dist/style.css',import.meta.url),'utf8');

// Recording mode: ?hud=0 starts clean, U toggles in play, settings checkbox
// mirrors it. It is session-only — never written into saved settings, so a
// normal visit always gets its HUD back.
test('hud=0 boot param and U key drive one session-only toggle',()=>{
 assert.match(game,/let hudHidden=bootParams\.get\('hud'\)==='0'/);
 assert.match(game,/code==='KeyU'&&!Object\.values\(settings\.binds\)\.includes\('KeyU'\)/,
  'U must yield if the player rebound an action onto it');
 assert.ok(!Object.values(DEFAULT_BINDS).includes('KeyU'),'U is free by default');
 assert.equal(keyCode({code:'KeyU',key:'u'}),'KeyU');
 assert.equal(keyCode({key:'u'}),'KeyU','embedded-browser key fallback');
 assert.ok(!/settings\.hudHidden|hudHidden[^;]*saveSettings/.test(game),
  'recording mode must not persist into saved settings');
});

test('hidden HUD covers every readout but leaves menus outside #hud usable',()=>{
 assert.match(css,/body\.hud-hidden #hud,body\.hud-hidden #damage-direction\{opacity:0!important;visibility:hidden!important\}/);
 // Objective card, radio, ammo, health, timer, crosshair and scope overlay
 // all live inside the one #hud section the class hides.
 const hud=html.slice(html.indexOf('<section id="hud"'),html.indexOf('<div id="touch-hud"'));
 for(const id of ['objective','story-radio','ammo-panel','health','timer','crosshair','scope-overlay','toast','zone-prompt'])
  assert.ok(hud.includes(`id="${id}"`),id+' is inside #hud');
 // Pause/settings/map panels are siblings, so Esc and settings still work.
 const afterHud=html.slice(html.indexOf('<div id="touch-hud"'));
 for(const id of ['pause-panel','settings-panel','map-panel','story-panel'])
  assert.ok(afterHud.includes(`id="${id}"`),id+' stays outside #hud');
 assert.match(html,/id="hud-toggle"> Hide HUD for recording · U/,'settings checkbox present');
 assert.match(html,/<kbd>U<\/kbd> Hide HUD/,'controls strip teaches the key');
});

test('recording mode survives Play navigation to another map',()=>{
 const q=new URLSearchParams(playDestination('harbor','story',{hud:true}));
 assert.equal(q.get('hud'),'0');assert.equal(q.get('play'),'1');assert.equal(q.get('map'),'harbor');
 const plain=new URLSearchParams(playDestination('harbor','story'));
 assert.equal(plain.has('hud'),false,'normal links stay clean');
 assert.match(game,/hud:hudHidden/,'navigateToPlay forwards the state');
});

test('changed assets carry the 35.0 cache version everywhere they load',()=>{
 for(const asset of ['game.js','lobby.js','lobby-navigation.js','input.js','style.css'])
  assert.ok(html.includes(`./${asset}?v=35.0`),asset+' versioned in index');
 assert.match(game,/from '\.\/input\.js\?v=35\.0'/);
 assert.match(game,/from '\.\/lobby-navigation\.js\?v=35\.0'/);
 assert.match(game,/from '\.\/lobby\.js\?v=35\.0'/);
});
