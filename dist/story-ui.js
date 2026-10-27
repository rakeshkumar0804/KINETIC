import {STORY_SAVE_KEY,STORY_STAGES,cleanStorySave} from './story.js?v=22.1';
const $=id=>document.getElementById(id);
const clock=t=>`${String(Math.floor(t/60)).padStart(2,'0')}:${String(Math.floor(t%60)).padStart(2,'0')}`;
export function createStoryUI({map,getGame,getMode,getDifficulty,onStart,onResume,onTitle,onOpen,onFrontline,sound}){
 let save=cleanStorySave(null),radioUntil=0,log=[],storageOK=true;
 try{save=cleanStorySave(JSON.parse(localStorage.getItem(STORY_SAVE_KEY)||'null'));}catch{storageOK=false;}
 const persist=()=>{try{localStorage.setItem(STORY_SAVE_KEY,JSON.stringify(save));storageOK=true;}catch{storageOK=false;}};
 const restart=()=>{delete save.checkpoints[getDifficulty()];persist();onStart();};
 $('story-new').onclick=restart;$('story-retry').onclick=onStart;$('story-resume').onclick=onResume;$('story-replay').onclick=restart;$('story-title').onclick=onTitle;$('story-frontline').onclick=onFrontline;$('story-menu-button').onclick=onOpen;$('story-settings').onclick=()=>$('pause-settings').click();
 return{
  options(){return{storyCheckpoint:save.checkpoints[getDifficulty()]||null};},
  launched(){log=[];radioUntil=0;},
  menu(selected){const active=selected==='story'&&map.id==='district';document.body.classList.toggle('story-menu',active);$('story-board').hidden=!active;if(!active)return;
   const difficulty=getDifficulty(),cp=save.checkpoints[difficulty],done=save.completed[difficulty];
   $('campaign-board').hidden=true;document.querySelector('.tagline').textContent='A city went silent. You went in.';document.querySelector('.intro').textContent='An original story, told inside the fight.';
   $('menu-location').textContent='BLACK SIGNAL / STORY CHAPTER 01';$('deployment-name').textContent=cp?STORY_STAGES[cp.stage].name.toUpperCase():'DEAD AIR / DISTRICT 09';$('deployment-detail').textContent=cp?`CHECKPOINT ${cp.stage+1} / 4 · ${clock(cp.elapsed)} ELAPSED`:'BREACH · RECOVER · DEFEND · EXTRACT';$('start').disabled=false;$('start').querySelector('span').textContent=cp?'CONTINUE CHAPTER':done?'REPLAY CHAPTER 01':'BEGIN CHAPTER 01';
   $('story-save-status').textContent=!storageOK?'Checkpoint storage unavailable · retries work until this page closes.':cp?`CHECKPOINT SAVED · ${STORY_STAGES[cp.stage].name}`:done?'CHAPTER COMPLETE · REPLAY AVAILABLE':'FOUR CHECKPOINTS · PROGRESS SAVES ON THIS BROWSER';
   $('story-new').hidden=!cp||cp.stage===0;$('story-new').textContent='Start chapter from the beginning';$('story-chapter-status').textContent=done?'COMPLETED / REPLAYABLE':cp?'IN PROGRESS':'AVAILABLE NOW';
   for(const [i,step]of Array.from($('story-route').children).entries()){step.classList.toggle('done',!!cp&&i<cp.stage);step.classList.toggle('current',i===(cp?.stage||0));}
  },
  event(e){
   if(e.type==='storyCheckpoint'){save.checkpoints[e.checkpoint.difficulty]=e.checkpoint;persist();$('story-checkpoint-flash').textContent=storageOK?'CHECKPOINT SAVED · FIELD SUPPLIES ADDED':'CHECKPOINT READY · THIS SESSION ONLY';if(e.checkpoint.stage===0||e.restoring)$('story-checkpoint-flash').textContent=storageOK?'CHECKPOINT READY · FULL SUPPLIES':'CHECKPOINT READY · THIS SESSION ONLY';$('story-checkpoint-flash').dataset.until=String(getGame().story.elapsed+5);}
   if(e.type==='storyRadio'){log.push({speaker:e.speaker,line:e.line});log=log.slice(-6);$('story-radio-speaker').textContent=e.speaker;$('story-radio-line').textContent=e.line;radioUntil=getGame().story.elapsed+12;sound.sound('radio');}
   if(e.type==='storyComplete'&&e.result.reason==='extracted'){const r=e.result,old=save.completed[r.difficulty];save.completed[r.difficulty]={score:Math.max(old?.score||0,r.score),seconds:old?Math.min(old.seconds,r.seconds):r.seconds,kills:r.kills};delete save.checkpoints[r.difficulty];persist();}
  },
  show(){const g=getGame(),s=g.story,r=s.result,won=r?.reason==='extracted';
   $('story-panel-eyebrow').textContent=won?'BLACK SIGNAL / CHAPTER 01 COMPLETE':r?'BLACK SIGNAL / SIGNAL LOST':'BLACK SIGNAL / OPERATION PAUSED';$('story-panel-title').textContent=won?'The blackout was a cover.':r?'Pick up the signal.':'The city can wait.';
   $('story-panel-copy').textContent=won?'The recorder links District 09 to an unlisted cargo vessel. Someone used the blackout to move a shipment — and they knew you were coming.':r?`Retry “${STORY_STAGES[s.checkpoint.stage].name}” with full health and supplies. Your earlier checkpoints are safe.`:'Your checkpoint is saved. Resume the fight, retry this checkpoint with fresh supplies, or return to the lobby.';
   $('story-next').hidden=!won;$('story-panel-time').textContent=clock(s.elapsed);$('story-panel-kills').textContent=g.stats.kills;$('story-panel-stage').textContent=`${s.stage+1} / 4`;
   $('story-radio-log').replaceChildren();for(const entry of log){const row=document.createElement('p'),name=document.createElement('strong');name.textContent=entry.speaker;row.append(name,document.createTextNode(entry.line));$('story-radio-log').append(row);}
   $('story-log-details').hidden=won||!log.length;$('story-resume').hidden=!!r;$('story-retry').hidden=won;$('story-replay').hidden=!won;$('story-frontline').hidden=!won;
  },
  update(){const g=getGame(),s=g.story,playing=getMode()==='play';$('story-hud').hidden=!s||!playing;$('story-radio').hidden=!s||!playing||s.elapsed>radioUntil;if(!s)return;
   $('round').textContent=String(s.stage+1).padStart(2,'0');document.querySelector('.round-chip > span').textContent='CHAPTER 01';$('objective').textContent=STORY_STAGES[s.stage].name;$('remaining').textContent=`${s.stage+1} / 4`;$('target-label').textContent='STORY BEATS';$('objective-fill').style.width=(s.stage+Math.min(1,g.objectives.progress/STORY_STAGES[s.stage].seconds))/4*100+'%';$('enemy-pressure').textContent=s.stage===2?`${Math.max(0,s.plan.target-g.missionSpawned)+g.enemies.filter(e=>e.hp>0).length} ATTACKERS LEFT · HOLD THE UPLINK`:'FOLLOW THE OBJECTIVE DIAMOND · M FOR MAP';$('timer').textContent=clock(s.elapsed);
   $('story-hud-stage').textContent=`01 / DEAD AIR · CHECKPOINT ${s.stage+1}`;$('story-checkpoint-flash').hidden=s.elapsed>Number($('story-checkpoint-flash').dataset.until||0);
   $('round-banner').hidden=s.state!=='countdown';if(s.state==='countdown'){$('banner-label').textContent='BLACK SIGNAL / DISTRICT 09';$('banner-main').textContent=Math.ceil(s.timer);$('banner-detail').textContent='WASD to move · Follow the diamond · Hold F to interact · T to pause';}
  }
 };
}
