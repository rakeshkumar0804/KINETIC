import test from 'node:test';
import assert from 'node:assert/strict';
import {mapDestination} from '../dist/lobby-navigation.js';
test('every map choice leads to a playable mode, including from story',()=>{
 for(const id of ['district','harbor','quarry','citadel']){
  for(const mode of ['frontline','campaign','story']){
   const q=new URLSearchParams(mapDestination(id,mode));assert.equal(q.get('map'),id);
   assert.equal(q.get('mode'),mode==='story'&&id!=='district'?'frontline':mode);
  }
 }
});
test('daily seed follows endless map changes without leaking into story or missions',()=>{
 assert.equal(new URLSearchParams(mapDestination('quarry','frontline',true)).get('challenge'),'daily');
 assert.equal(new URLSearchParams(mapDestination('district','story',true)).has('challenge'),false);
 assert.equal(new URLSearchParams(mapDestination('harbor','campaign',true)).has('challenge'),false);
 assert.equal(new URLSearchParams(mapDestination('citadel','invalid')).get('mode'),'frontline');
});
