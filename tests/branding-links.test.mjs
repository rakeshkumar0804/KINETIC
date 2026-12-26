import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const expedition=readFileSync(new URL('../dist/expedition-view.js',import.meta.url),'utf8');
const site=readFileSync(new URL('../dist/site/index.html',import.meta.url),'utf8');
const game=readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');
const level=readFileSync(new URL('../dist/level.js',import.meta.url),'utf8');
const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');

// The game was renamed KINETIC -> NBS; Dry Dock container labels still read
// "KNT / 1020". Player-visible text must carry the new name. Internal
// kinetic-* storage keys are deliberately untouched (saved progress).
test('container labels say NBS, not the old KNT',()=>{
 assert.ok(!expedition.includes('KNT'),'no KNT leftover in expedition-view');
 assert.match(expedition,/label\('NBS \/ '/,'containers labelled NBS / nnnn');
});

test('website scout link follows the selected map',()=>{
 // Every map entry carries the game map id the lobby link needs.
 for(const id of ['district','harbor','quarry','citadel','substation'])
  assert.ok(site.includes(`{id:"${id}", name:`),id+' in MAPS data');
 // Initial href matches the initially selected map (District 09).
 assert.match(site,/id="mapScout"[^>]*href="https:\/\/rakeshkumar0804\.github\.io\/NBS\/\?map=district&mode=frontline"/);
 // Tab switch rewrites the href from the same map entry as the other fields.
 assert.match(site,/mapScout\.href = "https:\/\/rakeshkumar0804\.github\.io\/NBS\/\?map=" \+ m\.id \+ "&mode=frontline";/);
});

test('changed game assets carry the 35.1 cache version everywhere they load',()=>{
 for(const asset of ['game.js','level.js','expedition-view.js'])
  assert.ok(html.includes(`./${asset}?v=35.1`),asset+' versioned in index');
 assert.match(game,/from '\.\/level\.js\?v=35\.1'/);
 assert.match(game,/from '\.\/expedition-view\.js\?v=35\.1'/);
 assert.match(level,/from '\.\/expedition-view\.js\?v=35\.1'/);
 assert.ok(!html.includes('expedition-view.js?v=34.8'),'no stale expedition version');
});
