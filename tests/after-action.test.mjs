import test from 'node:test';
import assert from 'node:assert/strict';
import {buildAfterActionReport} from '../dist/after-action.js';
test('after-action report calculates accuracy, objectives, grade and weapon leader',()=>{
 const report=buildAfterActionReport({mission:'North Dock Breach',map:'Dry Dock',difficulty:'standard',seconds:242,score:1850,
  shots:100,hits:62,kills:20,headshots:8,health:76,objectivesCompleted:3,objectivesTotal:3,missionTarget:20,
  damageTaken:54,distance:382.4,healed:35,barrelKills:2,
  weaponStats:{rifle:{shots:60,hits:39,damage:920,headHits:12},smg:{shots:40,hits:23,damage:510,headHits:4}}});
 assert.equal(report.accuracy,62);assert.equal(report.headshotRate,40);assert.equal(report.objectiveRate,100);
 assert.equal(report.damageDealt,1430);assert.equal(report.bestWeapon.name,'K-30');assert.equal(report.grade,'B');
 assert.equal(report.weapons.length,2);assert.equal(report.map,'Dry Dock');
});
test('after-action report stays finite when the player records no shots or objectives',()=>{
 const report=buildAfterActionReport({shots:0,hits:0,kills:0,headshots:0,health:0,objectivesTotal:0,objectivesCompleted:0,weaponStats:{}});
 assert.equal(report.accuracy,0);assert.equal(report.headshotRate,0);assert.equal(report.objectiveRate,100);
 assert.equal(report.damageDealt,0);assert.equal(report.bestWeapon,null);assert.equal(report.grade,'D');assert(report.notes.every(note=>typeof note==='string'));
});
test('weapon metrics clamp invalid counts and percentages to valid ranges',()=>{
 const report=buildAfterActionReport({shots:5,hits:99,kills:2,headshots:9,health:140,objectivesCompleted:7,objectivesTotal:2,
  weaponStats:{marksman:{shots:2,hits:10,damage:-5,headHits:100}}});
 assert.equal(report.hits,5);assert.equal(report.headshots,2);assert.equal(report.health,100);assert.equal(report.objectivesCompleted,2);
 assert.equal(report.weapons[0].hits,2);assert.equal(report.weapons[0].damage,0);assert.equal(report.weapons[0].headHits,2);
});

test('missed shots do not invent a best weapon',()=>{const report=buildAfterActionReport({shots:4,hits:0,kills:0,headshots:0,health:100,weaponStats:{rifle:{shots:4,hits:0,damage:0}}});assert.equal(report.bestWeapon,null);});
