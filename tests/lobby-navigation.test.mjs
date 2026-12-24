import test from 'node:test';
import assert from 'node:assert/strict';
import {mapDestination} from '../dist/lobby-navigation.js';
test('every map choice leads to a playable mode, including from story',()=>{
 for(const id of ['district','harbor','quarry','citadel']){
  for(const mode of ['frontline','campaign','story']){
   const q=new URLSearchParams(mapDestination(id,mode));assert.equal(q.get('map'),id);
   assert.equal(q.get('mode'),mode);
  }
 }
 const substationStory=new URLSearchParams(mapDestination('substation','story'));
 assert.equal(substationStory.get('map'),'district');assert.equal(substationStory.get('mode'),'story');
});
test('daily seed follows endless map changes without leaking into story or missions',()=>{
 assert.equal(new URLSearchParams(mapDestination('quarry','frontline',true)).get('challenge'),'daily');
 assert.equal(new URLSearchParams(mapDestination('district','story',true)).has('challenge'),false);
 assert.equal(new URLSearchParams(mapDestination('harbor','campaign',true)).has('challenge'),false);
 assert.equal(new URLSearchParams(mapDestination('citadel','invalid')).get('mode'),'frontline');
});

import {trainingDestination} from '../dist/lobby-navigation.js';
test('training navigation opens a real facility and preserves the selected return map',()=>{
 const range=new URLSearchParams(trainingDestination('range','quarry'));
 assert.equal(range.get('map'),'training');assert.equal(range.get('return'),'quarry');
 const combat=new URLSearchParams(trainingDestination('combat','citadel'));
 assert.equal(combat.get('map'),'combat');assert.equal(combat.get('return'),'citadel');
 const substation=new URLSearchParams(trainingDestination('range','substation'));assert.equal(substation.get('return'),'substation');
 const safe=new URLSearchParams(trainingDestination('range','not-a-map'));
 assert.equal(safe.get('return'),'district');
});

test('first-visit map links omit mode so the Story default survives navigation',()=>{
 const q=new URLSearchParams(mapDestination('harbor','story',false,true));
 assert.equal(q.get('map'),'harbor');assert.equal(q.has('mode'),false);
});
