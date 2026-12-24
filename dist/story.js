import {WEAPONS,configuredWeapon,DIFFICULTIES} from './operations.js?v=32.5';
import {floorHeight} from './world.js?v=31.6';
export const STORY_ID='black-signal-01';
export const STORY_SAVE_KEY='kinetic-black-signal-v1';
export const STORY_ID_CH02='black-signal-02';
export const STORY_SAVE_KEY_CH02='kinetic-black-signal-ch02-v1';
export const STORY_ID_CH03='black-signal-03';
export const STORY_SAVE_KEY_CH03='kinetic-black-signal-ch03-v1';
export const STORY_ID_CH04='black-signal-04';
export const STORY_SAVE_KEY_CH04='kinetic-black-signal-ch04-v1';
export const STORY_STAGES=Object.freeze([
 {name:'Trace the blackout',label:'Tap the relay terminal',kind:'intel',x:3,z:-8,y:0,radius:2.5,seconds:3,wave:6,roles:['rifleman','rusher','rifleman','marksman','rifleman','rusher'],spawn:{x:0,z:46,yaw:0},entries:[{x:0,z:24},{x:-6,z:12},{x:7,z:6},{x:11,z:-9},{x:-11,z:-8},{x:3,z:-8}],speaker:'CONTROL / MIRA',line:'Nine blocks went silent at 04:17. No evacuation signal. Get inside the relay and find out who pulled the plug.'},
 {name:'Follow the dead channel',label:'Recover the foundry recorder',kind:'intel',x:-35,z:-20,y:0,radius:2.5,seconds:3,wave:4,roles:['rifleman','rusher','rifleman','rifleman'],spawn:{x:3,z:-8,yaw:Math.PI/2},entries:[{x:-33,z:-17},{x:-23,z:-22},{x:-40,z:-29},{x:-20,z:-34}],speaker:'CONTROL / MIRA',line:'The relay was cut from inside. One recorder is still transmitting from the foundry. West entrance. Bring it back intact.'},
 {name:'The signal was bait',label:'Defend the recorder uplink',kind:'hold',x:-35,z:-20,y:0,radius:8,seconds:12,wave:5,roles:['rifleman','rusher','heavy','rusher','marksman'],spawn:{x:-35,z:-20,yaw:Math.PI},entries:[{x:-40,z:6},{x:-20,z:-34},{x:0,z:-24},{x:-40,z:-29},{x:-11,z:-8}],speaker:'CONTROL / MIRA',line:'Contact! They were waiting for that transmission. Hold the foundry and clear the counter-attack. Your southern pickup is compromised.'},
 {name:'Take the evidence north',label:'Reach the north dock pickup',kind:'extract',x:0,z:-42,y:3.6,radius:3.5,seconds:3,wave:4,reserve:3,reserveAt:30,roles:['rusher','rifleman','rusher','rifleman','rifleman','rusher','rifleman'],spawn:{x:-35,z:-20,yaw:0},entries:[{x:0,z:-41},{x:22,z:-24},{x:36,z:-32},{x:11,z:-9},{x:-12,z:-42},{x:12,z:-42},{x:0,z:-32}],speaker:'CONTROL / MIRA',line:'I have another way out. North loading dock, up either ramp. The recorder names a cargo vessel at Dry Dock. Get to the green beacon.'}
]);
export const STORY_STAGES_CH02=Object.freeze([
 {name:'Board the manifest',label:'Tap the container cut terminal',kind:'intel',x:-43,z:-13,y:0,radius:2.5,seconds:3,wave:4,roles:['rifleman','rusher','rifleman','marksman'],spawn:{x:-52,z:22,yaw:0},entries:[{x:-50,z:1},{x:-43,z:-13},{x:-29,z:-17},{x:-23,z:24}],speaker:'CONTROL / MIRA',line:'You made it to Dry Dock. The unlisted freighter docked two hours ago under blackout orders. Hit the container cut terminal and pull the berth manifest.'},
 {name:'Sweep the warehouse',label:'Recover the warehouse ledger',kind:'intel',x:9,z:23,y:0,radius:2.5,seconds:3,wave:4,roles:['rifleman','rusher','rifleman','rifleman'],spawn:{x:-43,z:-13,yaw:-Math.PI/2},entries:[{x:-23,z:24},{x:-8,z:23},{x:10,z:10},{x:29,z:17}],speaker:'CONTROL / MIRA',line:'Manifest is scrubbed, but the physical shipping ledger was logged inside the south warehouse. Move through the aisles and pull it.'},
 {name:'Hold the dry dock',label:'Defend the berth uplink',kind:'hold',x:20,z:-24,y:3.2,radius:8,seconds:12,wave:5,roles:['rifleman','rusher','heavy','rusher','marksman'],spawn:{x:9,z:10,yaw:Math.PI},entries:[{x:4,z:-25},{x:16,z:-11},{x:40,z:-10},{x:50,z:-11},{x:20,z:-24}],speaker:'CONTROL / MIRA',line:'That ledger names an inland convoy — and their dock security just tripped the alarm. Climb to the dry dock deck, transmit the logs, and hold off the response.'},
 {name:'Clear the east pier',label:'Reach the east pier extraction',kind:'extract',x:51,z:24,y:0,radius:3.5,seconds:3,wave:4,reserve:3,reserveAt:30,roles:['rusher','rifleman','rusher','rifleman','rifleman','rusher','rifleman'],spawn:{x:20,z:-24,yaw:-Math.PI/2},entries:[{x:51,z:18},{x:51,z:5},{x:40,z:23},{x:29,z:17},{x:45,z:17},{x:45,z:29},{x:51,z:12}],speaker:'CONTROL / MIRA',line:'Upload complete. Exfil boat is waiting at the east pier checkpoint. Drop off the gangway and get to the green flare.'}
]);
export const STORY_STAGES_CH03=Object.freeze([
 {name:'Cross the canyon',label:'Recover the stone arch relay',kind:'intel',x:26,z:27,y:0,radius:2.5,seconds:3,wave:4,roles:['rifleman','rusher','rifleman','marksman'],spawn:{x:-48,z:45,yaw:0},entries:[{x:-19,z:33},{x:24,z:44},{x:26,z:24},{x:44,z:22}],speaker:'CONTROL / MIRA',line:'Dry Dock pointed us here — Redstone Quarry. An inland relay under the stone arch is routing blackout orders. Push through the canyon bend and tap it.'},
 {name:'Cut the crusher feed',label:'Pull the cave station archive',kind:'intel',x:40,z:-35,y:0,radius:2.5,seconds:3,wave:4,roles:['rifleman','rusher','grenadier','rifleman'],spawn:{x:26,z:27,yaw:Math.PI},entries:[{x:39,z:7},{x:39,z:-23},{x:40,z:-35},{x:54,z:-22}],speaker:'CONTROL / MIRA',line:'The arch node only mirrors traffic. The live manifest server is buried in the northeast cave station. Watch for sappers along the crusher lane.'},
 {name:'Hold the high mesa',label:'Broadcast from high mesa',kind:'hold',x:-38,z:-23,y:5.4,radius:8,seconds:12,wave:5,roles:['rifleman','rusher','heavy','grenadier','marksman'],spawn:{x:-34,z:-54,yaw:0},entries:[{x:-31,z:-23},{x:-48,z:-8},{x:-18,z:-24},{x:-7,z:-40},{x:-32,z:2}],speaker:'CONTROL / MIRA',line:'The canyon walls block our satellite link. Climb the north ramp to the high mesa, start the broadcast, and hold off their heavy response.'},
 {name:'Exfil the drill camp',label:'Reach the drill camp extraction',kind:'extract',x:53,z:-43,y:0,radius:3.5,seconds:3,wave:4,reserve:3,reserveAt:30,roles:['rusher','rifleman','grenadier','rifleman','rifleman','rusher','grenadier'],spawn:{x:-38,z:-23,yaw:-Math.PI/2},entries:[{x:7,z:-31},{x:39,z:-23},{x:54,z:-22},{x:51,z:-44},{x:53,z:-34},{x:44,z:-35},{x:58,z:-43}],speaker:'CONTROL / MIRA',line:'Broadcast verified — the whole Black Signal network is exposed. Move east across the northern pass to the drill camp pickup.'}
]);
export const STORY_STAGES_CH04=Object.freeze([
 {name:'Breach the outer gate',label:'Tap the south checkpoint terminal',kind:'intel',x:0,z:40,y:0,radius:2.5,seconds:3,wave:4,roles:['rifleman','rusher','rifleman','marksman'],spawn:{x:0,z:44,yaw:Math.PI},entries:[{x:0,z:44},{x:-40,z:17},{x:12,z:24},{x:-12,z:24}],speaker:'CONTROL / MIRA',line:'The trail ends here. The Citadel is the Black Signal source — that command garrison has been routing every blackout order. Push through the south checkpoint and pull the access logs.'},
 {name:'Take the barracks relay',label:'Disable the barracks network node',kind:'intel',x:-40,z:5,y:0,radius:2.5,seconds:3,wave:5,roles:['rifleman','rusher','grenadier','rifleman','marksman'],spawn:{x:0,z:40,yaw:-Math.PI/2},entries:[{x:-25,z:20},{x:-40,z:17},{x:-40,z:5},{x:-25,z:-8}],speaker:'CONTROL / MIRA',line:'Access logs confirm it — the barracks network node is the live command relay. Move west along the outer wall and shut it down. Watch for grenadiers on the ramp.'},
 {name:'Hold the fort court',label:'Broadcast the final evidence',kind:'hold',x:-9,z:-16,y:3,radius:8,seconds:14,wave:5,roles:['rifleman','heavy','grenadier','rusher','marksman'],spawn:{x:-40,z:5,yaw:0},entries:[{x:0,z:-14},{x:-25,z:-8},{x:10,z:-30},{x:-25,z:-43},{x:10,z:-12}],speaker:'CONTROL / MIRA',line:'Evidence is solid. I need you on the fort court elevation — start the final broadcast up there and hold off the counter-push. They will throw everything they have.'},
 {name:'Exit through the south gate',label:'Reach the south gate extraction',kind:'extract',x:0,z:44,y:0,radius:3.5,seconds:3,wave:4,reserve:3,reserveAt:30,roles:['rusher','rifleman','rusher','grenadier','rifleman','rusher','rifleman'],spawn:{x:-9,z:-16,yaw:0},entries:[{x:0,z:14},{x:12,z:24},{x:-12,z:24},{x:0,z:44},{x:8,z:44},{x:-8,z:44},{x:0,z:32}],speaker:'CONTROL / MIRA',line:'Broadcast confirmed. Black Signal is dismantled. Get out the way you came in — south gate, green flare. We have the full picture. You are done.'}
]);
export const STORY_CHAPTERS=Object.freeze({
 district:{id:STORY_ID,number:'01',name:'DEAD AIR',mapName:'DISTRICT 09',saveKey:STORY_SAVE_KEY,stages:STORY_STAGES,hint:'Use the furnace as cover. Clear every attacker, then finish the uplink. Smoke buys you time to heal.',completeEyebrow:'BLACK SIGNAL / CHAPTER 01 COMPLETE',completeTitle:'The blackout was a cover.',completeCopy:'The recorder links District 09 to an unlisted cargo vessel. Someone used the blackout to move a shipment — and they knew you were coming.',route:[['Trace','Enter the relay'],['Recover','Find the recorder'],['Defend','Survive the response'],['Extract','Get out with the intel']]},
 harbor:{id:STORY_ID_CH02,number:'02',name:'UNLISTED CARGO',mapName:'DRY DOCK',saveKey:STORY_SAVE_KEY_CH02,stages:STORY_STAGES_CH02,hint:'Use the cargo containers for cover. Clear the dock security, then finish the berth uplink. Smoke buys you time to heal.',completeEyebrow:'BLACK SIGNAL / CHAPTER 02 COMPLETE',completeTitle:'The manifest is out.',completeCopy:'The shipping logs point inland toward Redstone Quarry — and someone inside Control knew the freighter was coming.',route:[['Manifest','Tap the container cut'],['Ledger','Sweep the warehouse'],['Uplink','Hold the dry dock'],['Exfil','Clear the east pier']]},
 quarry:{id:STORY_ID_CH03,number:'03',name:'DUSTLINE',mapName:'REDSTONE QUARRY',saveKey:STORY_SAVE_KEY_CH03,stages:STORY_STAGES_CH03,hint:'Use the mesa rocks for cover. Clear the response, then finish the satellite broadcast. Smoke buys you time to heal.',completeEyebrow:'BLACK SIGNAL / CHAPTER 03 COMPLETE',completeTitle:'The network is exposed.',completeCopy:'With the quarry relay broadcast complete, Control has the full Black Signal trail — leading straight to the Citadel.',route:[['Arch','Tap the stone arch'],['Cave','Pull the cave archive'],['Mesa','Hold the high mesa'],['Exfil','Reach drill camp']]},
 citadel:{id:STORY_ID_CH04,number:'04',name:'THE SIGNAL SOURCE',mapName:'THE CITADEL',saveKey:STORY_SAVE_KEY_CH04,stages:STORY_STAGES_CH04,hint:'Use the fort walls for cover. Hold the broadcast until the full counter-push is cleared. Smoke buys you time to heal.',completeEyebrow:'BLACK SIGNAL / CHAPTER 04 COMPLETE',completeTitle:'Black Signal is dismantled.',completeCopy:'The garrison commanded every blackout, every convoy, every dead channel. The Citadel is silent. The city can breathe again.',route:[['Gate','Breach the south checkpoint'],['Barracks','Disable the relay node'],['Broadcast','Hold the fort court'],['Exfil','Exit through the south gate']]}
});
export const storyChapter=mapId=>STORY_CHAPTERS[mapId]||null;
export const STORY_ORDER=['district','harbor','quarry','citadel'];
// A chapter counts as cleared when it was completed on ANY difficulty;
// clearing it unlocks the next chapter. Chapter 01 is always open.
export function storyChapterCompleted(save,mapId){
 const chapter=STORY_CHAPTERS[mapId];if(!chapter)return false;
 return Object.keys(cleanStorySave(save,chapter.id).completed).length>0;
}
// saves: {district:rawSave,harbor:rawSave,...}. Returns null for maps with
// no story chapter (Substation).
export function storyChapterAccess(mapId,saves={}){
 const index=STORY_ORDER.indexOf(mapId);if(index<0)return null;
 const previous=index?STORY_ORDER[index-1]:null;
 const locked=!!previous&&!storyChapterCompleted(saves[previous],previous);
 return{mapId,chapter:STORY_CHAPTERS[mapId],locked,clearFirst:locked?STORY_CHAPTERS[previous].number:null,completed:storyChapterCompleted(saves[mapId],mapId)};
}
const statKeys=['kills','headshots','shots','hits','damage','score','distance','healed','medkitsUsed','barrelKills'];
const finite=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=1e9;
export function cleanCheckpoint(value,chapterId=STORY_ID){
 const stages=chapterId===STORY_ID_CH04?STORY_STAGES_CH04:chapterId===STORY_ID_CH03?STORY_STAGES_CH03:chapterId===STORY_ID_CH02?STORY_STAGES_CH02:STORY_STAGES;
 if(!value||value.chapter!==chapterId||!Number.isInteger(value.stage)||value.stage<0||value.stage>=stages.length||!Object.hasOwn(DIFFICULTIES,value.difficulty)||!finite(value.elapsed)||!Number.isInteger(value.seed)||value.seed<0||value.seed>4294967295)return null;
 return{chapter:chapterId,stage:value.stage,difficulty:value.difficulty,elapsed:value.elapsed,seed:value.seed,stats:Object.fromEntries(statKeys.map(k=>[k,finite(value.stats?.[k])?value.stats[k]:0]))};
}
export function cleanStorySave(value,chapterId=STORY_ID){
 const out={version:1,checkpoints:{},completed:{}};if(value?.version!==1)return out;
 for(const difficulty of Object.keys(DIFFICULTIES)){const checkpoint=cleanCheckpoint(value.checkpoints?.[difficulty],chapterId);if(checkpoint?.difficulty===difficulty)out.checkpoints[difficulty]=checkpoint;const r=value.completed?.[difficulty];if(r&&finite(r.score)&&finite(r.seconds)&&finite(r.kills))out.completed[difficulty]={score:r.score,seconds:r.seconds,kills:r.kills};}return out;
}
export function storyCheckpoint(g){const s=g.story;return cleanCheckpoint({chapter:s.chapterId||STORY_ID,stage:s.stage,difficulty:g.difficulty,elapsed:s.elapsed,seed:g.seed,stats:g.stats},s.chapterId||STORY_ID);}
export function storyGoal(g){const s=g.story;if(!s||s.result)return null;const stages=(storyChapter(s.mapId||'district')||STORY_CHAPTERS.district).stages;return{...stages[s.stage],stage:s.stage===3?'extract':'field',number:s.stage+1};}
function radio(g,speaker,line){g.events.push({type:'storyRadio',speaker,line});}
function enterStage(g,index,restoring=false){
 const s=g.story,stages=(storyChapter(s.mapId||'district')||STORY_CHAPTERS.district).stages,t=stages[index];s.stage=index;s.stageTime=0;s.reinforce=index===2?3.5:.6;s.hintSent=false;s.hold=0;s.reserveTriggered=false;
 g.missionSpawned=0;Object.assign(g.objectives,{index,progress:0,extractionTime:0,extracted:false,contested:false,engaged:false,stage:index===3?'extract':'field'});
 s.plan={name:t.name,target:t.wave,cap:g.difficulty==='recruit'?3:g.difficulty==='veteran'?5:4,roles:t.roles,focus:{x:t.x,z:t.z},spawn:t.spawn,tasks:stages.slice(0,3),extraction:stages[3],threat:index+1};
 for(const e of g.enemies){if(e.hp<=0)continue;e.searchGoal={x:t.x,z:t.z};e.patrolRoute=[{x:t.x,z:t.z}];e.pathTimer=0;}
 // Checkpoints are authored safe restart positions, not arbitrary combat snapshots.
 s.checkpoint=storyCheckpoint(g);g.events.push({type:'storyCheckpoint',checkpoint:s.checkpoint,restoring});radio(g,t.speaker,t.line);
}
export function startStory(g,checkpoint=null){
 const chapter=storyChapter(g.mapId);if(!chapter)return false;const cp=cleanCheckpoint(checkpoint,chapter.id),saved=cp?.difficulty===g.difficulty?cp:null;
 g.practice=false;g.phase='active';g.missionIndex=0;g.missionKills=0;g.missionTime=0;g.results=[];g.events=[];g.enemies=[];g.pickups=[];g.grenades=[];g.smokes=[];g.nextAttackAt=g.time+4;
 g.story={chapterId:chapter.id,mapId:g.mapId,stage:0,state:'countdown',timer:3,elapsed:saved?.elapsed||0,stageTime:0,result:null,checkpoint:null,plan:null};
 g.seed=saved?.seed??g.seed;g.time=saved?.elapsed||0;for(const key of statKeys)g.stats[key]=saved?.stats[key]||0;
 const spawn=chapter.stages[saved?.stage||0].spawn;Object.assign(g.player,{...spawn,y:floorHeight(spawn.x,spawn.z),pitch:0,hp:100,medkits:3,frags:2,smokes:2});
 for(const base of WEAPONS){const w=configuredWeapon(base.id,g.player.extendedMags);g.player.inventory[w.id]={ammo:w.magazine,reserve:w.maxReserve};}
 for(const s of g.supplies){s.used=false;s.cooldown=0;}
 enterStage(g,saved?.stage||0,!!saved);return true;
}
export function finishStory(g,reason='extracted'){
 const s=g.story;if(!s||s.result)return false;s.state='complete';g.phase='storyComplete';
 Object.assign(g.player,{vx:0,vz:0,healing:0,reload:0,lean:0,peek:0,dash:0});g.triggerHeld=g.triggerQueued=false;
 if(reason==='extracted')g.stats.score+=1000;
 s.result={reason,difficulty:g.difficulty,seconds:s.elapsed,kills:g.stats.kills,score:g.stats.score,stage:s.stage};g.events.push({type:'storyComplete',result:s.result});return true;
}
export function updateStory(g,input,dt,spawn,updateEnemies,sight){
 const s=g.story;if(!s||s.result||g.phase!=='active')return;
 if(s.state==='countdown'){s.timer=Math.max(0,s.timer-dt);if(s.timer>0)return;s.state='fighting';g.nextAttackAt=g.time+1;return;}
 s.elapsed+=dt;s.stageTime+=dt;updateEnemies(g,dt);if(s.result)return;
 const chapter=storyChapter(s.mapId||'district')||STORY_CHAPTERS.district,t=chapter.stages[s.stage],p=g.player,o=g.objectives;
 g.enemies=g.enemies.filter(e=>e.hp>0||e.deadFor<4);g.pickups=g.pickups.filter(p=>p.active).slice(-24);
 const alive=g.enemies.filter(e=>e.hp>0).length;
 if(t.reserve&&!s.reserveTriggered&&Math.hypot(p.x-t.x,p.z-t.z)<=t.reserveAt){s.reserveTriggered=true;radio(g,'CONTROL / MIRA','Pickup is hot — hostiles closing on the beacon. Hold your ground or move fast.');}
 const waveTotal=t.wave+(s.reserveTriggered?t.reserve||0:0);
 s.reinforce-=dt;if(s.reinforce<=0&&alive<s.plan.cap&&g.missionSpawned<waveTotal)s.reinforce=spawn(g,s.stageTime<2)?1.4:.7;
 const center={x:t.x,y:t.y+.9,z:t.z},inside=Math.hypot(p.x-t.x,p.z-t.z)<=t.radius&&Math.abs(p.y-t.y)<1.2&&sight({x:p.x,y:p.y+p.eye,z:p.z},center);
 o.contested=t.kind==='hold'&&g.enemies.some(e=>e.hp>0&&Math.hypot(e.x-t.x,e.z-t.z)<t.radius+1&&Math.abs(e.y-t.y)<1.5&&sight(center,{x:e.x,y:e.y+1,z:e.z}));
 o.engaged=inside&&!o.contested;
 if(t.kind==='intel')o.engaged&&=!!input.interact&&!input.shoot&&!input.sprint&&!input.jump&&!p.healing&&!p.reload&&p.switching<=0&&p.throwCooldown<=0&&p.dash<=0&&p.damageAgo>.2;
 if(t.kind==='hold'){if(o.engaged)o.progress=Math.min(t.seconds,o.progress+dt);}else o.progress=o.engaged?o.progress+dt:0;
 if(t.kind==='extract')o.extractionTime=o.progress;
 if(s.stage===2&&!s.hintSent&&s.stageTime>16){s.hintSent=true;radio(g,'CONTROL / MIRA',chapter.hint);}
 const cleared=t.kind!=='hold'||g.missionSpawned>=t.wave&&!g.enemies.some(e=>e.hp>0);
 if(o.progress+1e-8<t.seconds||!cleared)return;
 g.stats.score+=250;
 if(s.stage===3){o.extracted=true;finishStory(g);return;}
 // Supplies are an explicit checkpoint reward; weapon magazines still need reloading.
 p.medkits=Math.min(3,p.medkits+1);p.frags=Math.min(2,p.frags+1);p.smokes=Math.min(2,p.smokes+1);for(const base of WEAPONS){const w=configuredWeapon(base.id,p.extendedMags),a=p.inventory[w.id];a.reserve=Math.min(w.maxReserve,a.reserve+w.magazine*2);}
 enterStage(g,s.stage+1);
}
