import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import * as E from '../dist/engine.js';
import * as S from '../dist/story.js';
const advance=(g,seconds,input={})=>{for(let t=0;t<seconds-1e-8;t+=1/60)E.step(g,input,1/60);};
const checkpoint=(stage=0,difficulty='standard')=>({chapter:S.STORY_ID,stage,difficulty,seed:88,elapsed:50,stats:{kills:5,score:1234}});
const isolated=(stage=0)=>{const g=E.createGame({runMode:'story',storyCheckpoint:checkpoint(stage)});g.story.state='fighting';g.enemies=[];Object.assign(g.player,S.STORY_STAGES[stage]);return g;};
const control=(g,seconds,input={},sight=()=>true)=>{for(let t=0;t<seconds-1e-8;t+=.05)S.updateStory(g,input,.05,()=>false,()=>{},sight);};
test('Story countdown protects the player and cannot touch campaign counters',()=>{
 const g=E.createGame({runMode:'story',seed:12});assert.equal(g.story.stage,0);assert.equal(g.story.state,'countdown');assert.equal(g.enemies.length,0);assert.equal(E.shoot(g),null);assert.equal(E.throwFrag(g),false);E.damagePlayer(g,200,g.player);assert.equal(g.player.hp,100);advance(g,7);assert.equal(g.story.state,'fighting');assert.ok(g.enemies.length>0);assert.ok(g.enemies.every(e=>Math.hypot(e.x-g.player.x,e.z-g.player.z)>18));assert.equal(g.missionKills,0);assert.equal(g.results.length,0);assert.equal(g.events.some(e=>e.type==='missionStart'),false);
});
test('Terminals require sustained interaction, correct height and line of sight',()=>{
 const g=isolated();control(g,4);assert.equal(g.story.stage,0);control(g,1,{interact:true});assert.ok(g.objectives.progress>.9);control(g,.1,{shoot:true});assert.equal(g.objectives.progress,0);control(g,4,{interact:true},()=>false);assert.equal(g.story.stage,0);g.player.y=3;control(g,4,{interact:true});assert.equal(g.story.stage,0);g.player.y=0;control(g,3.1,{interact:true});assert.equal(g.story.stage,1);assert.equal(g.story.checkpoint.stage,1);assert.ok(g.events.some(e=>e.type==='storyRadio'&&e.line.includes('foundry')));
});
test('The foundry encounter needs the full finite counter-attack cleared AND a held uplink',()=>{
 const g=isolated(2);control(g,13);assert.equal(g.story.stage,2,'unspawned attackers cannot be skipped');g.missionSpawned=5;g.enemies=[{id:12,hp:100,x:-20,y:0,z:-34}];control(g,1);assert.equal(g.story.stage,2,'distant live attackers still count');g.enemies=[];control(g,.1);assert.equal(g.story.stage,3);assert.equal(E.objectiveGoal(g).kind,'extract');assert.equal(E.objectiveGoal(g).y,3.6);
 const contested=isolated(2);contested.enemies=[{id:4,hp:100,x:-34,y:0,z:-20}];control(contested,3);assert.equal(contested.objectives.progress,0);assert.equal(contested.objectives.contested,true);
});
test('North dock extraction needs three continuous seconds and ends exactly once',()=>{
 const g=isolated(3);control(g,2);g.player.x=30;control(g,.1);assert.equal(g.objectives.progress,0);g.player.x=0;control(g,3.1);assert.equal(g.story.result.reason,'extracted');assert.equal(S.finishStory(g),false);assert.equal(g.events.filter(e=>e.type==='storyComplete').length,1);assert.equal(g.results.length,0);assert.equal(g.missionKills,0);const time=g.time;advance(g,5,{forward:1});assert.equal(g.time,time);
});
test('Death freezes combat; a serialized checkpoint restores safe supplies and the right stage',()=>{
 const g=isolated(2);g.story.checkpoint=S.storyCheckpoint(g);const saved=JSON.parse(JSON.stringify(g.story.checkpoint));E.damagePlayer(g,200,g.player);assert.equal(g.phase,'storyComplete');assert.equal(g.story.result.reason,'defeated');assert.equal(g.events.some(e=>e.type==='lost'),false);const time=g.time;advance(g,10,{forward:1,shoot:true});assert.equal(g.time,time);
 const fresh=E.createGame({runMode:'story',storyCheckpoint:saved,weapon:'smg',extendedMags:true});assert.equal(fresh.story.stage,2);assert.equal(fresh.player.hp,100);assert.equal(fresh.player.medkits,3);assert.equal(fresh.player.ammo,50);assert.equal(fresh.stats.score,saved.stats.score);assert.equal(fresh.story.state,'countdown');assert.equal(fresh.enemies.length,0);
});
test('Invalid and wrong-difficulty saves fail closed; story data uses a separate storage key',()=>{
 assert.equal(S.cleanCheckpoint({...checkpoint(),stage:99}),null);assert.equal(S.cleanCheckpoint({...checkpoint(),elapsed:Infinity}),null);assert.equal(S.cleanCheckpoint({...checkpoint(),chapter:'other'}),null);const save=S.cleanStorySave({version:1,checkpoints:{standard:checkpoint(2)},completed:{recruit:{score:300,seconds:60,kills:10},standard:{score:NaN}}});assert.equal(save.checkpoints.standard.stage,2);assert.equal(save.completed.recruit.score,300);assert.equal(save.completed.standard,undefined);assert.equal(S.STORY_SAVE_KEY,'kinetic-black-signal-v1');assert.equal(E.createGame({runMode:'story',difficulty:'recruit',storyCheckpoint:checkpoint(2)}).story.stage,0);assert.equal(E.createGame().story,undefined);
});
test('The full chapter is playable with real navigation, aiming, damage, healing and extraction',()=>{
 for(const difficulty of ['recruit','standard','veteran']){const result=execFileSync(process.execPath,['scripts/verify-story.mjs',difficulty],{encoding:'utf8',timeout:60000});assert.match(result,/"result":"extracted"/);}
});
test('Chapter 02 (Dry Dock) has separate checkpoints and is playable end-to-end',()=>{
 assert.equal(S.STORY_ID_CH02,'black-signal-02');assert.equal(S.STORY_SAVE_KEY_CH02,'kinetic-black-signal-ch02-v1');
 const ch2=S.storyChapter('harbor');assert.equal(ch2.stages.length,4);
 const cp2=S.cleanCheckpoint({chapter:S.STORY_ID_CH02,stage:2,difficulty:'standard',elapsed:40,seed:99,stats:{kills:4}},S.STORY_ID_CH02);
 assert.equal(cp2.stage,2);assert.equal(S.cleanCheckpoint(cp2,S.STORY_ID),null);
 const result=execFileSync(process.execPath,['scripts/verify-story.mjs','standard','harbor'],{encoding:'utf8',timeout:60000});
 assert.match(result,/"map":"harbor".*"result":"extracted"/);
});
test('Chapter 03 (Redstone Quarry) has separate checkpoints and is playable end-to-end',()=>{
 assert.equal(S.STORY_ID_CH03,'black-signal-03');assert.equal(S.STORY_SAVE_KEY_CH03,'kinetic-black-signal-ch03-v1');
 const ch3=S.storyChapter('quarry');assert.equal(ch3.stages.length,4);
 const cp3=S.cleanCheckpoint({chapter:S.STORY_ID_CH03,stage:2,difficulty:'standard',elapsed:40,seed:99,stats:{kills:4}},S.STORY_ID_CH03);
 assert.equal(cp3.stage,2);assert.equal(S.cleanCheckpoint(cp3,S.STORY_ID_CH02),null);
 const result=execFileSync(process.execPath,['scripts/verify-story.mjs','standard','quarry'],{encoding:'utf8',timeout:60000});
 assert.match(result,/"map":"quarry".*"result":"extracted"/);
});
test('Chapter 04 (The Citadel) has separate checkpoints and is playable end-to-end',()=>{
 assert.equal(S.STORY_ID_CH04,'black-signal-04');assert.equal(S.STORY_SAVE_KEY_CH04,'kinetic-black-signal-ch04-v1');
 const ch4=S.storyChapter('citadel');assert.equal(ch4.stages.length,4);assert.equal(ch4.number,'04');assert.equal(ch4.name,'THE SIGNAL SOURCE');
 const cp4=S.cleanCheckpoint({chapter:S.STORY_ID_CH04,stage:2,difficulty:'standard',elapsed:60,seed:77,stats:{kills:6}},S.STORY_ID_CH04);
 assert.equal(cp4.stage,2);assert.equal(S.cleanCheckpoint(cp4,S.STORY_ID_CH03),null);
 const result=execFileSync(process.execPath,['scripts/verify-story.mjs','standard','citadel'],{encoding:'utf8',timeout:60000});
 assert.match(result,/\"map\":\"citadel\".*\"result\":\"extracted\"/);
});test('Chapter 01 stage 1 has a mid-route patrol so the walk to the relay is not quiet',()=>{
 const stage=S.STORY_STAGES[0];assert.equal(stage.wave,6);assert.equal(stage.roles.length,6);
 assert.ok(stage.entries.some(e=>e.z>0&&e.z<20),'patrol entry between spawn and terminal');
 assert.ok(stage.entries.every(e=>Math.hypot(e.x-stage.spawn.x,e.z-stage.spawn.z)>18),'no entry spawns on the player');
});
test('Extraction stages hold a reserve wave that triggers near the beacon, so the finish is not quiet',()=>{
 for(const chapter of Object.values(S.STORY_CHAPTERS)){
  const stage=chapter.stages[3];assert.equal(stage.kind,'extract');
  assert.equal(stage.reserve,3,`${chapter.number} reserve size`);
  assert.equal(stage.roles.length,stage.wave+stage.reserve,`${chapter.number} roles cover reserve`);
  const near=stage.entries.filter(e=>{const d=Math.hypot(e.x-stage.x,e.z-stage.z);return d>stage.radius&&d<=20;});
  assert.ok(near.length>=2,`${chapter.number} has reserve entries near but outside the beacon`);
 }
 // Behaviour: reserve does not spawn while the player is far, then triggers inside reserveAt.
 const g=isolated(3);let spawns=0;const spawn=()=>{spawns++;g.missionSpawned++;return true;};
 g.missionSpawned=4;g.player.x=-35;g.player.z=-20; // stage spawn, ~41m from beacon
 for(let t=0;t<3;t+=.05)S.updateStory(g,{},.05,spawn,()=>{},()=>true);
 assert.equal(g.story.reserveTriggered,false);assert.equal(spawns,0,'no reserve spawns before the approach');
 g.player.x=0;g.player.z=-20;g.player.y=0; // 22m from beacon, inside reserveAt
 for(let t=0;t<3&&g.missionSpawned<7;t+=.05)S.updateStory(g,{},.05,spawn,()=>{},()=>true);
 assert.equal(g.story.reserveTriggered,true);assert.equal(g.missionSpawned,7,'all three reserve enemies spawn');
 assert.ok(g.events.some(e=>e.type==='storyRadio'&&e.line.includes('Pickup is hot')));
});
