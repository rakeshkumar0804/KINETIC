import {utcDay} from './frontline.js?v=31.6';
import {formatCombatTime} from './combat-training.js?v=31.6';
import {FRONTLINE_RECORDS_KEY,frontlineRecordKey,cleanFrontlineRecords,recordFrontlineRun} from './frontline-records.js?v=31.6';
const $=id=>document.getElementById(id);
export const LOBBY_MODE_KEY='kinetic-lobby-mode-v1';
const STORY_MAPS=['district','harbor','quarry','citadel'];
// First-visit players land on Story (guided) with a START HERE tag; an
// explicit ?mode= link always wins, then the player's remembered choice,
// then returning players keep the old Endless default.
export function resolveInitialMode({requestedMode,mapId,savedMode,returning}){
 const storyOk=STORY_MAPS.includes(mapId);
 if(requestedMode==='campaign')return{mode:'campaign',startHere:false};
 if(requestedMode==='story'&&storyOk)return{mode:'story',startHere:false};
 if(requestedMode==='frontline')return{mode:'frontline',startHere:false};
 if(savedMode==='campaign')return{mode:'campaign',startHere:false};
 if(savedMode==='story')return{mode:storyOk?'story':'frontline',startHere:false};
 if(savedMode==='frontline')return{mode:'frontline',startHere:false};
 if(!returning)return{mode:storyOk?'story':'frontline',startHere:true};
 return{mode:'frontline',startHere:false};
}
const RETURNING_KEYS=['kinetic-black-signal-v1','kinetic-black-signal-ch02-v1','kinetic-black-signal-ch03-v1','kinetic-black-signal-ch04-v1',FRONTLINE_RECORDS_KEY,'kinetic-training-records-v1'];
function hasReturningProgress(){
 try{
  if(RETURNING_KEYS.some(key=>localStorage.getItem(key)))return true;
  for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(key?.startsWith('kinetic-missions'))return true;}
 }catch{}
 return false;
}
export function createFrontlineUI({map,getGame,getMode,onOpen,onResume,onBank,onRestart,onTitle,onModeChange}){
 // Arrival param captured by the inline boot script before any replaceState:
 // a mode param the game wrote itself must never count as an explicit link.
 const boot=typeof window!=='undefined'?window.__nbsBoot:null;
 const params=new URLSearchParams(location.search);
 // ?fresh=1 simulates a brand-new player for verification: saved mode and
 // progress are ignored for this load only, and nothing is written back.
 const fresh=params.get('fresh')==='1';
 const requestedMode=fresh?null:(boot&&'arrivalMode' in boot?boot.arrivalMode:params.get('mode'));
 const challenge=params.get('challenge');
 let savedMode=null;if(!fresh)try{savedMode=localStorage.getItem(LOBBY_MODE_KEY);}catch{}
 const returning=fresh?false:hasReturningProgress();
 const initial=resolveInitialMode({requestedMode,mapId:map.id,savedMode,returning});
 // Debug aid: lets a fresh-browser retest prove which branch fired.
 const reason=fresh?'fresh simulation':requestedMode?'explicit ?mode= link':savedMode?'remembered choice':returning?'returning progress':'first visit';
 if(typeof window!=='undefined')window.__nbsInitialMode={...initial,requestedMode,savedMode,returning,fresh,reason,version:'34.5'};
 console.info('[NBS] initial mode',initial.mode,'startHere',initial.startHere,'reason:',reason);
 if(params.get('debug')==='1'&&typeof document!=='undefined'&&document.body){
  const badge=document.createElement('div');
  badge.className='nbs-debug-badge';
  badge.textContent=`DEBUG v34.5 initial=${initial.mode} startHere=${initial.startHere} reason=${reason} saved=${savedMode} returning=${returning} requested=${requestedMode} fresh=${fresh}`;
  badge.style.cssText='position:fixed;left:8px;bottom:8px;z-index:9999;background:#000c;color:#ffd9b8;font:12px monospace;padding:6px 8px;border:1px solid #f3b27e;pointer-events:none';
  document.body.appendChild(badge);
 }
 let selectedMode=initial.mode,startHere=initial.startHere,daily=challenge==='daily',wave=challenge==='wave',records=cleanFrontlineRecords(null),newBest=false;
 if(!fresh)try{records=cleanFrontlineRecords(JSON.parse(localStorage.getItem(FRONTLINE_RECORDS_KEY)||'null'));}catch{}
 const supported=!map.training&&!map.combatTraining;
 const rememberMode=()=>{startHere=false;if(fresh)return;try{localStorage.setItem(LOBBY_MODE_KEY,selectedMode);}catch{}};
 const choose=mode=>{selectedMode=mode;rememberMode();const u=new URL(location.href);u.searchParams.set('mode',mode);history.replaceState(null,'',u);onModeChange();};
 $('mode-story').onclick=()=>{if(!STORY_MAPS.includes(map.id)){if(!fresh)try{localStorage.setItem(LOBBY_MODE_KEY,'story');}catch{}location.href='?map=district&mode=story';return;}choose('story');};
 $('mode-frontline').onclick=()=>choose('frontline');$('mode-campaign').onclick=()=>choose('campaign');
 $('frontline-fresh').onclick=()=>{daily=false;wave=false;onModeChange();};$('frontline-daily').onclick=()=>{daily=true;wave=false;onModeChange();};$('frontline-wave').onclick=()=>{daily=false;wave=true;onModeChange();};
 $('frontline-menu-button').onclick=onOpen;$('frontline-resume').onclick=onResume;$('frontline-bank').onclick=onBank;$('frontline-retry').onclick=onRestart;$('frontline-title').onclick=onTitle;
 $('result-frontline').onclick=()=>{selectedMode='frontline';rememberMode();onTitle();};
 const recordFor=(difficulty,day=utcDay())=>records.runs[frontlineRecordKey({map:map.id,difficulty,daily,wave,day})];
 const renderScoreboard=()=>{
  const box=$('frontline-scoreboard'),list=$('frontline-scoreboard-list');
  if(!box||!list)return;
  const top=Object.values(records.runs).filter(r=>r.score>0).sort((a,b)=>b.score-a.score).slice(0,5);
  box.hidden=!top.length;
  list.replaceChildren(...top.map((r,i)=>{
   const row=document.createElement('div');row.className='scoreboard-row';
   const left=document.createElement('span');left.textContent=`#${i+1} ${r.map.toUpperCase()} · ${r.difficulty.toUpperCase()}${r.daily?' · DAILY':''}`;
   const right=document.createElement('b');right.textContent=`${r.score.toLocaleString()} pts · ${formatCombatTime(r.seconds)} · ${r.kills}K`;
   row.append(left,right);return row;
  }));
 };
 const copyBtn=$('copy-scoreboard');
 if(copyBtn)copyBtn.onclick=async()=>{
  const top=Object.values(records.runs).filter(r=>r.score>0).sort((a,b)=>b.score-a.score).slice(0,5);
  const text=['NBS: Nine Blocks Silent — Career Scoreboard',...top.map((r,i)=>`#${i+1} ${r.map.toUpperCase()} (${r.difficulty}${r.daily?' daily':''}): ${r.score.toLocaleString()} pts | ${formatCombatTime(r.seconds)} | ${r.kills} kills`)].join('\n');
  try{await navigator.clipboard.writeText(text);copyBtn.textContent='COPIED ✓';setTimeout(()=>{copyBtn.textContent='COPY SUMMARY';},2000);}catch{copyBtn.textContent='COPY FAILED';}
 };
 return {
  choose,rememberMode,
  options(){return{runMode:supported?selectedMode:'campaign',daily,wave,day:utcDay(),startHere};},
  menu(difficulty){
   $('game-mode-switch').hidden=!supported;if(!supported)return;
   const active=selectedMode==='frontline';const url=new URL(location.href);if(startHere)url.searchParams.delete('mode');else url.searchParams.set('mode',selectedMode);if(daily)url.searchParams.set('challenge','daily');else if(wave)url.searchParams.set('challenge','wave');else url.searchParams.delete('challenge');history.replaceState(null,'',url);document.body.classList.toggle('frontline-menu',active);
   $('mode-frontline').setAttribute('aria-pressed',String(active));$('mode-campaign').setAttribute('aria-pressed',String(selectedMode==='campaign'));$('mode-story').setAttribute('aria-pressed',String(selectedMode==='story'));
   const startTag=$('mode-story-tag');if(startTag)startTag.hidden=!startHere;
   $('campaign-board').hidden=selectedMode==='story';$('campaign-missions').hidden=selectedMode!=='campaign';$('frontline-brief').hidden=!active;
   for(const a of $('map-options').querySelectorAll('a')){const u=new URL(a.href);if(startHere)u.searchParams.delete('mode');else u.searchParams.set('mode',selectedMode);if(daily)u.searchParams.set('challenge','daily');else if(wave)u.searchParams.set('challenge','wave');else u.searchParams.delete('challenge');a.href=u.href;}
   document.querySelector('.round-chip > span').textContent=active?(wave?'WAVE':'PRESSURE'):'MISSION';
   document.querySelector('.tagline').textContent=active?'One life. Another reason to drop in.':'Plan your route. Earn your exit.';
   document.querySelector('.intro').innerHTML=active?'Claim a zone. Break the next squad.<br>Five maps. A fight that keeps changing.':'Breach. Recover. Hold. Extract.<br>Five maps. Eight operations in each.';
   $('frontline-fresh').setAttribute('aria-pressed',String(!daily&&!wave));$('frontline-daily').setAttribute('aria-pressed',String(daily));$('frontline-wave').setAttribute('aria-pressed',String(wave));
   const r=recordFor(difficulty);$('frontline-record-score').textContent=(r?.score||0).toLocaleString();$('frontline-record-time').textContent=formatCombatTime(r?.seconds||0);$('frontline-record-runs').textContent=r?.attempts||0;
   $('frontline-seed-note').textContent=daily?`${utcDay()} UTC · same zone order and starting squads on this map + difficulty. Refreshes at 00:00 UTC.`:wave?'Escalating squad waves with 5-second supply breaks (+35 HP & reserve ammo between waves).':'Fresh zone order and squad mix each run. Your score and survival records stay on this browser.';
   $('frontline-record-label').textContent=`${daily?'TODAY’S':wave?'WAVE DEFENSE':'FRESH RUN'} PERSONAL BEST · ${difficulty.toUpperCase()}`;
   renderScoreboard();
   if(!active)return;
   $('menu-location').textContent=map.name.toUpperCase()+(wave?' / WAVE DEFENSE':' / FRONTLINE');$('deployment-name').textContent=daily?'DAILY FRONTLINE':wave?'WAVE DEFENSE':'FRONTLINE / FRESH RUN';$('deployment-detail').textContent=wave?'ONE LIFE · ESCALATING WAVES · BREATHER RESUPPLY':'ONE LIFE · MOVING ZONES · CONTINUOUS REINFORCEMENTS';
   $('start').disabled=false;$('start').querySelector('span').textContent=daily?'ENTER DAILY CHALLENGE':wave?'START WAVE DEFENSE':'DROP INTO FRONTLINE';
  },
  completed(result){const before=records.runs[frontlineRecordKey(result)];newBest=result.score>(before?.score||0);records=recordFrontlineRun(records,result);if(!fresh)try{localStorage.setItem(FRONTLINE_RECORDS_KEY,JSON.stringify(records));}catch{}},
  show(){const g=getGame(),f=g.frontline,r=f.result;
   $('frontline-panel-status').textContent=r?`${map.name.toUpperCase()} / RUN ${r.reason==='defeated'?'ENDED':'BANKED'}`:'FRONTLINE / PAUSED';
   $('frontline-panel-title').textContent=r?newBest?'Your new benchmark.':'Another run awaits.':'Take a breath.';
   $('frontline-panel-score').textContent=Math.floor(g.stats.score).toLocaleString();$('frontline-panel-time').textContent=formatCombatTime(f.elapsed);$('frontline-panel-kills').textContent=g.stats.kills;$('frontline-panel-zones').textContent=f.zones;
   $('frontline-panel-detail').textContent=`Pressure ${f.tier} · best streak ${f.bestStreak} · ${g.stats.headshots} headshot eliminations · ${r?.accuracy??(g.stats.shots?Math.round(g.stats.hits/g.stats.shots*100):0)}% accuracy`;
   const best=records.runs[frontlineRecordKey({map:map.id,difficulty:g.difficulty,daily:f.daily,wave:f.wave,day:f.day})];
   $('frontline-panel-note').textContent=r?`${newBest?'NEW PERSONAL BEST · ':''}Best score ${(best?.score||0).toLocaleString()} · longest run ${formatCombatTime(best?.seconds||0)}. ${f.daily?'Retry today’s seed or return to change the map.':'Fresh run = new zone order and squads.'}`:'The clock and enemies are paused. Bank this run to save your score, or resume the fight.';
   $('frontline-resume').hidden=!!r;$('frontline-bank').hidden=!!r;$('frontline-retry').hidden=!r;$('frontline-title').hidden=!r;
   $('frontline-retry').textContent=f.daily?'RETRY DAILY CHALLENGE ↗':'START A FRESH RUN ↗';
  },
  update(){const g=getGame(),f=g.frontline;$('frontline-hud').hidden=!f||getMode()!=='play';const panel=$('assignment-panel');if(f&&panel.parentElement!==$('frontline-hud'))$('frontline-hud').appendChild(panel);else if(!f&&panel.parentElement===$('frontline-hud'))$('hud').appendChild(panel);if(!f)return;
   $('practice-badge').hidden=true;$('round').textContent=String(f.tier).padStart(2,'0');$('objective').textContent=f.zone.label;$('remaining').textContent=Math.floor(g.stats.score).toLocaleString();$('target-label').textContent='RUN SCORE';$('objective-fill').style.width=(1-f.zoneLeft/75)*100+'%';
   $('enemy-pressure').textContent=`${g.enemies.filter(e=>e.hp>0).length} / ${f.plan.cap} ACTIVE · ${f.squad.name.toUpperCase()}`;
   $('frontline-clock').textContent=formatCombatTime(f.elapsed);$('frontline-live-streak').textContent=`×${f.multiplier}`;$('frontline-live-zones').textContent=f.zones;$('frontline-live-next').textContent=`${Math.ceil(f.zoneLeft)}s`;$('frontline-live-kills').textContent=g.stats.kills;$('frontline-live-score').textContent=Math.floor(g.stats.score).toLocaleString();
   $('frontline-streak-note').textContent=f.streak?`${f.streak} KILL STREAK · ${Math.ceil(f.streakLeft)}s TO CHAIN`:'CHAIN KILLS FOR UP TO ×3 SCORE';
   $('timer').textContent=formatCombatTime(f.elapsed);const waiting=f.state==='countdown';$('round-banner').hidden=!waiting;
   if(waiting){$('banner-label').textContent=(f.daily?'DAILY CHALLENGE':'FRONTLINE')+' / GET READY';$('banner-main').textContent=Math.ceil(f.timer);$('banner-detail').textContent='One life. Hold the amber zone for supplies. T pauses or banks the run.';}
  }
 };
}
