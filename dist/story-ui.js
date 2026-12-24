import {STORY_ID,STORY_SAVE_KEY,STORY_STAGES,STORY_CHAPTERS,storyChapter,cleanStorySave,STORY_ID_CH04} from './story.js?v=34.9';
const $=id=>document.getElementById(id);
const clock=t=>`${String(Math.floor(t/60)).padStart(2,'0')}:${String(Math.floor(t%60)).padStart(2,'0')}`;
export function createStoryUI({map,getGame,getMode,getDifficulty,onStart,onResume,onTitle,onOpen,onFrontline,sound}){
 const chapter=storyChapter(map.id)||STORY_CHAPTERS.district,saveKey=chapter.saveKey,chapterId=chapter.id,stages=chapter.stages;
 // ?fresh=1 simulates a brand-new player: real save ignored, nothing written.
 const fresh=new URLSearchParams(location.search).get('fresh')==='1';
 let save=cleanStorySave(null,chapterId),radioUntil=0,log=[],storageOK=true;
 if(!fresh)try{save=cleanStorySave(JSON.parse(localStorage.getItem(saveKey)||'null'),chapterId);}catch{storageOK=false;}
 const persist=()=>{if(fresh)return;try{localStorage.setItem(saveKey,JSON.stringify(save));storageOK=true;}catch{storageOK=false;}};
 const restart=()=>{delete save.checkpoints[getDifficulty()];persist();onStart();};
 $('story-new').onclick=restart;$('story-retry').onclick=onStart;$('story-resume').onclick=onResume;$('story-replay').onclick=restart;$('story-title').onclick=onTitle;$('story-frontline').onclick=onFrontline;$('story-menu-button').onclick=onOpen;$('story-settings').onclick=()=>$('pause-settings').click();
 return{
  options(){return{storyCheckpoint:save.checkpoints[getDifficulty()]||null};},
  launched(){log=[];radioUntil=0;},
  menu(selected){const active=selected==='story';document.body.classList.toggle('story-menu',active);$('story-board').hidden=!active;if(!active)return;
   const difficulty=getDifficulty(),cp=save.checkpoints[difficulty],done=save.completed[difficulty];
   $('campaign-board').hidden=true;document.querySelector('.tagline').textContent='A city went silent. You went in.';document.querySelector('.intro').textContent='An original story, told inside the fight.';
   $('menu-location').textContent=`BLACK SIGNAL / STORY CHAPTER ${chapter.number}`;$('deployment-name').textContent=cp?stages[cp.stage].name.toUpperCase():`${chapter.name} / ${chapter.mapName}`;$('deployment-detail').textContent=cp?`CHECKPOINT ${cp.stage+1} / 4 · ${clock(cp.elapsed)} ELAPSED`:'BREACH · RECOVER · DEFEND · EXTRACT';$('start').disabled=false;$('start').querySelector('span').textContent=cp?'CONTINUE CHAPTER':done?`REPLAY CHAPTER ${chapter.number}`:`BEGIN CHAPTER ${chapter.number}`;
   $('story-save-status').textContent=!storageOK?'Checkpoint storage unavailable · retries work until this page closes.':cp?`CHECKPOINT SAVED · ${stages[cp.stage].name}`:done?'CHAPTER COMPLETE · REPLAY AVAILABLE':'FOUR CHECKPOINTS · PROGRESS SAVES ON THIS BROWSER';
   $('story-new').hidden=!cp||cp.stage===0;$('story-new').textContent='Start chapter from the beginning';$('story-chapter-status').textContent=done?'COMPLETED / REPLAYABLE':cp?'IN PROGRESS':'AVAILABLE NOW';
   const board=$('story-board');board.querySelector('.chapter-number').textContent=chapter.number;board.querySelector('.chapter-art-caption span').textContent=chapter.mapName;board.querySelector('.chapter-art-caption b').textContent=chapter.name;board.querySelector('.chapter-coordinate').textContent=`BLACK SIGNAL / FIELD RECORD 00${Number(chapter.number)}`;board.querySelector('.chapter-brief p').textContent=stages[0].line;
   const order=['district','harbor','quarry','citadel'],nextId=order[order.indexOf(map.id)+1],future=board.querySelector('.story-future');
   if(future){if(nextId){const next=STORY_CHAPTERS[nextId];future.querySelector('b').textContent=`${next.number} / ${next.mapName}`;future.querySelector('small').textContent='Next chapter · clear this chapter to unlock';}else{future.querySelector('b').textContent='CAMPAIGN COMPLETE';future.querySelector('small').textContent='The signal ends here';}}
   for(const [i,step]of Array.from($('story-route').children).entries()){const [title,sub]=chapter.route[i];step.querySelector('b').textContent=title;step.querySelector('small').textContent=sub;step.classList.toggle('done',!!cp&&i<cp.stage);step.classList.toggle('current',i===(cp?.stage||0));}
  },
  event(e){
   if(e.type==='storyCheckpoint'){save.checkpoints[e.checkpoint.difficulty]=e.checkpoint;persist();$('story-checkpoint-flash').textContent=storageOK?'CHECKPOINT SAVED · FIELD SUPPLIES ADDED':'CHECKPOINT READY · THIS SESSION ONLY';if(e.checkpoint.stage===0||e.restoring)$('story-checkpoint-flash').textContent=storageOK?'CHECKPOINT READY · FULL SUPPLIES':'CHECKPOINT READY · THIS SESSION ONLY';$('story-checkpoint-flash').dataset.until=String(getGame().story.elapsed+5);}
   if(e.type==='storyRadio'){log.push({speaker:e.speaker,line:e.line});log=log.slice(-6);$('story-radio-speaker').textContent=e.speaker;$('story-radio-line').textContent=e.line;radioUntil=getGame().story.elapsed+12;sound.sound('radio');}
   if(e.type==='storyComplete'&&e.result.reason==='extracted'){const r=e.result,old=save.completed[r.difficulty];save.completed[r.difficulty]={score:Math.max(old?.score||0,r.score),seconds:old?Math.min(old.seconds,r.seconds):r.seconds,kills:r.kills};delete save.checkpoints[r.difficulty];persist();}
  },
  show(){const g=getGame(),s=g.story,r=s.result,won=r?.reason==='extracted';
   $('story-panel-eyebrow').textContent=won?chapter.completeEyebrow:r?'BLACK SIGNAL / SIGNAL LOST':'BLACK SIGNAL / OPERATION PAUSED';$('story-panel-title').textContent=won?chapter.completeTitle:r?'Pick up the signal.':'The city can wait.';
   $('story-panel-copy').textContent=won?chapter.completeCopy:r?`Retry “${stages[s.checkpoint.stage].name}” with full health and supplies. Your earlier checkpoints are safe.`:'Your checkpoint is saved. Resume the fight, retry this checkpoint with fresh supplies, or return to the lobby.';
   $('story-next').hidden=!won||map.id==='quarry'||map.id==='citadel';
   if(won&&map.id==='harbor'){const next=$('story-next');next.querySelector('h3').textContent='03 / Dustline';next.querySelector('p').textContent='Redstone Quarry. The inland relay. The story continues in Chapter 03.';const link=next.querySelector('a');if(link){link.href='?map=quarry&mode=story&play=1';link.textContent='PLAY CHAPTER 03: REDSTONE QUARRY →';}}
   if(won&&map.id==='quarry'){const next=$('story-next');next.hidden=false;next.querySelector('h3').textContent='04 / The Signal Source';next.querySelector('p').textContent='The Citadel. The command garrison. The end of the trail.';const link=next.querySelector('a');if(link){link.href='?map=citadel&mode=story&play=1';link.textContent='PLAY CHAPTER 04: THE CITADEL →';}}
   {const credits=$('story-credits');if(credits)credits.hidden=!(won&&map.id==='citadel');}
   $('story-panel-time').textContent=clock(s.elapsed);$('story-panel-kills').textContent=g.stats.kills;$('story-panel-stage').textContent=`CHECKPOINT ${s.stage+1} / 4`;
   $('story-radio-log').replaceChildren();for(const entry of log){const row=document.createElement('p'),name=document.createElement('strong');name.textContent=entry.speaker;row.append(name,document.createTextNode(entry.line));$('story-radio-log').append(row);}
   $('story-log-details').hidden=won||!log.length;$('story-resume').hidden=!!r;$('story-retry').hidden=won;$('story-replay').hidden=!won;$('story-replay').textContent=`REPLAY CHAPTER ${chapter.number} ↗`;$('story-frontline').hidden=!won;
   const nextLink=$('story-next').querySelector('a'),hasNext=won&&!$('story-next').hidden&&!!nextLink;
   if(nextLink)nextLink.className=hasNext?'primary':'secondary';$('story-replay').className=hasNext?'secondary':'primary';
  },
  update(){const g=getGame(),s=g.story,playing=getMode()==='play';$('story-hud').hidden=!s||!playing;$('story-radio').hidden=!s||!playing||s.elapsed>radioUntil;if(!s)return;
   $('round').innerHTML=`${s.stage+1} <small>/ 4</small>`;document.querySelector('.round-chip > span').textContent='CHECKPOINT';$('objective').textContent=stages[s.stage].name;$('remaining').textContent=`CH. ${chapter.number}`;$('target-label').textContent='CHAPTER';$('objective-fill').style.width=(s.stage+Math.min(1,g.objectives.progress/stages[s.stage].seconds))/4*100+'%';$('enemy-pressure').textContent=s.stage===2?`${Math.max(0,s.plan.target-g.missionSpawned)+g.enemies.filter(e=>e.hp>0).length} ATTACKERS LEFT · HOLD THE UPLINK`:'FOLLOW THE OBJECTIVE DIAMOND · M FOR MAP';$('timer').textContent=clock(s.elapsed);
   $('story-hud-stage').textContent=`CHAPTER ${chapter.number} / ${chapter.name} · CHECKPOINT ${s.stage+1} / 4`;$('story-checkpoint-flash').hidden=s.elapsed>Number($('story-checkpoint-flash').dataset.until||0);
   $('round-banner').hidden=s.state!=='countdown';if(s.state==='countdown'){$('banner-label').textContent=`BLACK SIGNAL / ${chapter.mapName}`;$('banner-main').textContent=Math.ceil(s.timer);$('banner-detail').textContent='WASD to move · Follow the diamond · Hold F to interact · T to pause';}
  }
 };
}
