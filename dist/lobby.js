import {createArmoryPreview} from './armory-preview.js?v=33.6';
import {mapDestination,trainingDestination,STORY_MAPS} from './lobby-navigation.js?v=34.6';
import {MAPS,progressStorageKey} from './map-catalog.js?v=31.6';
const $=id=>document.getElementById(id);
// Banner line follows the selected mode so it never describes story flow
// while Endless/Missions is selected.
export function bannerLine(map,runMode){
 if(map.training||map.combatTraining)return map.route||map.description;
 if(runMode==='story')return map.route||map.description;
 if(runMode==='campaign')return 'Eight operations → clear objectives → earn your exit';
 return 'Survive → hold zones → bank your score';
}
const CHAPTER_LABEL={district:['CHAPTER 01','Black Signal'],harbor:['CHAPTER 02','Unlisted Cargo'],quarry:['CHAPTER 03','Dustline'],citadel:['CHAPTER 04','The Signal Source']};
export function createLobbyUI({map,settings,getRunMode,getStartHere,sound,onWeaponSelect,onMapSelect,getMapPreview}){
 let pane=null,returnFocus=null,preview=null;
 // The loaded map (world/engine) is fixed at boot. Card clicks only change
 // this selection in place: no reload, no title flash. Play on a different
 // map navigates once, straight into the run. In Story the selection is a
 // preview only — the chapter always follows the loaded map's progress.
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
 function render(weapon){
  document.body.classList.toggle('lobby-reduced',settings.reducedMotion);
  const run=getRunMode(),training=map.training||map.combatTraining,story=!training&&run==='story',frontline=!training&&run==='frontline',missions=!training&&run==='campaign';
  const sel=training?map:selectedMap(),previewing=!training&&sel.id!==map.id;
  // Story chapter follows the loaded map (saved progress), never the
  // previewed card. On Substation (no chapter) the chapter target is
  // Chapter 01 on District 09.
  const chapterMapId=STORY_MAPS.includes(map.id)?map.id:'district';
  const chapterMap=MAPS.find(m=>m.id===chapterMapId);
  $('lobby-map-name').textContent=sel.name;
  $('lobby-map-tag').textContent=training?(map.training?'TARGET RANGE':'COMBAT TRAINING'):sel.tag;
  $('lobby-map-description').textContent=bannerLine(sel,run);
  const hero=$('lobby-map-preview'),badge=document.querySelector('.map-hero-badge');
  if(previewing){
   // Real in-game capture of that map once rendered (idle, cached by
   // caller); until then a wide canvas scene from layout data. Never the
   // small card thumbnail stretched across the hero.
   const preview=getMapPreview?.(sel.id),banner=typeof preview==='string'?preview:preview?.src;
   if(banner){hero.src=banner;hero.alt=sel.name+(preview?.captured?' arena, captured from the game':' overview');hero.hidden=false;}
   else{
    const card=[...$('map-options').querySelectorAll('a')].find(a=>(a.dataset.map||new URL(a.href).searchParams.get('map'))===sel.id);
    const thumb=card?.querySelector('canvas');
    if(thumb){hero.src=thumb.toDataURL();hero.alt=sel.name+' layout';hero.hidden=false;}
   }
   if(badge)badge.textContent=preview?.captured?'IN-GAME VIEW':story?'PREVIEW':'MAP OVERVIEW';
  }else if(hero.dataset.capturedSrc){
   hero.src=hero.dataset.capturedSrc;hero.alt=map.name+' arena, captured from the game';hero.hidden=false;
   if(badge)badge.textContent=hero.dataset.capturedBadge||'IN-GAME VIEW';
  }else hero.hidden=true;
  const returnMap=training?(new URLSearchParams(location.search).get('return')||'district'):sel.id;
  $('training-link').hidden=false;$('training-link').href=trainingDestination('range',returnMap);
  $('lobby-combat-link').href=trainingDestination('combat',returnMap);
  $('drawer-training-range').href=trainingDestination('range',returnMap);$('drawer-training-combat').href=trainingDestination('combat',returnMap);
  $('training-link').classList.toggle('selected',!!map.training);$('lobby-combat-link').classList.toggle('selected',!!map.combatTraining);
  $('lobby-selection-tag').textContent=training?'TRAINING':story?CHAPTER_LABEL[chapterMapId][0]:frontline?'NO KILL LIMIT':previewing?`${clearedCount(sel.id)} / 8 CLEARED`:$('campaign-progress').textContent;
  $('lobby-selection-name').textContent=training?(map.training?'Choose a drill':'Live combat practice'):story?CHAPTER_LABEL[chapterMapId][1]:frontline?'Endless combat':$('deployment-name').textContent.toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase());
  $('lobby-selection-detail').textContent=training?(map.training?'Practice with unlimited ammo. No incoming damage.':'Armed enemies, automatic respawns. Leave whenever you want.'):story?`Follow the signal through ${chapterMap.name}. Checkpoints save your progress.`:frontline?'One life. Hold zones, earn supplies, beat your best score.':previewing?`Eight operations on ${sel.name}. Progress saves per map.`:$('deployment-detail').textContent;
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
   if(active)link.setAttribute('aria-current','true');else link.removeAttribute?.('aria-current');
  }
  $('lobby-map-note').textContent=story?(previewing?`Previewing ${sel.name} — ${CHAPTER_LABEL[chapterMapId][0]} on ${chapterMap.name} stays selected. Story: District 09 (Ch. 01) → Dry Dock (Ch. 02) → Redstone (Ch. 03) → Citadel (Ch. 04).`:'Story: District 09 (Ch. 01) → Dry Dock (Ch. 02) → Redstone (Ch. 03) → Citadel (Ch. 04). Progress saves on this browser.'):training?'Choose any battlefield above to return to the game.':previewing?`${sel.name} selected — it loads when you press Play.`:'Every map supports Endless and Missions.';
  $('lobby-configure-label').textContent=training?'Training guide':story?'Chapter details & checkpoint':frontline?'Rules & personal records':'Mission briefing & objectives';
  $('lobby-deployment-note').textContent=story?$('story-save-status').textContent:'';
  const start=$('start').querySelector('span');
  if(training)start.textContent=map.training?'START TRAINING':'START COMBAT TRAINING';
  else if(frontline)start.textContent=$('frontline-daily').getAttribute('aria-pressed')==='true'?'PLAY DAILY CHALLENGE':$('frontline-wave')?.getAttribute('aria-pressed')==='true'?'PLAY WAVE DEFENSE':'PLAY ENDLESS';
  else if(story)start.textContent=/CONTINUE/.test(start.textContent)?'CONTINUE STORY':/REPLAY/.test(start.textContent)?'REPLAY STORY':'PLAY STORY';
  else if(previewing){$('start').disabled=false;start.textContent='PLAY MISSIONS';}
  else if(!$('start').disabled)start.textContent='PLAY MISSION '+String(+$('lobby-mission-select').value+1).padStart(2,'0');
  if(weapon){$('lobby-armory-name').textContent=weapon.name;$('lobby-armory-type').textContent=weapon.type+' / '+weapon.magazine+' ROUNDS';if(pane==='armory')preview?.show(weapon.id,settings.extendedMags);}
  for(const button of $('armory-weapon-options').querySelectorAll('button[data-weapon]')){const selected=button.dataset.weapon===(weapon?.id||settings.weapon);button.classList.toggle('selected',selected);button.setAttribute('aria-pressed',String(selected));}
 }
 return {render,close,open,selectMap,get active(){return !!pane;},get selectedMapId(){return selectedMapId;}};
}
