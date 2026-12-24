import {createArmoryPreview} from './armory-preview.js?v=33.6';
import {mapDestination,trainingDestination} from './lobby-navigation.js?v=34.2';
const $=id=>document.getElementById(id);
// Banner line follows the selected mode so it never describes story flow
// while Endless/Missions is selected.
export function bannerLine(map,runMode){
 if(map.training||map.combatTraining)return map.route||map.description;
 if(runMode==='story')return map.route||map.description;
 if(runMode==='campaign')return 'Eight operations → clear objectives → earn your exit';
 return 'Survive → hold zones → bank your score';
}
export function createLobbyUI({map,settings,getRunMode,getStartHere,sound,onWeaponSelect}){
 let pane=null,returnFocus=null,preview=null;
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
 $('lobby-explore-map').onclick=()=>open('training');
 $('lobby-configure').onclick=()=>open('deployment');$('lobby-play').onclick=()=>{close();$('start').focus();};
 $('lobby-mission-select').onchange=e=>$('mission-list').querySelector('[data-mission="'+e.target.value+'"]')?.click();
 for(const id of ['lobby-drawer-close','lobby-drawer-backdrop','lobby-drawer-done'])$(id).onclick=()=>close();
 $('lobby-drawer').addEventListener('keydown',e=>{
  if(e.key!=='Tab')return;
  const items=[...$('lobby-drawer').querySelectorAll('button:not([disabled]),a[href],select,input,summary')].filter(el=>el.tabIndex>=0&&el.getClientRects().length),first=items[0],last=items.at(-1);
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
 });
 $('training-menu-options').addEventListener('click',()=>render());
 function render(weapon){
  document.body.classList.toggle('lobby-reduced',settings.reducedMotion);
  const run=getRunMode(),training=map.training||map.combatTraining,story=!training&&run==='story',frontline=!training&&run==='frontline',missions=!training&&run==='campaign';
  $('lobby-map-description').textContent=bannerLine(map,run);
  const returnMap=training?(new URLSearchParams(location.search).get('return')||'district'):map.id;
  $('training-link').hidden=false;$('training-link').href=trainingDestination('range',returnMap);
  $('lobby-combat-link').href=trainingDestination('combat',returnMap);
  $('drawer-training-range').href=trainingDestination('range',returnMap);$('drawer-training-combat').href=trainingDestination('combat',returnMap);
  $('training-link').classList.toggle('selected',!!map.training);$('lobby-combat-link').classList.toggle('selected',!!map.combatTraining);
  $('lobby-selection-tag').textContent=training?'TRAINING':story?(map.id==='citadel'?'CHAPTER 04':map.id==='quarry'?'CHAPTER 03':map.id==='harbor'?'CHAPTER 02':'CHAPTER 01'):frontline?'NO KILL LIMIT':$('campaign-progress').textContent;
  $('lobby-selection-name').textContent=training?(map.training?'Choose a drill':'Live combat practice'):story?(map.id==='citadel'?'The Signal Source':map.id==='quarry'?'Dustline':map.id==='harbor'?'Unlisted Cargo':'Black Signal'):frontline?'Endless combat':$('deployment-name').textContent.toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase());
  $('lobby-selection-detail').textContent=training?(map.training?'Practice with unlimited ammo. No incoming damage.':'Armed enemies, automatic respawns. Leave whenever you want.'):story?`Follow the signal through ${map.name}. Checkpoints save your progress.`:frontline?'One life. Hold zones, earn supplies, beat your best score.':$('deployment-detail').textContent;
  $('lobby-explore-map').hidden=!!training;
  $('lobby-run-slot').hidden=!frontline;$('lobby-mission-row').hidden=!missions;$('lobby-drill-slot').hidden=!map.training;
  $('lobby-mission-select').replaceChildren(...[...$('mission-list').querySelectorAll('button')].map(b=>{
   const o=document.createElement('option');o.value=b.dataset.mission;o.textContent=String(+b.dataset.mission+1).padStart(2,'0')+' · '+b.querySelector('strong').textContent+(b.classList.contains('locked')?' — locked':b.classList.contains('cleared')?' ✓':'');o.disabled=b.classList.contains('locked');o.selected=b.getAttribute('aria-pressed')==='true';return o;
  }));
  for(const link of $('map-options').querySelectorAll('a')){const id=new URL(link.href).searchParams.get('map');link.href=mapDestination(id,training?'frontline':run,$('frontline-daily').getAttribute('aria-pressed')==='true',!!getStartHere?.());}
  $('lobby-map-note').textContent=story?'Story: District 09 (Ch. 01) → Dry Dock (Ch. 02) → Redstone (Ch. 03) → Citadel (Ch. 04). Progress saves on this browser.':training?'Choose any battlefield above to return to the game.':'Every map supports Endless and Missions.';
  $('lobby-configure-label').textContent=training?'Training guide':story?'Chapter details & checkpoint':frontline?'Rules & personal records':'Mission briefing & objectives';
  $('lobby-deployment-note').textContent=story?$('story-save-status').textContent:'';
  const start=$('start').querySelector('span');
  if(training)start.textContent=map.training?'START TRAINING':'START COMBAT TRAINING';
  else if(frontline)start.textContent=$('frontline-daily').getAttribute('aria-pressed')==='true'?'PLAY DAILY CHALLENGE':$('frontline-wave')?.getAttribute('aria-pressed')==='true'?'PLAY WAVE DEFENSE':'PLAY ENDLESS';
  else if(story)start.textContent=/CONTINUE/.test(start.textContent)?'CONTINUE STORY':/REPLAY/.test(start.textContent)?'REPLAY STORY':'PLAY STORY';
  else if(!$('start').disabled)start.textContent='PLAY MISSION '+String(+$('lobby-mission-select').value+1).padStart(2,'0');
  if(weapon){$('lobby-armory-name').textContent=weapon.name;$('lobby-armory-type').textContent=weapon.type+' / '+weapon.magazine+' ROUNDS';if(pane==='armory')preview?.show(weapon.id,settings.extendedMags);}
  for(const button of $('armory-weapon-options').querySelectorAll('button[data-weapon]')){const selected=button.dataset.weapon===(weapon?.id||settings.weapon);button.classList.toggle('selected',selected);button.setAttribute('aria-pressed',String(selected));}
 }
 return {render,close,open,get active(){return !!pane;}};
}
