import {createArmoryPreview} from './armory-preview.js?v=33.6';
import {mapDestination,trainingDestination,STORY_MAPS} from './lobby-navigation.js?v=35.0';
import {MAPS,progressStorageKey} from './map-catalog.js?v=31.6';
import {STORY_CHAPTERS,STORY_ORDER,storyChapterAccess,cleanStorySave} from './story.js?v=34.9';
const $=id=>document.getElementById(id);
// Banner line follows the selected mode so it never describes story flow
// while Endless/Missions is selected.
export function bannerLine(map,runMode){
 if(map.training||map.combatTraining)return map.route||map.description;
 if(runMode==='story')return map.route||map.description;
 if(runMode==='campaign')return 'Eight operations → clear objectives → earn your exit';
 return 'Survive → hold zones → bank your score';
}
const CHAPTER_LABEL={district:['CHAPTER 01','Dead Air'],harbor:['CHAPTER 02','Unlisted Cargo'],quarry:['CHAPTER 03','Dustline'],citadel:['CHAPTER 04','The Signal Source']};
export function createLobbyUI({map,settings,getRunMode,getStartHere,sound,onWeaponSelect,onMapSelect,getMapPreview}){
 let pane=null,returnFocus=null,preview=null;
 // The loaded map (world/engine) is fixed at boot. Card clicks only change
 // this selection in place: no reload, no title flash. Play on a different
 // map navigates once, straight into the run. In Story the picked map IS
 // the chapter you play (locked until the previous chapter is cleared);
 // Substation has no chapter, so its button plays Endless there.
 let selectedMapId=map.id;
 const selectedMap=()=>MAPS.find(m=>m.id===selectedMapId)||map;
 const freshSim=new URLSearchParams(location.search).get('fresh')==='1';
 const move=(id,slot)=>$(slot).append($(id));
 move('game-mode-switch','lobby-mode-slot');move('start','lobby-start-slot');move('map-options','lobby-map-slot');
 $('lobby-difficulty-slot').append(document.querySelector('.difficulty-row'));move('survival-note','lobby-difficulty-slot');
 move('loadout-options','lobby-weapons-slot');$('lobby-magazine-slot').append(document.querySelector('.magazine-row'));
 move('lobby-loadout','lobby-armory-slot');$('lobby-loadout').open=true;
 $('lobby-run-slot').append(document.querySelector('.frontline-run-choice'));move('training-menu-options','lobby-drill-slot');
 for(const id of ['story-board','campaign-board','training-menu','combat-training-menu'])move(id,'lobby-deployment-pane');
 move('training-link','lobby-range-slot');move('practice','lobby-explore-slot');move('foundry-tour','lobby-explore-slot');
 $('training-link').querySelector('span').textContent='Target range';$('training-link').querySelector('small').textContent='Aim, recoil & grenade drills';
 move('opening-replay','lobby-replay-slot');move('controls-button','lobby-guide-slot');
 $('controls-button').textContent='CONTROLS';$('opening-replay').textContent='Replay intro ▷';
 $('lobby-map-name').textContent=map.name;$('lobby-map-description').textContent=map.route||map.description;
 $('lobby-map-tag').textContent=map.training?'TARGET RANGE':map.combatTraining?'COMBAT TRAINING':map.tag;
 const close=(restore=true)=>{
  if(!pane)return;pane=null;$('lobby-drawer').hidden=true;$('lobby-shell').inert=false;$('masthead').inert=false;
  $('lobby-armory').setAttribute('aria-expanded','false');$('lobby-training').setAttribute('aria-expanded','false');
  if(restore&&returnFocus?.isConnected&&!returnFocus.closest('[hidden]'))returnFocus.focus();
 };
 const open=which=>{
  returnFocus=document.activeElement;pane=which;sound.start();sound.sound('weapon');
  $('lobby-drawer').hidden=false;$('lobby-shell').inert=true;$('masthead').inert=true;
  for(const name of ['armory','training','deployment'])$('lobby-'+name+'-pane').hidden=name!==which;
  const titles={armory:'Weapon details',training:'Training',deployment:map.training?'Target range':map.combatTraining?'Combat academy':getRunMode()==='story'?'Black Signal':getRunMode()==='frontline'?'Endless: rules & records':'Mission briefing'};
  $('lobby-drawer-title').textContent=titles[which];$('lobby-drawer-eyebrow').textContent='NBS / '+map.name.toUpperCase();
  $('lobby-drawer-summary').textContent=which==='armory'?'Choose your weapon in the lobby. Switch with 1–6 in a match.':which==='training'?'Choose a dedicated aim range, live-fire arena or free-roam route.':'Your progress is saved on this browser.';
  $('lobby-armory').setAttribute('aria-expanded',String(which==='armory'));$('lobby-training').setAttribute('aria-expanded',String(which==='training'));
  $('lobby-drawer-close').focus();$('lobby-drawer').querySelector('.drawer-scroll').scrollTop=0;
  if(which==='armory'){preview??=createArmoryPreview($('lobby-weapon-canvas'));preview.show(settings.weapon,settings.extendedMags);}
 };
 $('lobby-armory').onclick=()=>open('armory');$('lobby-loadout-shortcut').onclick=()=>open('armory');
 for(const button of $('armory-weapon-options').querySelectorAll('button[data-weapon]'))button.onclick=()=>onWeaponSelect?.(button.dataset.weapon);
 $('lobby-training').onclick=()=>open('training');
 $('lobby-configure').onclick=()=>open('deployment');$('lobby-play').onclick=()=>{close();$('start').focus();};
 $('lobby-mission-select').onchange=e=>$('mission-list').querySelector('[data-mission="'+e.target.value+'"]')?.click();
 for(const id of ['lobby-drawer-close','lobby-drawer-backdrop','lobby-drawer-done'])$(id).onclick=()=>close();
 $('lobby-drawer').addEventListener('keydown',e=>{
  if(e.key!=='Tab')return;
  const items=[...$('lobby-drawer').querySelectorAll('button:not([disabled]),a[href],select,input,summary')].filter(el=>el.tabIndex>=0&&el.getClientRects().length),first=items[0],last=items.at(-1);
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
 });
 $('training-menu-options').addEventListener('click',()=>render());
 // Map cards are real links (shareable, middle-click works) but a plain
 // click selects in place. Training worlds keep navigation: leaving the
 // range for a battlefield is a different world, not a selection change.
 $('map-options').addEventListener('click',e=>{
  if(map.training||map.combatTraining)return;
  if(e.defaultPrevented||e.button>0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  const link=e.target.closest?.('a.map-choice');if(!link)return;
  const id=link.dataset.map||new URL(link.href).searchParams.get('map');
  if(!MAPS.some(m=>m.id===id))return;
  e.preventDefault();
  selectMap(id);
 });
 function selectMap(id){
  if(!MAPS.some(m=>m.id===id))return;
  selectedMapId=id;
  const url=new URL(location.href);
  url.searchParams.set('map',id);
  url.searchParams.delete('play');url.searchParams.delete('practice');url.searchParams.delete('lobby');
  if(getStartHere?.())url.searchParams.delete('mode');else url.searchParams.set('mode',getRunMode());
  history.replaceState(null,'',url);
  sound.sound?.('weapon');
  onMapSelect?.(id);
  render();
 }
 function clearedCount(mapId){
  if(freshSim)return 0;
  try{
   const progress=JSON.parse(localStorage.getItem(progressStorageKey(mapId))||'null');
   return Object.keys(progress?.completed?.[settings.difficulty]||{}).length;
  }catch{return 0;}
 }
 function storySaves(){
  if(freshSim)return {};
  const saves={};
  for(const id of STORY_ORDER){try{saves[id]=JSON.parse(localStorage.getItem(STORY_CHAPTERS[id].saveKey)||'null');}catch{saves[id]=null;}}
  return saves;
 }
 // Banner image + name/tag/description/badge swap together, only once the
 // new image is decoded — never new text over the previous map's picture.
 let bannerToken=0;
 function setBanner({src,alt,badge,name,tag,description}){
  const hero=$('lobby-map-preview'),badgeEl=document.querySelector('.map-hero-badge'),token=++bannerToken;
  const apply=()=>{
   if(token!==bannerToken)return;
   if(src){hero.src=src;hero.alt=alt||'';hero.hidden=false;}else hero.hidden=true;
   if(badgeEl&&badge)badgeEl.textContent=badge;
   $('lobby-map-name').textContent=name;$('lobby-map-tag').textContent=tag;$('lobby-map-description').textContent=description;
  };
  if(src&&typeof Image!=='undefined'&&hero.src!==src){
   const probe=new Image();
   probe.onload=apply;probe.onerror=apply;probe.src=src;
   if(probe.complete)apply();
  }else apply();
 }
 function render(weapon){
  document.body.classList.toggle('lobby-reduced',settings.reducedMotion);
  const run=getRunMode(),training=map.training||map.combatTraining,story=!training&&run==='story',frontline=!training&&run==='frontline',missions=!training&&run==='campaign';
  const sel=training?map:selectedMap(),previewing=!training&&sel.id!==map.id;
  // Story: the picked map is the chapter the button plays. Later chapters
  // stay locked until the previous one is cleared (any difficulty).
  const access=story?storyChapterAccess(sel.id,storySaves()):null;
  const chapterSave=access?cleanStorySave(storySaves()[sel.id],access.chapter.id):null;
  const chapterCheckpoint=chapterSave?.checkpoints[settings.difficulty]||null;
  const hero=$('lobby-map-preview');
  const bannerText={name:sel.name,tag:training?(map.training?'TARGET RANGE':'COMBAT TRAINING'):sel.tag,description:bannerLine(sel,run)};
  if(previewing){
   // Real in-game capture of that map once rendered (idle, cached by
   // caller); until then a wide canvas scene from layout data. Never the
   // small card thumbnail stretched across the hero.
   const preview=getMapPreview?.(sel.id),banner=typeof preview==='string'?preview:preview?.src;
   if(banner)setBanner({src:banner,alt:sel.name+(preview?.captured?' arena, captured from the game':' overview'),badge:preview?.captured?'IN-GAME VIEW':'MAP OVERVIEW',...bannerText});
   else{
    const card=[...$('map-options').querySelectorAll('a')].find(a=>(a.dataset.map||new URL(a.href).searchParams.get('map'))===sel.id);
    const thumb=card?.querySelector('canvas');
    setBanner({src:thumb?thumb.toDataURL():null,alt:sel.name+' layout',badge:'MAP OVERVIEW',...bannerText});
   }
  }else if(hero.dataset.capturedSrc){
   setBanner({src:hero.dataset.capturedSrc,alt:map.name+' arena, captured from the game',badge:hero.dataset.capturedBadge||'IN-GAME VIEW',...bannerText});
  }else setBanner({src:null,...bannerText});
  const returnMap=training?(new URLSearchParams(location.search).get('return')||'district'):sel.id;
  $('training-link').hidden=false;$('training-link').href=trainingDestination('range',returnMap);
  $('lobby-combat-link').href=trainingDestination('combat',returnMap);
  $('drawer-training-range').href=trainingDestination('range',returnMap);$('drawer-training-combat').href=trainingDestination('combat',returnMap);
  $('training-link').classList.toggle('selected',!!map.training);$('lobby-combat-link').classList.toggle('selected',!!map.combatTraining);
  $('lobby-selection-tag').textContent=training?'TRAINING':story?(access?CHAPTER_LABEL[sel.id][0]+(access.locked?' · LOCKED':''):'NO STORY CHAPTER'):frontline?'NO KILL LIMIT':previewing?`${clearedCount(sel.id)} / 8 CLEARED`:$('campaign-progress').textContent;
  $('lobby-selection-name').textContent=training?(map.training?'Choose a drill':'Live combat practice'):story?(access?CHAPTER_LABEL[sel.id][1]:'Endless on Substation'):frontline?'Endless combat':$('deployment-name').textContent.toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase());
  $('lobby-selection-detail').textContent=training?(map.training?'Practice with unlimited ammo. No incoming damage.':'Armed enemies, automatic respawns. Leave whenever you want.'):story?(access?(access.locked?`Clear Chapter ${access.clearFirst} first to unlock Chapter ${access.chapter.number} on ${sel.name}.`:`Chapter ${access.chapter.number} on ${sel.name}: ${access.chapter.route.map(r=>r[0]).join(' → ')}. Checkpoints save your progress.`):'Substation has no story chapter. Play Endless here, or pick a chapter map.'):frontline?'One life. Hold zones, earn supplies, beat your best score.':previewing?`Eight operations on ${sel.name}. Progress saves per map.`:$('deployment-detail').textContent;
  $('lobby-explore-map').hidden=!!training;
  $('lobby-run-slot').hidden=!frontline;$('lobby-mission-row').hidden=!missions;$('lobby-drill-slot').hidden=!map.training;
  $('lobby-mission-select').replaceChildren(...[...$('mission-list').querySelectorAll('button')].map(b=>{
   const o=document.createElement('option');o.value=b.dataset.mission;o.textContent=String(+b.dataset.mission+1).padStart(2,'0')+' · '+b.querySelector('strong').textContent+(b.classList.contains('locked')?' — locked':b.classList.contains('cleared')?' ✓':'');o.disabled=b.classList.contains('locked');o.selected=b.getAttribute('aria-pressed')==='true';return o;
  }));
  // Mission list belongs to the loaded map; while previewing another map
  // it cannot be picked here — Play loads that map at its next mission.
  $('lobby-mission-select').disabled=previewing;
  for(const link of $('map-options').querySelectorAll('a')){
   const id=link.dataset.map||new URL(link.href).searchParams.get('map');
   link.href=mapDestination(id,training?'frontline':run,$('frontline-daily').getAttribute('aria-pressed')==='true',!!getStartHere?.());
   const active=training?id===map.id:id===sel.id;
   link.classList.toggle('selected',active);
   link.classList.toggle('chapter-locked',story&&!!storyChapterAccess(id,storySaves())?.locked);
   if(active)link.setAttribute('aria-current','true');else link.removeAttribute?.('aria-current');
  }
  $('lobby-map-note').textContent=story?(access?(access.locked?`Chapter ${access.chapter.number} is locked — clear Chapter ${access.clearFirst} first. Story: District 09 (Ch. 01) → Dry Dock (Ch. 02) → Redstone (Ch. 03) → Citadel (Ch. 04).`:`${CHAPTER_LABEL[sel.id][0]} on ${sel.name} selected — Play starts this chapter. Progress saves on this browser.`):'Substation has no story chapter — Play starts Endless on Substation.'):training?'Choose any battlefield above to return to the game.':previewing?`${sel.name} selected — it loads when you press Play.`:'Every map supports Endless and Missions.';
  $('lobby-configure-label').textContent=training?'Training guide':story?(access?'Chapter details & checkpoint':'Rules & personal records'):frontline?'Rules & personal records':'Mission briefing & objectives';
  $('lobby-deployment-note').textContent=story?(access?(access.locked?`LOCKED · CLEAR CHAPTER ${access.clearFirst} FIRST`:chapterCheckpoint?`CHECKPOINT SAVED · ${access.chapter.stages[chapterCheckpoint.stage].name.toUpperCase()}`:access.completed?'CHAPTER COMPLETE · REPLAY AVAILABLE':'FOUR CHECKPOINTS · PROGRESS SAVES ON THIS BROWSER'):'NO STORY CHAPTER ON SUBSTATION'):'';
  if(story&&access){
   // Chapter-details drawer follows the picked chapter, not the loaded map.
   const board=$('story-board'),chapter=access.chapter;
   board.querySelector('.chapter-number').textContent=chapter.number;
   board.querySelector('.chapter-art-caption span').textContent=chapter.mapName;
   board.querySelector('.chapter-art-caption b').textContent=chapter.name;
   board.querySelector('.chapter-coordinate').textContent=`BLACK SIGNAL / FIELD RECORD 00${Number(chapter.number)}`;
   board.querySelector('.chapter-brief p').textContent=chapter.stages[0].line;
   $('story-chapter-status').textContent=access.locked?`LOCKED · CLEAR CHAPTER ${access.clearFirst} FIRST`:access.completed?'COMPLETED / REPLAYABLE':chapterCheckpoint?'IN PROGRESS':'AVAILABLE NOW';
   $('story-save-status').textContent=$('lobby-deployment-note').textContent;
   $('story-new').hidden=!(sel.id===map.id&&chapterCheckpoint&&chapterCheckpoint.stage>0);
   const future=board.querySelector('.story-future'),nextId=STORY_ORDER[STORY_ORDER.indexOf(sel.id)+1];
   if(future){if(nextId){const next=STORY_CHAPTERS[nextId];future.querySelector('b').textContent=`${next.number} / ${next.mapName}`;future.querySelector('small').textContent=access.completed?'Next chapter · unlocked':'Next chapter · clear this chapter to unlock';}else{future.querySelector('b').textContent='CAMPAIGN COMPLETE';future.querySelector('small').textContent='The signal ends here';}}
   for(const [i,step] of Array.from($('story-route').children).entries()){const [title,sub]=chapter.route[i];step.querySelector('b').textContent=title;step.querySelector('small').textContent=sub;step.classList.toggle('done',!!chapterCheckpoint&&i<chapterCheckpoint.stage);step.classList.toggle('current',i===(chapterCheckpoint?.stage||0));}
  }
  const start=$('start').querySelector('span');
  if(training)start.textContent=map.training?'START TRAINING':'START COMBAT TRAINING';
  else if(frontline){$('start').disabled=false;start.textContent=$('frontline-daily').getAttribute('aria-pressed')==='true'?'PLAY DAILY CHALLENGE':$('frontline-wave')?.getAttribute('aria-pressed')==='true'?'PLAY WAVE DEFENSE' :'PLAY ENDLESS';}
  else if(story){
   if(!access){$('start').disabled=false;start.textContent='PLAY ENDLESS';}
   else if(access.locked){$('start').disabled=true;start.textContent=`CLEAR CHAPTER ${access.clearFirst} FIRST`;}
   else{$('start').disabled=false;start.textContent=(chapterCheckpoint?'CONTINUE':access.completed?'REPLAY':'PLAY')+` CH. ${access.chapter.number}`;}
  }
  else if(previewing){$('start').disabled=false;start.textContent='PLAY MISSIONS';}
  else if(!$('start').disabled)start.textContent='PLAY MISSION '+String(+$('lobby-mission-select').value+1).padStart(2,'0');
  if(weapon){$('lobby-armory-name').textContent=weapon.name;$('lobby-armory-type').textContent=weapon.type+' / '+weapon.magazine+' ROUNDS';if(pane==='armory')preview?.show(weapon.id,settings.extendedMags);}
  for(const button of $('armory-weapon-options').querySelectorAll('button[data-weapon]')){const selected=button.dataset.weapon===(weapon?.id||settings.weapon);button.classList.toggle('selected',selected);button.setAttribute('aria-pressed',String(selected));}
 }
 return {render,close,open,selectMap,get active(){return !!pane;},get selectedMapId(){return selectedMapId;}};
}
