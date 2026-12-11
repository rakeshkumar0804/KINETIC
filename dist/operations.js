// Authored missions and weapon tuning, shared by the simulation and interface.
import {CAMPAIGN_EXPANSION} from './campaign-expansion.js?v=30.0';
import {MAP,MAP_MISSIONS} from './world.js?v=30.0';
export const MISSIONS = MAP_MISSIONS ? MAP_MISSIONS.map(m=>({...m})) : [
 {id:'breach',name:'First breach',area:'Deployment / Cargo maze',target:10,cap:4,threat:1,spawn:{x:0,z:46,yaw:0},focus:{x:0,z:20},brief:'Break the perimeter. Clear the cargo approaches and establish a foothold.',intel:'Rifle patrols with light rushers. Use the containers to isolate a fight.'},
 {id:'ironworks',name:'Ironworks',area:'West passage / Foundry',target:15,cap:5,threat:2,spawn:{x:-40,z:8,yaw:0},focus:{x:-31,z:-19},brief:'Push up the west passage and dismantle the foundry defence.',intel:'Furnace cover splits the hall. Take the service ramp or flank through the north exit.'},
 {id:'relay',name:'Relay blackout',area:'Relay / Pump yard',target:20,cap:6,threat:3,spawn:{x:10,z:22,yaw:0},focus:{x:9,z:-9},brief:'Take the centre of the district. Control the relay and its service lanes.',intel:'Marksmen cover the long approaches. Smoke lets you cross their sightlines.'},
 {id:'freight',name:'Freight lockdown',area:'East warehouse / Service deck',target:25,cap:7,threat:4,spawn:{x:41,z:-20,yaw:0},focus:{x:30,z:-34},brief:'Breach the freight depot and clear the eastern reinforcement route.',intel:'Armoured gunners join the defence. They can survive a rifle headshot.'},
 {id:'last-stand',name:'Last stand',area:'North dock / Entire district',target:30,cap:8,threat:5,spawn:{x:0,z:-43,yaw:Math.PI},focus:{x:0,z:-21},brief:'Start on the high ground. Defeat the final counterattack and secure Sector 09.',intel:'Mixed squads, faster reactions, sustained pressure. Keep a retreat route open.'}
];
// Stable mission IDs retain existing unlocks; field tasks add reasons to use the
// interiors and routes rather than waiting for every opponent at insertion.
if(!MAP_MISSIONS){
 const task=(kind,label,x,z,seconds=3,y=0)=>({kind,label,x,z,y,seconds,radius:kind==='hold'?5:2.5});
 const assignments=[
  {tasks:[task('intel','Recover the relay key',0,-1)],extraction:{x:-34,z:-10,label:'Foundry rendezvous'}},
  {tasks:[task('sabotage','Disable the furnace feed',-28,-20)],extraction:{x:-34,z:-36,label:'Foundry north exit'}},
  {tasks:[task('sabotage','Shut down the relay',0,-7),task('hold','Secure the pump yard',22,10,10)],extraction:{x:35,z:-10,y:2.8,label:'Service deck pickup'}},
  {tasks:[task('intel','Recover freight records',33,-38),task('sabotage','Disable depot communications',41,-42)],extraction:{x:0,z:-33,label:'North loading lane'}},
  {tasks:[task('hold','Transmit the district clearance',0,-42,12,3.6)],extraction:{x:0,z:46,label:'Deployment extraction'}}
 ];
 MISSIONS.forEach((mission,i)=>Object.assign(mission,assignments[i]));
}
if(CAMPAIGN_EXPANSION[MAP.id])MISSIONS.push(...CAMPAIGN_EXPANSION[MAP.id]);
export const WEAPONS = [
 {id:'rifle',name:'K-30',type:'ASSAULT RIFLE',tag:'BALANCED',key:'1',mode:'AUTO',magazine:30,reserve:150,maxReserve:210,interval:.105,reload:1.85,damage:36,headDamage:100,pellets:1,spread:.005,adsSpread:.0018,moveSpread:.008,falloff:55,minDamage:.65,recoil:.065,kick:.006,zoom:23,color:'#a4bd8c',ammoLabel:'5.56 × 45 MM',description:'Three-hit rifle power, controlled bursts and a clean reflex sight.'},
 {id:'smg',name:'V-9',type:'SUBMACHINE GUN',tag:'FAST / CLOSE',key:'2',mode:'AUTO',magazine:40,reserve:200,maxReserve:280,interval:.065,reload:1.5,damage:26,headDamage:58,pellets:1,spread:.011,adsSpread:.004,moveSpread:.006,falloff:19,minDamage:.38,recoil:.038,kick:.0035,zoom:19,color:'#77c9ca',ammoLabel:'9 × 19 MM',description:'Four body hits at close range. Fast handling; damage drops beyond 19 metres.'},
 {id:'shotgun',name:'B-8',type:'PUMP SHOTGUN',tag:'BREACH / CLOSE',key:'3',mode:'PUMP',magazine:8,reserve:32,maxReserve:48,interval:.5,reload:4.15,reloadStart:.3,shellTime:.45,reloadEnd:.25,damage:20,headDamage:28,pellets:8,spread:.047,adsSpread:.026,moveSpread:.012,falloff:10,minDamage:.15,recoil:.11,kick:.019,zoom:16,color:'#e7a368',ammoLabel:'12 GA · 8 PELLETS',description:'Fast pump cycle, tight aimed buckshot. Hold fire for follow-up shots; interrupt shell reloads.'},
 {id:'marksman',name:'M-14',type:'MARKSMAN RIFLE',tag:'PRECISION / LONG',key:'4',mode:'SEMI',magazine:12,reserve:60,maxReserve:84,interval:.34,reload:2.25,damage:78,headDamage:175,pellets:1,spread:.014,adsSpread:.0004,moveSpread:.018,falloff:100,minDamage:.85,recoil:.095,kick:.013,zoom:44,color:'#c5adce',ammoLabel:'7.62 × 51 MM',description:'78-damage body shots with extra impact against armour. Click once for each round.'},
 {id:'lmg',name:'M-60',type:'LIGHT MACHINE GUN',tag:'SUPPRESS / SUSTAIN',key:'5',mode:'AUTO',magazine:60,reserve:180,maxReserve:300,interval:.125,reload:2.9,damage:34,headDamage:85,pellets:1,spread:.009,adsSpread:.0032,moveSpread:.014,falloff:52,minDamage:.6,recoil:.078,kick:.007,zoom:21,color:'#d8a66e',ammoLabel:'7.62 × 51 MM',description:'60-round belt box for sustained suppression. Slower reload; stays steady across lanes.'},
 {id:'sidearm',name:'P-9',type:'TACTICAL SIDEARM',tag:'SUPPRESSED / FAST',key:'6',mode:'SEMI',magazine:15,reserve:75,maxReserve:120,interval:.14,reload:1.25,damage:32,headDamage:78,pellets:1,spread:.007,adsSpread:.0015,moveSpread:.004,falloff:24,minDamage:.45,recoil:.032,kick:.0045,zoom:16,color:'#8fd3b8',ammoLabel:'9 × 19 MM SUPP',description:'Fast-draw suppressed pistol with crisp handling and quick reloads.'}
];
export const weaponById=id=>WEAPONS.find(w=>w.id===id)||WEAPONS[0];
const extendedCapacity={rifle:40,smg:50,shotgun:10,marksman:20,lmg:90,sidearm:22};
const extendedReload={rifle:.2,smg:.18,shotgun:.3,marksman:.25,lmg:.35,sidearm:.15};
const EXTENDED_WEAPONS=Object.fromEntries(WEAPONS.map(w=>[w.id,{...w,magazine:extendedCapacity[w.id],reload:w.shellTime?w.reloadStart+extendedCapacity[w.id]*w.shellTime+w.reloadEnd:w.reload+extendedReload[w.id],baseMagazine:w.magazine,extended:true}]));
export const configuredWeapon=(id,extended=false)=>extended?EXTENDED_WEAPONS[weaponById(id).id]:weaponById(id);
export const missionAt=index=>MISSIONS[Math.max(0,Math.min(MISSIONS.length-1,index))];
export const DIFFICULTIES={recruit:{label:'Recruit',damage:.7,accuracy:1.5,reaction:1.35,attackers:2,attackSpacing:.38},standard:{label:'Standard',damage:1,accuracy:1,reaction:1,attackers:3,attackSpacing:.24},veteran:{label:'Veteran',damage:1.3,accuracy:.78,reaction:.8,attackers:4,attackSpacing:.14}};
export function cleanProgress(raw){const result={version:1,completed:{}};if(!raw||raw.version!==1)return result;for(const level of Object.keys(DIFFICULTIES)){const data=raw.completed?.[level];if(!data||typeof data!=='object')continue;result.completed[level]={};for(const m of MISSIONS){const r=data[m.id];if(r&&Number.isFinite(r.score)&&Number.isFinite(r.seconds)&&r.seconds>=0)result.completed[level][m.id]={score:Math.max(0,Math.round(r.score)),seconds:r.seconds};}}return result;}
export function unlockedMission(progress,difficulty){const done=progress.completed?.[difficulty]||{};let n=0;while(n<MISSIONS.length-1&&done[MISSIONS[n].id])n++;return n;}
export function recordMission(progress,difficulty,index,score,seconds){const next=cleanProgress(progress),id=missionAt(index).id;next.completed[difficulty]??={};const old=next.completed[difficulty][id];if(!old||score>old.score)next.completed[difficulty][id]={score,seconds};return next;}
