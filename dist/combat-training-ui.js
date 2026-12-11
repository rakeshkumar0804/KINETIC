import {COMBAT_PRESSURE,formatCombatTime,nearCombatExit} from './combat-training.js?v=30.1';
import {COMBAT_WORLD} from './world-combat.js?v=30.1';
import {MAPS} from './map-catalog.js?v=30.1';
const $=id=>document.getElementById(id);
export function createCombatTrainingUI({map,getGame,getMode,onOpen,onRestart,onResume,onTitle,onLeave,onRefill}){
 const returnId=MAPS.find(m=>m.id===new URLSearchParams(location.search).get('return'))?.id||'district';
 const rangeUrl='?map=training&return='+returnId,combatUrl='?map=combat&return='+returnId;
 $('combat-training-link').href=combatUrl;$('range-combat-link').href=combatUrl;
 $('combat-back-range').href=rangeUrl;$('combat-panel-range').href=rangeUrl;$('combat-back-missions').href='?map='+returnId;
 $('combat-menu-button').onclick=onOpen;$('combat-retry').onclick=()=>onRestart($('combat-difficulty').value);$('combat-resume').onclick=onResume;$('combat-title').onclick=onTitle;$('combat-leave').onclick=onLeave;$('combat-refill').onclick=onRefill;
 function drawLayout(){
  const c=$('academy-layout').getContext('2d'),s=3.15,ox=134,oz=135;c.clearRect(0,0,520,270);c.fillStyle='#0c202a';c.fillRect(0,0,520,270);c.strokeStyle='#91b3bc28';c.strokeRect(ox-32*s,oz-36*s,64*s,72*s);
  c.fillStyle='#88afbc55';for(const p of [...COMBAT_WORLD.PLATFORMS,...COMBAT_WORLD.RAMPS])c.fillRect(ox+p.x0*s,oz+p.z0*s,(p.x1-p.x0)*s,(p.z1-p.z0)*s);
  for(const b of COMBAT_WORLD.COVER){c.fillStyle=b.kind==='container'?'#6d9ca9':['crate','barricade'].includes(b.kind)?'#edb874':'#b5baa6';c.fillRect(ox+(b.x-b.w/2)*s,oz+(b.z-b.d/2)*s,Math.max(1,b.w*s),Math.max(1,b.d*s));}
  c.fillStyle='#a5efd2';c.beginPath();c.arc(ox,oz+29*s,4,0,7);c.fill();c.font='bold 11px monospace';c.textAlign='center';c.fillText('N',ox,13);
  c.textAlign='left';c.fillStyle='#edbe81';c.font='bold 14px monospace';c.fillText('THE YARD',265,43);c.fillStyle='#a2bbc2';c.font='11px monospace';c.fillText('64 × 72 M',265,64);
  const lines=[['A / BREACH HOUSE','Rooms, doorways, close fights'],['B / CROSSCOURT','Cover and changing angles'],['C / FLANK ROUTE','Containers + a raised deck']];
  lines.forEach(([title,note],i)=>{c.fillStyle='#d9e5df';c.font='bold 11px monospace';c.fillText(title,265,103+i*48);c.fillStyle='#98b3bc';c.font='10px Arial';c.fillText(note,265,121+i*48);});
 }
 const tips=['Move between the breach house, courtyard and raised deck to practise different fights.','H heals · G throws smoke · V throws a frag. Reinforcements keep coming.','The marked EXIT is behind the staging line. Press F there, or T → Leave training.','Get behind cover before using a medkit. Ammo and equipment refill with B every 30 seconds.'];
 return{
  menu(difficulty){if(!map.combatTraining)return;
   const cap=COMBAT_PRESSURE[difficulty]||8;
   $('campaign-board').hidden=true;$('training-menu').hidden=true;$('combat-training-menu').hidden=false;$('training-link').hidden=true;$('practice').hidden=true;$('foundry-tour').hidden=true;
   $('menu-location').textContent='COMBAT ACADEMY / ENDLESS TRAINING';document.querySelector('.menu-copy h1').innerHTML='KINETIC<span>COMBAT ACADEMY</span>';document.querySelector('.tagline').textContent='Stay in the fight.';document.querySelector('.intro').innerHTML='More opponents. No finish line.<br>Train for as long as you want.';document.querySelector('.mode-tag').textContent='ENDLESS';document.querySelector('.round-chip > span').textContent='ENDLESS';
   $('deployment-name').textContent='THE YARD';$('deployment-detail').textContent=`UP TO ${cap} ACTIVE · UNLIMITED REINFORCEMENTS`;$('start').disabled=false;$('start').querySelector('span').textContent='ENTER ENDLESS TRAINING';$('combat-difficulty').value=difficulty;
   $('combat-round-list').innerHTML=`<div><b>${cap}</b><span><strong>A bigger opposing squad</strong><small>Recruit 6 · Standard 8 · Veteran 10 active</small></span></div><div><b>∞</b><span><strong>Your pace. Your session.</strong><small>No kill target or time limit · automatic respawns</small></span></div><div><b>↗</b><span><strong>Leave when you choose</strong><small>T → Leave training · or F at the staging exit</small></span></div>`;drawLayout();
  },
  show(){const g=getGame(),c=g.combat,r=c.result;
   $('combat-panel-title').textContent=r?'Good session.':'Take your time.';
   $('combat-panel-status').textContent=r?'TRAINING / SESSION COMPLETE':'ENDLESS TRAINING / PAUSED';
   $('combat-panel-detail').textContent=`${formatCombatTime(r?.seconds??c.elapsed)} in training · ${g.stats.kills} eliminations · ${c.deaths} respawns · ${r?.accuracy??(g.stats.shots?Math.min(100,Math.round(g.stats.hits/g.stats.shots*100)):0)}% accuracy`;
   $('combat-result-note').textContent=`Best streak: ${c.bestStreak} · ${g.stats.headshots} headshot eliminations. `+(r?'Your session has ended. Start fresh whenever you are ready.':'Your timer is paused. Resume the fight, or leave to see your final results.');
   $('combat-retry').classList.toggle('primary',!!r);$('combat-resume').hidden=!!r;$('combat-leave').hidden=!!r;$('combat-difficulty').value=g.difficulty;$('combat-retry').firstChild.textContent=r?'START A NEW SESSION ':'RESTART SESSION ';
  },
  update(){const g=getGame(),c=g.combat;$('combat-training-hud').hidden=!c||getMode()!=='play';if(!c)return;
   const fighting=c.state==='fighting',respawning=c.state==='respawning',waiting=c.state==='countdown'||respawning,alive=g.enemies.filter(e=>e.hp>0).length,protectedNow=c.protection>0;
   $('practice-badge').hidden=true;$('round').textContent='∞';$('objective').textContent='Train at your own pace';$('remaining').textContent=formatCombatTime(c.elapsed);$('target-label').textContent='TIME IN TRAINING';$('objective-fill').style.width='100%';
   $('enemy-pressure').textContent=waiting?respawning?'YOUR SESSION CONTINUES':'GET READY · MOVE INTO COVER':`${alive} / ${c.plan.cap} ACTIVE · ${g.difficulty.toUpperCase()}`;
   $('combat-live').textContent=`${alive} / ${c.plan.cap}`;$('combat-total').textContent=g.stats.kills;$('combat-streak').textContent=c.streak;$('combat-deaths').textContent=c.deaths;
   $('combat-status').textContent=protectedNow?`SPAWN PROTECTION · ${Math.ceil(c.protection)}s`:fighting?'REINFORCEMENTS ACTIVE':respawning?'BACK IN THE FIGHT SOON':c.result?'SESSION ENDED':'PREPARE TO FIGHT';
   $('combat-tip-text').textContent=respawning?'Your time and eliminations stay. Full health and equipment on respawn.':protectedNow?'Three seconds of protection to move away from staging.':tips[Math.floor(c.elapsed/12)%tips.length];
   $('combat-refill').textContent=c.refillCooldown>0?`B · REFILL IN ${Math.ceil(c.refillCooldown)}s`:'B · REFILL SUPPLIES';$('combat-refill').disabled=!fighting||c.refillCooldown>0;
   $('round-banner').hidden=!waiting;if(waiting){$('banner-label').textContent=respawning?'RESPAWNING / SESSION CONTINUES':'ENDLESS TRAINING / GET READY';$('banner-main').textContent=Math.ceil(c.timer);$('banner-detail').textContent=respawning?'Returning to staging with full health and equipment.':'No time limit. H heals · B refills · T pauses or leaves.';}
   if(nearCombatExit(g)){$('interact-hint').hidden=false;$('interact-name').textContent='LEAVE TRAINING';$('interact-detail').textContent='PRESS F · End your session and see results';}
  }
 };
}
