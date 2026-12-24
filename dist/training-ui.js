import {TRAINING_DRILLS,RANGE_SPEEDS,cleanRangeRecords,saveRangeRecord,rangeRecordKey,nearbyTrainingStation} from './training.js?v=31.6';
import {MAPS} from './map-catalog.js?v=31.6';
import {weaponById} from './operations.js?v=32.5';
const $=id=>document.getElementById(id),recordStorage='kinetic-training-records-v1';
export function createTrainingUI({map,getGame,getMode,onOpen,onLaunch,onResume,onClear,onRefill}){
 const fresh=new URLSearchParams(location.search).get('fresh')==='1'; // brand-new player simulation: ignore + never write records
 let choice={drill:'precision',distance:10,speed:'regular',infiniteAmmo:true},records={};
 if(!fresh)try{records=cleanRangeRecords(JSON.parse(localStorage.getItem(recordStorage)||'{}'));}catch{}
 const drill=()=>TRAINING_DRILLS.find(d=>d.id===choice.drill);
 const returnId=MAPS.find(m=>m.id===new URLSearchParams(location.search).get('return'))?.id||'district';
 function cards(id){const element=$(id);element.innerHTML=TRAINING_DRILLS.map((d,i)=>`<button class="range-card ${d.id===choice.drill?'selected':''}" data-drill="${d.id}" aria-pressed="${d.id===choice.drill}"><span class="range-card-number">0${i+1}</span><span><small>${d.tag}</small><b>${d.name}</b><span>${d.description}</span></span></button>`).join('');for(const b of element.children)b.onclick=()=>{choice.drill=b.dataset.drill;if(id==='training-menu-options')menu();else controls();};}
 function options(){return{...choice,distance:Number($('range-distance').value),speed:$('range-speed').value,infiniteAmmo:$('range-unlimited').checked};}
 function controls(){cards('range-options');$('range-distance-label').hidden=choice.drill!=='precision';$('range-speed-label').hidden=!['tracking','reflex'].includes(choice.drill);$('range-drill-detail').textContent=drill().description+(choice.drill==='reflex'?' 3-second countdown. Bullets only; weapon locked during the drill. Pausing also pauses the timer.':'');$('range-launch').firstChild.textContent=choice.drill==='reflex'?'START 30-SECOND DRILL ':'BEGIN SESSION ';}
 function menu(){
  $('training-link').href='?map=training&return='+map.id;
  if(!map.training)return;
  document.querySelector('.round-chip > span').textContent='RANGE';
  $('campaign-board').hidden=true;$('training-menu').hidden=false;$('training-link').hidden=true;$('practice').hidden=true;
  document.querySelector('.difficulty-row').hidden=true;document.querySelector('.mode-tag').textContent='RANGE';
  $('menu-location').textContent='TRAINING GROUND / SOLO PRACTICE';document.querySelector('.menu-copy h1').innerHTML='NBS<span>TRAINING GROUND</span>';document.querySelector('.tagline').textContent='Find your rhythm.';document.querySelector('.intro').innerHTML='Aim. Track. Control. Repeat.<br>Your own space to get better.';
  $('survival-note').textContent='Safe training · no incoming damage';$('deployment-name').textContent=drill().name.toUpperCase();$('deployment-detail').textContent='ALL SIX WEAPONS · '+drill().tag;$('start').disabled=false;$('start').querySelector('span').textContent='ENTER TRAINING GROUND';$('range-return').href='?map='+returnId;cards('training-menu-options');
 }
 $('range-menu-button').onclick=()=>onOpen();$('range-refill').onclick=onRefill;$('range-close').onclick=onResume;$('range-clear').onclick=onClear;$('range-launch').onclick=()=>{choice=options();onLaunch(choice);};
 for(const id of ['range-distance','range-speed','range-unlimited'])$(id).onchange=()=>{choice=options();};
 return{
  menu,options:()=>({...choice}),
  show(station){const t=getGame().training;if(!t)return;choice={drill:station||t.drill,distance:t.distance,speed:t.speed,infiniteAmmo:t.infiniteAmmo};$('range-distance').value=choice.distance;$('range-speed').value=choice.speed;$('range-unlimited').checked=choice.infiniteAmmo;controls();
   const r=t.result;$('range-result').hidden=!r;if(r){const key=rangeRecordKey(r.weapon,r.speed),best=records[key];$('range-result-title').textContent=`DRILL COMPLETE · ${r.score} POINTS`;$('range-result-detail').textContent=`${r.targets} targets · ${r.headshots} headshots · ${r.accuracy}% accuracy · ${r.missed} escaped`;$('range-record').textContent=`${weaponById(r.weapon).name} / ${RANGE_SPEEDS[r.speed].label} · BEST ${best?.score||0} PTS`;}
  },
  completed(result){records=saveRangeRecord(records,result);if(!fresh)try{localStorage.setItem(recordStorage,JSON.stringify(records));}catch{}},
  update(){const g=getGame(),t=g.training;$('range-hud').hidden=!t||getMode()!=='play';if(!t)return;
   const definition=TRAINING_DRILLS.find(d=>d.id===t.drill),s=t.stats,utility=t.drill==='grenade',accuracy=s.shots?Math.round(s.hits/s.shots*100):0;
   $('practice-badge').hidden=true;$('range-title').textContent=definition.name;$('objective').textContent=definition.name;$('round').textContent='TG';$('remaining').textContent=t.drill==='reflex'?Math.ceil(t.remaining)+'s':'FREE';$('target-label').textContent=t.drill==='reflex'?'TIME LEFT':'PRACTICE';$('enemy-pressure').textContent='100 HP TARGETS · B REFILL · T STATIONS';$('objective-fill').style.width=t.drill==='reflex'?(1-t.remaining/30)*100+'%':'0%';
   $('range-targets').textContent=utility?t.lastBlast?.score??'—':s.targets;$('range-targets-label').textContent=utility?'LAST THROW':'TARGETS';$('range-accuracy').textContent=utility?t.lastBlast? t.lastBlast.distance.toFixed(1)+'m':'—':accuracy+'%';$('range-accuracy-label').textContent=utility?'FROM CENTRE':'ACCURACY';$('range-heads').textContent=utility?g.player.frags:s.headshots;$('range-heads-label').textContent=utility?'FRAGS READY':'HEADSHOTS';$('range-damage').textContent=utility?g.player.smokes:Math.round(s.damage);$('range-damage-label').textContent=utility?'SMOKES READY':'DAMAGE';
   $('range-feedback').textContent=utility?t.lastBlast?`${t.lastBlast.label} RING · ${t.lastBlast.score===100?'BULLSEYE':t.lastBlast.score?'INSIDE THE RING':'ADJUST YOUR THROW'}`:'V frag · G smoke. Aim for the floor rings.':t.lastHit?`${t.lastHit.head?'HEAD':'BODY'} · ${t.lastHit.damage} DMG · ${t.lastHit.distance} M`:'Fire at a target to measure your shot.';
   const best=records[rangeRecordKey(g.player.weapon,t.speed)];$('range-rules').textContent=(t.infiniteAmmo?'UNLIMITED AMMO':'MAGAZINE RELOADS')+' · '+(t.drill==='reflex'?`BEST ${best?.score||0} PTS`:t.drill==='precision'?'RECOIL WALL TO YOUR LEFT':'B REFILLS EQUIPMENT');$('recovery-state').textContent='SAFE RANGE · DAMAGE DISABLED';if(t.infiniteAmmo)$('ammo-state').textContent='UNLIMITED AMMO · T TO CHANGE';
   if(t.countdown>0){$('round-banner').hidden=false;$('banner-label').textContent='REFLEX DRILL / GET READY';$('banner-main').textContent=Math.ceil(t.countdown);$('banner-detail').textContent='30 seconds. Destroy each target before it drops. Aim for the head.';}
   const station=nearbyTrainingStation(g);$('interact-hint').hidden=!station;if(station){$('interact-name').textContent=station.name.toUpperCase();$('interact-detail').textContent='PRESS F · OPEN THIS STATION';}
  }
 };
}
