import {OpeningFlow,OPENING_DURATION,OPENING_SHOTS} from './opening-flow.js?v=31.6';
const $=id=>document.getElementById(id);
const CAPTIONS=[
 ['04:17 · DISTRICT 09','Nine blocks went silent.'],
 ['CONTROL / MIRA','No evacuation signal. You are going in.'],
 ['BLACK SIGNAL','Hostiles on the ground. Move quiet.'],
 ['OPERATION NBS','Shoot loud.']
];
const safeStorage=name=>{try{return window[name];}catch{return null;}};
export function createOpening({settings,sound,onBegin,onEnd,onEnableAudio}){
 const flow=new OpeningFlow(safeStorage('localStorage'),safeStorage('sessionStorage'));
 const root=$('opening'),shots=[...root.querySelectorAll('.cinema-shot')];
 let lastShot=-1,wasHidden=false,ready=true;
 const reduced=()=>{root.classList.toggle('cinema-reduced',settings.reducedMotion);};
 const audioLabel=()=>{$('opening-audio').textContent=settings.sound?'SOUND ON':'SOUND OFF';$('opening-audio').setAttribute('aria-pressed',String(settings.sound));};
 const caption=index=>{const el=$('opening-caption');if(!el)return;const [kicker,line]=CAPTIONS[Math.min(index,CAPTIONS.length-1)];el.querySelector('span').textContent=kicker;el.querySelector('strong').textContent=line;el.classList.remove('show');void el.offsetWidth;el.classList.add('show');};
 const release=()=>{$('opening-caption')?.classList.remove('show');sound.stopIntro();root.dataset.state='closed';root.hidden=true;document.body.classList.remove('booting','opening-active');$('masthead').inert=false;$('menu').inert=false;onEnd();};
 const finish=()=>{if(flow.finish())release();};
 const play=()=>{
  flow.play();lastShot=-1;reduced();root.dataset.state='playing';root.dataset.shot='ready';
  $('opening-entry').hidden=true;$('opening-skip').textContent='SKIP INTRO  /  ESC';caption(0);
  sound.start();sound.beginIntro();audioLabel();$('opening-skip').focus();update(0);
 };
 const show=()=>{
  onBegin();root.hidden=false;document.body.classList.remove('booting');document.body.classList.add('opening-active');$('masthead').inert=true;$('menu').inert=true;reduced();audioLabel();
 };
 const replay=()=>{show();play();};
 $('opening-enter').onclick=()=>{if(!ready)return;if(flow.seen){flow.finish();sound.start();release();}else play();};
 $('opening-watch').onclick=replay;$('opening-replay').onclick=replay;$('opening-skip').onclick=finish;
 $('opening-audio').onclick=()=>{onEnableAudio(!settings.sound);if(flow.state==='playing'){if(settings.sound){sound.beginIntro();sound.introCue(flow.shot);}else sound.stopIntro();}audioLabel();};
 root.addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();finish();return;}
  if(e.key!=='Tab')return;
  const buttons=[...root.querySelectorAll('button')].filter(b=>!b.disabled&&b.getClientRects().length);
  if(!buttons.length)return;const first=buttons[0],last=buttons.at(-1);
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
 });
 // The brand ident is drawn with CSS; entering the lobby never waits for artwork.
 $('opening-enter').disabled=false;$('opening-enter-label').textContent='ENTER LOBBY';$('opening-loading').textContent='WASD MOVE · MOUSE AIM · CLICK FIRE';
 document.addEventListener('visibilitychange',()=>{wasHidden=true;if(document.hidden)sound.stopIntro();else if(flow.state==='playing'){sound.beginIntro();sound.introCue(flow.shot);}});
 function update(dt){
  if(flow.state!=='playing')return;
  reduced();if(document.hidden||wasHidden){wasHidden=false;return;}
  const ended=flow.tick(dt),index=flow.shot,shot=OPENING_SHOTS[index],progress=(flow.elapsed-shot.at)/(shot.until-shot.at);
  if(index!==lastShot){lastShot=index;root.dataset.shot=shot.name;caption(index);shots.forEach((el,i)=>el.classList.toggle('current',i===(index===3?2:index)));sound.introCue(index);}
  root.style.setProperty('--shot-progress',progress.toFixed(4));root.style.setProperty('--film-progress',flow.elapsed/OPENING_DURATION);
  if(ended)finish();
 }
 return{
  get active(){return flow.state!=='closed';},skip:finish,update,
  auto(direct=false){
   const boot=typeof window!=='undefined'?window.__nbsBoot:null;
   if(boot)boot.ready=true;
   if(!flow.auto(direct)){root.hidden=true;document.body.classList.remove('booting');return;}
   show();root.dataset.state='title';$('opening-entry').hidden=false;$('opening-watch').hidden=false;$('opening-enter-label').textContent='ENTER LOBBY';
   $('opening-loading').textContent='WASD MOVE · MOUSE AIM · CLICK FIRE';
   // Execute a click queued by the inline title-boot script while the
   // engine modules were still downloading.
   const intent=boot?.intent;if(boot)boot.intent=null;
   if(intent==='enter')$('opening-enter').click();
   else if(intent==='watch')replay();
   else $('opening-enter').focus();
  }
 };
}
