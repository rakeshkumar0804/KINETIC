import {buildAfterActionReport,renderAfterActionReport} from './after-action.js?v=31.6';
import {ShoulderCamera,thirdPersonLookTarget,thirdPersonClearanceSafe} from './perspective.js?v=31.6';
import {buildPlayerView} from './player-view.js?v=33.9';
import {drawMapCard,drawMapBanner} from './map-preview.js?v=34.7';
import {createLobbyUI} from './lobby.js?v=35.0';
import {playDestination,STORY_MAPS} from './lobby-navigation.js?v=35.0';
import {createTouchControls,isTouchDevice} from './touch.js?v=31.6';
import {createStoryUI} from './story-ui.js?v=34.9';
import {STORY_CHAPTERS,STORY_ORDER,storyChapterAccess} from './story.js?v=34.9';
import {createOpening} from './opening.js?v=33.9';
import {createFrontlineUI} from './frontline-ui.js?v=34.9';
import {finishFrontline} from './frontline.js?v=31.6';
import {CITADEL} from './world-citadel.js?v=31.6';
import {SUBSTATION} from './world-substation.js?v=31.6';
import {startTraining,refillTraining,nearbyTrainingStation} from './training.js?v=31.6';
import {buildTrainingTargets} from './training-view.js?v=33.5';
import {createCombatTrainingUI} from './combat-training-ui.js?v=32.8';
import {finishCombatTraining,refillCombatTraining,nearCombatExit} from './combat-training.js?v=31.6';
import {createTrainingUI} from './training-ui.js?v=34.5';
import {AdaptiveResolution,ShadowBudget,renderProfile,buildLocalLighting} from './render-budget.js?v=31.6';
import {FrameMeter} from './frame-meter.js?v=31.6';
import {buildAgentModels} from './agents-view.js?v=31.6';
import {enemyProfile} from './enemy-profiles.js?v=31.6';
import {buildExplosionView} from './explosion-view.js?v=31.6';
import {buildSmokeView} from './smoke-view.js?v=31.6';
import {smokeVolume,smokeExposure,smokeObscures} from './smoke.js?v=31.6';
import {buildObjectiveView} from './objective-view.js?v=33.5';
import {updateObjectiveUI,drawObjectiveMap} from './objective-ui.js?v=33.5';
import { SPAWNS } from './world.js?v=31.6';
import * as THREE from './vendor/three.module.js';
import { RULES, ARENA, COVER, ZONES, PLATFORMS, RAMPS, floorHeight, zoneAt, MISSIONS, WEAPONS, weaponById, currentWeapon, currentMission, advanceMission, switchWeapon, createGame, step, shoot, reload, dash, heal, throwSmoke, throwFrag, resupply, nearbySupply, nearbyObjective, objectiveGoal, traceShot, worldDistance, direction, eye, lineOfSight } from './engine.js?v=33.5';
import { buildLevel,buildDistrict } from './level.js?v=34.8';
import {buildExpedition} from './expedition-view.js?v=34.8';
import {buildCitadel} from './citadel-view.js?v=33.5';
import {buildSubstation} from './substation-view.js?v=33.5';
import {buildBallistics} from './ballistics-view.js?v=31.6';
import { CombatAudio,acousticSpace } from './audio.js?v=31.6';
import { cleanProgress, unlockedMission, recordMission, DIFFICULTIES, configuredWeapon } from './operations.js?v=32.5';
import { buildWeaponModels } from './weapons-view.js?v=32.4';
import { MovementInput, keyCode, DEFAULT_BINDS, BIND_LABELS, formatBind } from './input.js?v=35.0';
import {MAP,ROOFS} from './world.js?v=31.6';
import {handlingFor} from './combat-feel.js?v=31.9';
import {rockOutline} from './rock-shape.js?v=31.6';
import {MAPS,progressStorageKey} from './map-catalog.js?v=31.6';
import * as districtLayout from './world-district.js?v=31.6';
import {HARBOR,QUARRY} from './world-expeditions.js?v=31.6';
const $=id=>document.getElementById(id),canvas=$('world');
document.body.classList.toggle('training-world',MAP.training===true);
document.body.classList.toggle('combat-training-world',MAP.combatTraining===true);
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});}catch(e){$('error').hidden=false;throw e;}
renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;renderer.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene();scene.background=new THREE.Color('#7e8585');scene.fog=new THREE.FogExp2('#7e8585',.008);
const camera=new THREE.PerspectiveCamera(76,innerWidth/innerHeight,.045,230);camera.rotation.order='YXZ';scene.add(camera);
let lastFrameTime=performance.now();const frameMeter=new FrameMeter();
const resolution=new AdaptiveResolution(),shadowBudget=new ShadowBudget();
const settings={adaptiveResolution:true,performance:false,sensitivity:1,fov:76,touchControls:'auto',quality:'balanced',reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches,sound:true,music:.35,effects:.8,difficulty:'standard',peekMode:'toggle',weapon:'rifle',extendedMags:true,perspective:'fpp',shoulder:1,binds:{...DEFAULT_BINDS}};
const bootParams=new URLSearchParams(location.search);
// Recording mode: ?hud=0 starts with the HUD hidden; U toggles it in play.
// Session-only on purpose — never saved, so a normal visit always has a HUD.
let hudHidden=bootParams.get('hud')==='0';
const applyHudVisibility=()=>{document.body.classList.toggle('hud-hidden',hudHidden);const t=$('hud-toggle');if(t)t.checked=hudHidden;};
const FRESH_SIM=bootParams.get('fresh')==='1';
const AUTOSTART=bootParams.get('play')==='1'?'play':bootParams.get('practice')==='1'?'practice':null;
const DIRECT_LOBBY=bootParams.get('lobby')==='1'||!!AUTOSTART;
if(AUTOSTART||DIRECT_LOBBY){const u=new URL(location.href);u.searchParams.delete('play');u.searchParams.delete('practice');u.searchParams.delete('lobby');history.replaceState(null,'',u);} // ?fresh=1: brand-new player — saved settings/progress ignored, nothing written back
if(!FRESH_SIM)try{const savedSettings=JSON.parse(localStorage.getItem('kinetic-combat-settings')||'{}');if(savedSettings&&typeof savedSettings==='object'&&!Array.isArray(savedSettings))Object.assign(settings,savedSettings);}catch{}
const clampSetting=(value,min,max,fallback)=>Number.isFinite(value)?Math.min(max,Math.max(min,value)):fallback;
settings.sensitivity=clampSetting(settings.sensitivity,.3,2.5,1);settings.fov=clampSetting(settings.fov,65,100,76);settings.music=clampSetting(settings.music,0,1,.35);settings.effects=clampSetting(settings.effects,0,1,.8);
settings.quality=['high','balanced','low'].includes(settings.quality)?settings.quality:'balanced';settings.touchControls=['auto','on','off'].includes(settings.touchControls)?settings.touchControls:'auto';settings.peekMode=['toggle','hold'].includes(settings.peekMode)?settings.peekMode:'toggle';
for(const key of['adaptiveResolution','performance','reducedMotion','sound'])settings[key]=settings[key]===true;
settings.binds={...DEFAULT_BINDS,...(settings.binds&&typeof settings.binds==='object'?settings.binds:{})};
const bind=action=>settings.binds[action]||DEFAULT_BINDS[action];
if(!DIFFICULTIES[settings.difficulty])settings.difficulty='standard';settings.weapon=weaponById(settings.weapon).id;settings.extendedMags=settings.extendedMags!==false;
settings.perspective=settings.perspective==='tpp'?'tpp':'fpp';settings.shoulder=settings.shoulder===-1?-1:1;
const progressKey=progressStorageKey(MAP.id);
let progress=cleanProgress(null);if(!FRESH_SIM)try{progress=cleanProgress(JSON.parse(localStorage.getItem(progressKey)||'null'));}catch{}
let selectedMission=unlockedMission(progress,settings.difficulty);
const saveSettings=()=>{if(FRESH_SIM)return;try{localStorage.setItem('kinetic-combat-settings',JSON.stringify(settings));}catch{}};
const sound=new CombatAudio(settings);sound.setMap(MAP.id);
let game=createGame(),mode='menu',panelFrom='menu',time=0,lastUi=0,toastUntil=0,zonePromptUntil=0,hintsShownAt=0,recoil=0,wallPull=0,footsteps=0,lookDragging=false,fireHeld=false,aimHeld=false,aimBlend=0,hitUntil=0,killUntil=0,damageUntil=0,lockWasActive=false,endAt=0,peekToggle=0,healUntil=0,sprintBlend=0,missionTelemetry={weapons:{}},scopeZoom=4,scopeZoomDisplay=4,scopeClear=false,reflexZoom=1;
const SCOPE_ZOOMS=[1.5,2,4,6,8];
const stepScopeZoom=dir=>{const i=SCOPE_ZOOMS.indexOf(scopeZoom);const next=SCOPE_ZOOMS[Math.max(0,Math.min(SCOPE_ZOOMS.length-1,(i<0?1:i)+dir))];if(next!==scopeZoom){scopeZoom=next;say(`SCOPE ${scopeZoom}×`,1.1);}};
if(typeof window!=='undefined'&&window.__kineticDebugEnabled){
 window.__kineticSetLook=(yaw=0,pitch=0)=>{
  game.player.yaw=Number(yaw)||0;
  game.player.pitch=THREE.MathUtils.clamp(Number(pitch)||0,-1.35,1.35);
  game.player.recoilYaw=0;game.player.recoilPitch=0;
 };
}
function resetMissionTelemetry(){missionTelemetry={weapons:{}};}
function showAfterActionReport(rootId,result=null){
 const index=Number.isInteger(result?.index)?result.index:game.missionIndex,mission=MISSIONS[index]||currentMission(game),base=game.missionStart||{},delta=k=>Math.max(0,(Number(game.stats[k])||0)-(Number(base[k])||0));
 const report=buildAfterActionReport({mission:mission.name,map:MAP.name,difficulty:game.difficulty,seconds:result?.seconds??game.missionTime,
  score:result?.score??delta('score'),shots:result?.shots??missionTelemetry.shots??0,hits:result?.hits??missionTelemetry.hits??0,
  kills:result?.kills??game.missionKills,headshots:result?.headshots??delta('headshots'),health:result?.health??game.player.hp,
  objectivesCompleted:result?.objectives??game.objectives.index,objectivesTotal:mission.tasks.length,missionTarget:mission.target,
  damageTaken:delta('damage'),distance:delta('distance'),healed:delta('healed'),barrelKills:delta('barrelKills'),weaponStats:missionTelemetry.weapons});
 renderAfterActionReport($(rootId),report);
}
const rangeUI=createTrainingUI({map:MAP,getGame:()=>game,getMode:()=>mode,onOpen:openRange,onLaunch:launchRange,onResume:resume,onClear:()=>{ballistics.clear();say('BULLET MARKS CLEARED');},onRefill:()=>{refillTraining(game);consumeEvents();canvas.focus();}});
const combatUI=createCombatTrainingUI({map:MAP,getGame:()=>game,getMode:()=>mode,onOpen:openCombat,onRestart:difficulty=>start(true,0,'deployment',difficulty),onResume:resume,onTitle:title,onLeave:()=>{finishCombatTraining(game);consumeEvents();updateHud();},onRefill:()=>{refillCombatTraining(game);consumeEvents();updateHud();}});
const frontlineUI=createFrontlineUI({map:MAP,getGame:()=>game,getMode:()=>mode,onOpen:openFrontline,onResume:resume,onBank:()=>{finishFrontline(game);consumeEvents();updateHud();},onRestart:()=>start(),onTitle:title,onModeChange:renderMenu});
const storyUI=createStoryUI({map:MAP,getGame:()=>game,getMode:()=>mode,getDifficulty:()=>settings.difficulty,onStart:()=>start(),onResume:resume,onTitle:title,onOpen:openStory,onFrontline:()=>{frontlineUI.choose('frontline');title();},sound});
const MAP_LAYOUTS={district:districtLayout,harbor:HARBOR,quarry:QUARRY,citadel:CITADEL,substation:SUBSTATION};
const bannerCache=new Map(),capturedPreviews=new Set();
// Real captures persist across visits (versioned; ~100KB WebP each).
for(const m of MAPS){try{const saved=localStorage.getItem('nbs-map-capture-34.8-'+m.id);if(saved&&saved.startsWith('data:image/')){bannerCache.set(m.id,saved);capturedPreviews.add(m.id);}}catch{}}
function mapBanner(id){
 // Instant fallback: canvas scene from layout data. A real in-game capture
 // (captureMapPreview, idle-scheduled) replaces it as soon as it renders.
 if(!bannerCache.has(id)){
  try{
   const c=document.createElement('canvas');c.width=1600;c.height=560;
   drawMapBanner(c,MAP_LAYOUTS[id],MAPS.find(m=>m.id===id));
   bannerCache.set(id,c.toDataURL('image/webp',.9));
  }catch{bannerCache.set(id,null);}
 }
 return bannerCache.get(id);
}
// Real preview captures: build each non-loaded map's actual world in an
// isolated scene (own materials/helpers, so the loaded game is untouched),
// render it from the same authored camera as the loaded-map capture, keep
// the image, dispose everything. One map per idle slice, never during play.
function captureMapPreview(id){
 const map=MAPS.find(m=>m.id===id);if(!map||capturedPreviews.has(id))return;
 const previewScene=new THREE.Scene();
 previewScene.background=new THREE.Color('#7e8585');previewScene.fog=new THREE.FogExp2('#7e8585',.008);
 const mats={};
 const pmat=(name,color,metalness=.1,roughness=.7,emissive=null,intensity=1)=>mats[name]=new THREE.MeshStandardMaterial({color,metalness,roughness,...(emissive?{emissive,emissiveIntensity:intensity}:{})});
 pmat('steel','#46545b',.25,.72);pmat('dark','#263238',.18,.7);pmat('edge','#7d8989',.35,.55);pmat('wall','#b5b1a2',.05,.95);
 pmat('floor','#a3a59a',.05,.94);pmat('light','#f3f4c1',.1,.45,'#f3f4c1',3);
 pmat('lime','#d6fa7c',.35,.4,'#b9eb67',2);pmat('orange','#de8644',.4,.55,'#c56c30',.35);pmat('red','#ee603b',.25,.6,'#ff5734',2);
 pmat('teal','#9fe3cf',.3,.35,'#94d9be',1.6);pmat('pale','#aab6a0',.35,.6);pmat('black','#0c1712',.3,.8);
 const unitBox=new THREE.BoxGeometry(1,1,1);
 const pbox=(x,y,z,w,h,d,material=mats.steel,parent=previewScene)=>{const o=new THREE.Mesh(unitBox,material);o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;};
 const pcyl=(x,y,z,r,height,material=mats.steel,parent=previewScene,segments=20)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,height,segments),material);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;};
 const pring=(x,y,z,r,t,material,parent=previewScene)=>{const o=new THREE.Mesh(new THREE.TorusGeometry(r,t,8,40),material);o.position.set(x,y,z);parent.add(o);return o;};
 const plabel=(text,x,y,z,w=4,h=.65,color='#dbe6c9',bg=null,size=70)=>{
  const c=document.createElement('canvas');c.width=1024;c.height=Math.max(96,Math.round(1024*h/w));const ctx=c.getContext('2d');
  if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);}ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`bold ${size}px Arial`;ctx.fillText(text,512,c.height/2);
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
  const geo=new THREE.PlaneGeometry(w,h),m=new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:THREE.FrontSide});
  const g=new THREE.Group();const front=new THREE.Mesh(geo,m);const back=new THREE.Mesh(geo,m);back.rotation.y=Math.PI;back.position.z=-.02;g.add(front,back);g.position.set(x,y,z);previewScene.add(g);return g;
 };
 const args={THREE,scene:previewScene,box:pbox,cylinder:pcyl,ring:pring,label:plabel,mat:pmat,materials:mats,rotors:[],hazardMat:new THREE.MeshStandardMaterial({color:'#a9b58b',roughness:.85}),layout:MAP_LAYOUTS[id],mapId:id};
 const size=renderer.getSize(new THREE.Vector2()),ratio=renderer.getPixelRatio();
 try{
  const built=id==='district'?buildDistrict(args):id==='citadel'?buildCitadel(args):id==='substation'?buildSubstation(args):buildExpedition(args);
  const view=map.camera,previewCamera=new THREE.PerspectiveCamera(63,2.7,.045,420);
  previewCamera.position.set(view.x,view.y,view.z);previewCamera.lookAt(view.tx,view.ty,view.tz);
  built?.environment?.update?.(0,previewCamera,false);
  renderer.setPixelRatio(1);renderer.setSize(1080,400,false);
  renderer.shadowMap.enabled=true;renderer.shadowMap.needsUpdate=true;
  renderer.render(previewScene,previewCamera);
  const shot=canvas.toDataURL('image/webp',.88);
  bannerCache.set(id,shot);
  capturedPreviews.add(id);
  try{localStorage.setItem('nbs-map-capture-34.8-'+id,shot);}catch{}
  if(mode==='menu')lobby.render();
 }catch{/* canvas fallback already cached */}
 finally{
  renderer.setPixelRatio(ratio);renderer.setSize(size.x,size.y,false);shadowBudget.invalidate();
  previewScene.traverse(o=>{o.geometry?.dispose?.();const ms=Array.isArray(o.material)?o.material:o.material?[o.material]:[];for(const m of ms){m.map?.dispose?.();m.bumpMap?.dispose?.();m.dispose?.();}});
 }
}
let previewQueue=null;
function scheduleMapPreviews(){
 if(previewQueue||MAP.training||MAP.combatTraining)return;
 previewQueue=MAPS.map(m=>m.id).filter(id=>id!==MAP.id);
 const step=()=>{
  if(!previewQueue.length)return;
  if(mode==='play'){setTimeout(step,1500);return;} // never hitch gameplay
  const id=previewQueue.shift();
  const run=()=>{captureMapPreview(id);setTimeout(step,350);};
  if(typeof requestIdleCallback==='function')requestIdleCallback(run,{timeout:2500});else setTimeout(run,350);
 };
 setTimeout(step,600);
}
const lobby=createLobbyUI({map:MAP,settings,getRunMode:()=>frontlineUI.options().runMode,getStartHere:()=>frontlineUI.options().startHere,sound,getMapPreview:id=>({src:mapBanner(id),captured:capturedPreviews.has(id)}),onWeaponSelect:id=>{settings.weapon=id;saveSettings();renderMenu();}});
let introTracerAt=0,introLight=null;
function populateIntroSquad(){
 if(MAP.training||MAP.combatTraining||game.enemies.length>=10)return;
 const roles=['rifleman','rusher','marksman','heavy','grenadier','breacher'];
 // Intro patrols gather near the camera target so "Hostiles on the ground" reads on screen.
 const focus=MAP.camera,near=[...SPAWNS].sort((a,b)=>Math.hypot(a.x-focus.tx,a.z-focus.tz)-Math.hypot(b.x-focus.tx,b.z-focus.tz));
 for(let i=0;i<near.length&&game.enemies.length<8;i++){
  const s=near[i];
  if(game.enemies.some(e=>Math.hypot(e.x-s.x,e.z-s.z)<7))continue;
  const role=roles[i%roles.length];
  game.enemies.push({id:900+i,x:s.x,y:floorHeight(s.x,s.z),z:s.z,yaw:i*.9,vx:0,vz:0,hp:100,maxHp:100,role,state:'patrol',aim:0,deploy:0,hit:0,deadFor:0,reloadTime:0,reloadTotal:2,aimPitch:0,stance:0});
 }
}
let lobbyBootDone=false;
function ensureLobbyBoot(){if(lobbyBootDone)return;lobbyBootDone=true;renderMapPicker();renderMenu();captureLobbyMap();scheduleMapPreviews();}
const opening=createOpening({settings,sound,onEnableAudio:enabled=>setAudio(enabled),onBegin:()=>{ensureLobbyBoot();lobby.close(false);populateIntroSquad();mode='opening';$('menu').hidden=true;},onEnd:()=>{ensureLobbyBoot();mode='menu';$('menu').hidden=false;lastFrameTime=performance.now();lobby.render();$('start').focus();}});
const keys=new MovementInput(),bots=new Map(),drops=new Map(),rotors=[],cacheMeshes=new Map(),barrelMeshes=new Map();
const temp=new THREE.Vector3(),temp2=new THREE.Vector3(),muzzleWorld=new THREE.Vector3();
const materials={};
function mat(name,color,metalness=.1,roughness=.7,emissive=null,intensity=1){return materials[name]=new THREE.MeshStandardMaterial({color,metalness,roughness,...(emissive?{emissive,emissiveIntensity:intensity}:{})});}
mat('steel','#46545b',.25,.72);mat('dark','#263238',.18,.7);mat('edge','#7d8989',.35,.55);mat('wall','#b5b1a2',.05,.95);
mat('floor','#a3a59a',.05,.94);mat('light','#f3f4c1',.1,.45,'#f3f4c1',3);
mat('lime','#d6fa7c',.35,.4,'#b9eb67',2);mat('orange','#de8644',.4,.55,'#c56c30',.35);mat('red','#ee603b',.25,.6,'#ff5734',2);
mat('teal','#9fe3cf',.3,.35,'#94d9be',1.6);mat('pale','#aab6a0',.35,.6);mat('black','#0c1712',.3,.8);
const boxGeometry=new THREE.BoxGeometry(1,1,1);
function box(x,y,z,w,h,d,material=materials.steel,parent=scene){const o=new THREE.Mesh(boxGeometry,material);o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
function cylinder(x,y,z,r,height,material=materials.steel,parent=scene,segments=20){const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,height,segments),material);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
function ring(x,y,z,r,t,material,parent=scene){const o=new THREE.Mesh(new THREE.TorusGeometry(r,t,8,40),material);o.position.set(x,y,z);parent.add(o);return o;}
function label(text,x,y,z,w=4,h=.65,color='#dbe6c9',bg=null,size=70){
  const c=document.createElement('canvas');c.width=1024;c.height=Math.max(96,Math.round(1024*h/w));const ctx=c.getContext('2d');
  if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);}ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`bold ${size}px Arial`;ctx.fillText(text,512,c.height/2);
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
  const geo=new THREE.PlaneGeometry(w,h),mat=new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:THREE.FrontSide});
  const m=new THREE.Group();const front=new THREE.Mesh(geo,mat);const back=new THREE.Mesh(geo,mat);back.rotation.y=Math.PI;back.position.z=-.02;m.add(front,back);m.position.set(x,y,z);scene.add(m);return m;
}
function texture(kind){
  const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');
  if(kind==='hazard'){ctx.fillStyle='#b9c17e';ctx.fillRect(0,0,256,256);ctx.fillStyle='#263a2a';for(let x=-256;x<512;x+=64){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+30,0);ctx.lineTo(x+286,256);ctx.lineTo(x+256,256);ctx.fill();}}
  else {ctx.fillStyle='#c0c4bc';ctx.fillRect(0,0,256,256);let seed=19;for(let i=0;i<4000;i++){seed=(seed*16807)%2147483647;const x=seed%256;seed=(seed*16807)%2147483647;ctx.fillStyle=i%2?'#8a9b8655':'#c3cbb522';ctx.fillRect(x,seed%256,1,2);}ctx.strokeStyle='#87928b';ctx.lineWidth=2;ctx.strokeRect(1,1,254,254);ctx.fillStyle='#7c8780';for(const x of [8,248])for(const y of [8,248]){ctx.beginPath();ctx.arc(x,y,2,0,7);ctx.fill();}for(let i=18;i<250;i+=18){ctx.strokeStyle='#c3cbb526';ctx.beginPath();ctx.moveTo(10,i);ctx.lineTo(246,i);ctx.stroke();}}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
const hazardMap=texture('hazard');hazardMap.repeat.set(5,1);
const hazardMat=new THREE.MeshStandardMaterial({map:hazardMap,roughness:.85,color:'#a9b58b'});

const ballistics=buildBallistics({THREE,scene,floorHeight});
const smokeView=buildSmokeView({THREE,scene,camera});
const explosionView=buildExplosionView({THREE,scene,floorHeight});
const agentModels=buildAgentModels({THREE,scene});
const shoulderCamera=new ShoulderCamera();
let thirdPersonActive=false,thirdPersonAutoFallback=false,blastKick=0;
const originalLights=new Set();scene.traverse(o=>{if(o.isLight)originalLights.add(o);});
const {sun,dust,environment}=buildLevel({THREE,scene,box,cylinder,ring,label,mat,materials,rotors,hazardMat});
const authoredLights=[];scene.traverse(o=>{if(o.isPointLight&&!originalLights.has(o))authoredLights.push(o);});
const localLighting=buildLocalLighting(THREE,scene,authoredLights);
const trainingTargets=MAP.training?buildTrainingTargets({THREE,scene}):null;
const objectiveView=buildObjectiveView({THREE,scene,box,cylinder,ring,materials});

// Detailed, interchangeable weapon views use the same firing and reload anchors.
mat('gun','#4d5f53',.42,.4);mat('grip','#121b16',.1,.9);mat('glove','#485344',.05,.95);mat('enemy','#535e59',.5,.6);mat('enemyCloth','#27322f',.08,.9);mat('enemyArmor','#7c8986',.35,.65);
const weaponFill=new THREE.PointLight('#e4e8ed',2.2,2.3,2);weaponFill.position.set(-.25,.25,-.05);camera.add(weaponFill);
const muzzleMat=new THREE.MeshBasicMaterial({color:'#ffdf9b',transparent:true,opacity:.9,depthWrite:false});
const weaponModels=buildWeaponModels({THREE,camera,muzzleMat});
// Viewmodel overlay: the held weapon renders in its own scene after a depth
// clear, so it can never clip into walls or terrain (standard FPS practice).
const viewScene=new THREE.Scene(),viewCamera=new THREE.PerspectiveCamera(76,innerWidth/innerHeight,.01,10);
viewScene.add(new THREE.AmbientLight('#cfe0ea',1.15));
const viewKey=new THREE.DirectionalLight('#ffe2bd',1.6);viewKey.position.set(.6,1,.4);viewScene.add(viewKey);
for(const model of weaponModels.values())viewScene.add(model.root);
viewScene.add(weaponModels.get('rifle').light);viewScene.add(weaponFill);
function renderFrame(){renderer.autoClear=true;renderer.render(scene,camera);renderer.autoClear=false;renderer.clearDepth();viewCamera.fov=68;viewCamera.aspect=camera.aspect;viewCamera.updateProjectionMatrix();renderer.render(viewScene,viewCamera);renderer.autoClear=true;}
const playerView=buildPlayerView({THREE,scene,agents:agentModels,muzzleMat,renderer,camera});
const initialModel=weaponModels.get('rifle');
let rifle=initialModel.root,magazine=initialModel.magazine,muzzle=initialModel.muzzle,muzzleMesh=initialModel.flash,muzzleLight=initialModel.light,muzzleUntil=0;
function equipView(id){for(const model of weaponModels.values()){model.root.visible=false;model.muzzle.visible=false;model.light.intensity=0;model.setExtended(game.player.extendedMags);}const model=weaponModels.get(id)||initialModel;rifle=model.root;magazine=model.magazine;muzzle=model.muzzle;muzzleMesh=model.flash;muzzleLight=model.light;muzzleUntil=0;recoil=0;aimBlend=0;scopeZoom=id==='marksman'?4:2;reflexZoom=1;rifle.visible=mode==='play';}

// Field dressing held in both hands while a medkit is applied.
mat('medical','#dce6de',.1,.8);mat('medicalGreen','#63ddb0',.1,.5,'#3bba91',.4);
const medModel=new THREE.Group();viewScene.add(medModel);
box(0,0,0,.38,.23,.13,materials.medical,medModel);box(0,.015,.072,.20,.047,.012,materials.medicalGreen,medModel);box(0,.015,.073,.047,.16,.014,materials.medicalGreen,medModel);
for(const x of [-.24,.24]){box(x,-.055,.01,.14,.13,.2,materials.glove,medModel);box(x,-.14,.15,.14,.15,.25,materials.enemyCloth,medModel);}
medModel.visible=false;
function disposeDrop(group){group.traverse(o=>{if(o.geometry&&o.geometry!==boxGeometry)o.geometry.dispose();});scene.remove(group);}
function disposeBot(bot){agentModels.remove(bot);}
function syncBots(dt){
 const ids=new Set(game.enemies.map(e=>e.id));for(const [id,b]of bots)if(!ids.has(id)){disposeBot(b);bots.delete(id);}
 for(const e of game.enemies){if(e.trainingTarget)continue;let b=bots.get(e.id);if(!b){b=agentModels.create(e);bots.set(e.id,b);}agentModels.update(b,e,dt,time,camera,settings.reducedMotion);}
 for(const item of game.pickups){let mesh=drops.get(item.id);if(!mesh){mesh=new THREE.Group();const m=item.type==='medkit'||item.type==='health'?materials.medicalGreen:materials.orange;box(0,0,0,.45,.24,.32,materials.dark,mesh);if(item.type==='health'||item.type==='medkit'){box(0,.13,0,.30,.018,.08,m,mesh);box(0,.13,0,.08,.018,.23,m,mesh);}else for(const x of [-.12,0,.12])box(x,.13,0,.04,.02,.23,m,mesh);ring(0,-.1,0,.35,.015,m,mesh).rotation.x=-Math.PI/2;scene.add(mesh);drops.set(item.id,mesh);}mesh.visible=item.active;mesh.position.set(item.x,(item.y||0)+.28+Math.sin(time*3)*.04,item.z);mesh.rotation.y=time*.7;}
 for(const[id,mesh]of drops)if(!game.pickups.some(i=>i.id===id)){disposeDrop(mesh);drops.delete(id);}
}
function syncFieldProps(){
 for(const s of game.supplies){let mesh=cacheMeshes.get(s.id);if(!mesh){mesh=new THREE.Group();box(0,.35,0,1.25,.7,.7,materials.dark,mesh);box(0,.72,0,1.3,.08,.76,materials.medical,mesh);box(0,.45,.37,.45,.1,.02,materials.medicalGreen,mesh);box(0,.45,.38,.1,.4,.02,materials.medicalGreen,mesh);const marker=ring(0,1.7,0,.24,.025,materials.medicalGreen,mesh);marker.name='marker';scene.add(mesh);cacheMeshes.set(s.id,mesh);}mesh.position.set(s.x,s.y||0,s.z);mesh.visible=!s.used;mesh.getObjectByName('marker').lookAt(camera.position);}
 for(const b of game.barrels){let mesh=barrelMeshes.get(b.id);if(!mesh){mesh=new THREE.Group();cylinder(0,.55,0,.4,1.1,materials.cargoOrange,mesh,14);for(const y of [.12,.87])ring(0,y,0,.41,.035,materials.dark,mesh).rotation.x=Math.PI/2;box(0,.6,.405,.22,.25,.02,materials.yellow,mesh);box(0,.6,.42,.03,.14,.02,materials.dark,mesh);scene.add(mesh);barrelMeshes.set(b.id,mesh);}mesh.position.set(b.x,b.y,b.z);mesh.visible=b.hp>0;}

}
function fmt(t){return `${String(Math.floor(t/60)).padStart(2,'0')}:${String(Math.floor(t%60)).padStart(2,'0')}`;}
function say(message,seconds=2.4){$('toast').textContent=message;$('toast').classList.add('visible');toastUntil=time+seconds;}
function showZonePrompt(label){const z=game.frontline?.zone;if(!z)return;const d=Math.round(Math.hypot(game.player.x-z.x,game.player.z-z.z));$('zone-prompt-title').textContent='GET TO '+label.toUpperCase();$('zone-prompt-distance').textContent=d+' m · follow the light beam · hold the zone 15s';$('zone-prompt').hidden=false;$('zone-prompt').classList.add('visible');zonePromptUntil=time+4.5;}
function showPanel(id){$('lobby-navigation').inert=true;$('overlay').hidden=false;for(const n of $('overlay').children)n.hidden=n.id!==id;}
function hidePanels(){$('lobby-navigation').inert=false;$('overlay').hidden=true;for(const n of $('overlay').children)n.hidden=true;}
function clearInput(){keys.clear();peekToggle=0;fireHeld=aimHeld=lookDragging=false;}
function unlock(){if(document.pointerLockElement)document.exitPointerLock();lockWasActive=false;}
function lock(){
 if(mode!=='play')return;
 canvas.focus({preventScroll:true});
 // The automated visual test must not request pointer lock: Chromium recentres
 // the cursor when locking and generates synthetic mouse deltas. Real gameplay
 // still uses pointer lock; only the opt-in CI debug harness skips it.
 if(typeof window!=='undefined'&&window.__kineticDebugEnabled){$('pointer-hint').hidden=true;return;}
 try{const promise=canvas.requestPointerLock?.();promise?.catch?.(()=>{$('pointer-hint').hidden=false;});}catch{$('pointer-hint').hidden=false;}
}
function pause(){if(mode!=='play')return;if(game.story){openStory();return;}if(game.frontline){openFrontline();return;}if(game.combat){openCombat();return;}mode='pause';clearInput();unlock();showPanel('pause-panel');$('resume').focus();}
function resume(){if(game.combat?.result||game.frontline?.result||game.story?.result)return;lastFrameTime=performance.now();mode='play';hidePanels();clearInput();sound.start();lock();}
function clearEffects(){blastKick=0;ballistics.clear();smokeView.clear();$('smoke-cover').style.opacity='0';document.body.classList.remove('low-health');explosionView.clear();shadowBudget.invalidate();for(const b of bots.values()){disposeBot(b);}bots.clear();for(const d of drops.values())disposeDrop(d);drops.clear();$('kill-feed').replaceChildren();$('toast').classList.remove('visible');hitUntil=killUntil=damageUntil=0;recoil=0;aimBlend=0;endAt=0;healUntil=0;}
// Map cards select in place; Play is the only lobby action that may load a
// different map, and it lands straight in the run (no title/lobby flash).
function navigateToPlay(mapId,runMode,practice=false){
 const o=frontlineUI.options();
 location.href=playDestination(mapId,runMode,{daily:o.daily,wave:o.wave,practice,fresh:FRESH_SIM,debug:bootParams.get('debug')==='1',hud:hudHidden});
}
function storySaves(){
 if(FRESH_SIM)return {};
 const saves={};
 for(const id of STORY_ORDER){try{saves[id]=JSON.parse(localStorage.getItem(STORY_CHAPTERS[id].saveKey)||'null');}catch{saves[id]=null;}}
 return saves;
}
function playFromLobby(){
 const runMode=frontlineUI.options().runMode,selected=lobby.selectedMapId;
 if(runMode==='story'){
  // The picked map is the chapter Play starts. Substation has no chapter:
  // its button plays Endless there. Locked chapters never start.
  if(selected==='substation'){frontlineUI.choose('frontline');navigateToPlay('substation','frontline');return;}
  if(storyChapterAccess(selected,storySaves())?.locked)return;
  if(selected!==MAP.id){navigateToPlay(selected,'story');return;}
  start();return;
 }
 if(selected!==MAP.id){navigateToPlay(selected,runMode);return;}
 start();
}
function exploreFromLobby(){
 const selected=lobby.selectedMapId;
 if(selected!==MAP.id){navigateToPlay(selected,frontlineUI.options().runMode,true);return;}
 start(true);
}
function start(practice=false,index=selectedMission,practiceArea='deployment',combatDifficulty=settings.difficulty){if(!practice&&frontlineUI.options().runMode==='story'){if(!STORY_MAPS.includes(MAP.id)){frontlineUI.choose('frontline');navigateToPlay(MAP.id,'frontline');return;}const access=storyChapterAccess(MAP.id,storySaves());if(access?.locked){mode='menu';$('menu').hidden=false;renderMenu();say(`CHAPTER ${access.chapter.number} IS LOCKED — CLEAR CHAPTER ${access.clearFirst} FIRST`);return;}}if(!playerView.isAvailable()){say('OPERATOR PREPARING — TRY AGAIN IN A MOMENT');return;}if(!practice&&!MAP.training&&!MAP.combatTraining)frontlineUI.rememberMode();shoulderCamera.reset();thirdPersonAutoFallback=false;lobby.close(false);clearEffects();game=createGame({difficulty:MAP.combatTraining?combatDifficulty:settings.difficulty,practice:practice===true,missionIndex:index,weapon:settings.weapon,extendedMags:settings.extendedMags,practiceArea,...(practice?{}:{...frontlineUI.options(),...storyUI.options()})});resetMissionTelemetry();if(MAP.training){const options=rangeUI.options();startTraining(game,options.drill,options);}storyUI.launched();lastFrameTime=performance.now();mode='play';hintsShownAt=time;$('hud').classList.remove('hints-faded');$('menu').hidden=true;$('hud').hidden=false;document.body.classList.add('playing');equipView(game.player.weapon);hidePanels();clearInput();sound.start();lock();consumeEvents();updateHud();}
function openStory(){if(!game.story||!['play','pause','story'].includes(mode))return;mode='story';clearInput();unlock();storyUI.show();showPanel('story-panel');const nextLink=game.story.result?.reason==='extracted'&&!$('story-next').hidden?$('story-next').querySelector('a'):null;(nextLink||$(game.story.result?game.story.result.reason==='extracted'?'story-replay':'story-retry':'story-resume')).focus();}
function openFrontline(){if(!game.frontline||!['play','pause','frontline'].includes(mode))return;mode='frontline';clearInput();unlock();frontlineUI.show();showPanel('frontline-session-panel');$(game.frontline.result?'frontline-retry':'frontline-resume').focus();}
function openCombat(){if(!game.combat||!['play','pause','combat'].includes(mode))return;mode='combat';clearInput();unlock();combatUI.show();showPanel('combat-session-panel');$(game.combat.result?'combat-retry':'combat-resume').focus();}
function openRange(station){if(!game.training||!['play','pause','range'].includes(mode))return;mode='range';clearInput();unlock();rangeUI.show(station);showPanel('range-panel');$('range-launch').focus();}
function launchRange(options){if(!game.training)return;clearEffects();startTraining(game,options.drill,options);mode='play';hidePanels();clearInput();equipView(game.player.weapon);sound.start();lock();updateHud();}
function renderMenu(){
 const focusWeapon=document.activeElement?.dataset.weapon,focusMission=document.activeElement?.dataset.mission;
 const wordmark=document.querySelector('.wordmark');wordmark.href='?map='+MAP.id+'&lobby=1';
 wordmark.onclick=e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();if(mode==='menu'){lobby.selectMap(MAP.id);renderMenu();}else title();};
 $('operation-map').textContent='OPERATION / '+MAP.name.toUpperCase();
 $('map-name').textContent=MAP.name; $('map-description').textContent=MAP.description;
 $('map-size').textContent=MAP.tag+' · '+MAP.size;$('map-playstyle').textContent=MAP.style+' · '+MAP.route;document.documentElement.style.setProperty('--map-accent',MAP.color);
 $('menu-location').textContent=MAP.name.toUpperCase()+' / SOLO CAMPAIGN';
 $('tactical-title').textContent=MAP.name; $('tactical-eyebrow').textContent=MAP.tag+' / TACTICAL OVERVIEW';
 $('foundry-tour').hidden=MAP.id!=='district';
 $('survival-note').textContent=settings.difficulty==='recruit'?'Gentler damage · 2 active shooters':settings.difficulty==='standard'?'Fast bursts · up to 3 active shooters':'Intense crossfire · up to 4 active shooters';
 const unlocked=unlockedMission(progress,settings.difficulty),m=MISSIONS[selectedMission],done=progress.completed[settings.difficulty]||{},record=done[m.id],weapon=configuredWeapon(settings.weapon,settings.extendedMags);
 $('campaign-progress').textContent=`${Object.keys(done).length} / ${MISSIONS.length} CLEARED`;
 $('mission-list').innerHTML=MISSIONS.map((mission,i)=>`<button class="mission-card ${i===selectedMission?'selected':''} ${i>unlocked?'locked':''} ${done[mission.id]?'cleared':''}" data-mission="${i}" aria-pressed="${i===selectedMission}" aria-label="Mission ${i+1}: ${mission.name}, ${mission.target} kills${i>unlocked?', locked':''}"><span class="mission-number">${done[mission.id]?'✓':String(i+1).padStart(2,'0')}</span><span><strong>${mission.name}</strong><small>${i>unlocked?'LOCKED · CLEAR MISSION '+String(i).padStart(2,'0'):done[mission.id]?'CLEARED · REPLAY AVAILABLE':mission.area.toUpperCase()}</small></span><span class="mission-target">${mission.target}<small>KILLS</small></span></button>`).join('');
 for(const button of $('mission-list').querySelectorAll('button'))button.onclick=()=>{selectedMission=Number(button.dataset.mission);renderMenu();};
 $('brief-area').textContent=m.area.toUpperCase();$('brief-threat').textContent=`THREAT ${m.threat} / 5`;$('mission-brief').textContent=m.brief;$('mission-intel').textContent=m.intel;
 $('brief-objectives').innerHTML=m.tasks.map(t=>`<li><span>${t.kind==='hold'?'HOLD':t.kind==='intel'?'INTEL':'SABOTAGE'}</span>${t.label}</li>`).join('')+`<li class=exfil><span>EXTRACT</span>${m.extraction.label}</li>`;
 $('mission-record').textContent=record?`BEST ${record.score.toLocaleString()} · ${fmt(record.seconds)}`:selectedMission>unlocked?'COMPLETE THE PREVIOUS MISSION':'FIRST DEPLOYMENT';
 $('deployment-name').textContent=m.name.toUpperCase();$('deployment-detail').textContent=`MISSION ${String(selectedMission+1).padStart(2,'0')} · ${m.target} KILLS + FIELD OBJECTIVES`;
 $('start').disabled=selectedMission>unlocked;$('start').querySelector('span').textContent=selectedMission>unlocked?'PREVIOUS MISSION REQUIRED':`DEPLOY MISSION ${String(selectedMission+1).padStart(2,'0')}`;
 $('loadout-description').textContent=weapon.description;$('loadout-summary').textContent=weapon.name+' / '+(weapon.extended?'EXTENDED':'STANDARD');
 $('weapon-power').textContent=`${weapon.damage}${weapon.pellets>1?' × '+weapon.pellets:''} BODY · ${weapon.headDamage}${weapon.pellets>1?' / PELLET':''} HEAD · ${weapon.falloff} M FULL POWER`;
 const base=weaponById(weapon.id),extended=configuredWeapon(weapon.id,true);
 $('magazine-setup').value=settings.extendedMags?'extended':'standard';
 $('magazine-setup').options[0].textContent=`Standard / ${base.magazine} rounds`;
 $('magazine-setup').options[1].textContent=`Extended / ${extended.magazine} rounds`;
 $('magazine-note').textContent=`Applies to all six guns · ${settings.extendedMags?'+'+(extended.reload-base.reload).toFixed(2)+'s full reload on '+weapon.name:'standard reload speed'}`;
 $('loadout-options').innerHTML=WEAPONS.map(w=>`<button class="loadout-option ${w.id===weapon.id?'selected':''}" data-weapon="${w.id}" aria-pressed="${w.id===weapon.id}" aria-label="${w.name} ${w.type}"><b>${w.name}</b><small>${w.mode} / ${configuredWeapon(w.id,settings.extendedMags).magazine}</small></button>`).join('');
 for(const button of $('loadout-options').querySelectorAll('button'))button.onclick=()=>{settings.weapon=button.dataset.weapon;saveSettings();renderMenu();};
 rangeUI.menu();combatUI.menu(settings.difficulty);frontlineUI.menu(settings.difficulty);storyUI.menu(frontlineUI.options().runMode);lobby.render(weapon);
 if(focusWeapon)$('loadout-options').querySelector('[data-weapon="'+focusWeapon+'"]')?.focus();
 if(focusMission)$('mission-list').querySelector('[data-mission="'+focusMission+'"]')?.focus();
}
function completeMission(event){
 const r=event.result;progress=recordMission(progress,game.difficulty,r.index,r.score,r.seconds);if(!FRESH_SIM)try{localStorage.setItem(progressKey,JSON.stringify(progress));}catch{}
 selectedMission=Math.min(MISSIONS.length-1,r.index+1);clearInput();unlock();showAfterActionReport('mission-debrief',r);
 if(event.final){endGame(true);return;}
 mode='mission';showPanel('mission-panel');const next=MISSIONS[r.index+1];
 $('clear-title').textContent=MISSIONS[r.index].name+' cleared.';$('clear-kills').textContent=`${r.kills} / ${MISSIONS[r.index].target}`;$('clear-time').textContent=fmt(r.seconds);$('clear-accuracy').textContent=`${r.shots?Math.round(r.hits/r.shots*100):0}%`;$('clear-score').textContent=r.score.toLocaleString();
 $('next-name').textContent=`${String(r.index+2).padStart(2,'0')} / ${next.name}`;$('next-intel').textContent=`${next.target} kills · ${next.tasks.length} field objective${next.tasks.length>1?'s':''} · extraction. ${next.intel}`;$('next-mission').focus();
}
function nextMission(){if(!advanceMission(game))return;resetMissionTelemetry();clearEffects();mode='play';hidePanels();clearInput();equipView(game.player.weapon);sound.start();lock();consumeEvents();updateHud();}
function openMap(){if(mode!=='play')return;mode='map';clearInput();unlock();showPanel('map-panel');drawTactical();$('close-map').focus();}
function title(){lobby.close(false);mode='menu';clearInput();unlock();hidePanels();$('menu').hidden=false;$('hud').hidden=true;document.body.classList.remove('playing');rifle.visible=false;clearEffects();game=createGame({missionIndex:selectedMission});game.events.length=0;renderMenu();$('start').focus();}
function settingsPanel(){panelFrom=mode;const fromPlay=mode==='play';mode='settings';clearInput();if(fromPlay)unlock();showPanel('settings-panel');$('sensitivity').focus();}
function closeSettings(){hidePanels();if(panelFrom==='menu'||panelFrom==='help'){mode='menu';}else if(panelFrom==='result'){mode='result';showPanel('result-panel');}else if(panelFrom==='mission'){mode='mission';showPanel('mission-panel');}else if(panelFrom==='story'){mode='story';showPanel('story-panel');}else if(panelFrom==='frontline'){mode='frontline';showPanel('frontline-session-panel');}else if(panelFrom==='combat'){mode='combat';showPanel('combat-session-panel');}else{mode='pause';showPanel('pause-panel');}}
function setAudio(value){settings.sound=value;sound.start();sound.levels();$('sound').classList.toggle('sound-on',value);$('sound').setAttribute('aria-label',value?'Mute sound':'Enable sound');$('audio-enabled').checked=value;saveSettings();}
function applyResolution(){const profile=renderProfile(settings.quality);renderer.setPixelRatio(Math.min(devicePixelRatio,profile.pixelRatio)*(settings.adaptiveResolution?resolution.scale:1));}
function setQuality(value){settings.quality=['high','balanced','low'].includes(value)?value:'balanced';const profile=renderProfile(settings.quality);resolution.reset();applyResolution();renderer.shadowMap.enabled=profile.shadowHz>0;renderer.shadowMap.autoUpdate=false;sun.shadow.mapSize.set(profile.shadowSize||1024,profile.shadowSize||1024);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}shadowBudget.invalidate();saveSettings();}
const burst=(point,color,count=7)=>ballistics.burst(point,color,count);
const tracer=(a,b,enemy=false)=>ballistics.tracer(a,b,enemy);
function addKillFeed(e){const row=document.createElement('div');row.innerHTML=`<span>YOU</span><b>${e.head?'⌖':'›'}</b><span>${enemyProfile(e.role).name}</span>`;if(e.head)row.classList.add('headshot');$('kill-feed').prepend(row);while($('kill-feed').children.length>3)$('kill-feed').lastElementChild.remove();setTimeout(()=>row.remove(),4500);}
function endGame(won){
 mode='result';clearInput();unlock();showPanel('result-panel');showAfterActionReport('result-debrief',won?(game.results.at(-1)||null):null);
 $('result-label').textContent=won?'OPERATION COMPLETE':'OPERATION FAILED';$('result-title').textContent=won?'Sector secured.':'Run it back.';
 $('result-description').textContent=won?`Extraction complete. ${game.stats.kills} hostiles eliminated in this run. Every mission is now available to replay.`:`${currentMission(game).name}: ${game.missionKills} / ${currentMission(game).target} kills. Retry this mission with fresh supplies. Earlier mission unlocks are kept.`;
 $('result-score').textContent=game.stats.score.toLocaleString();$('result-distance').textContent=`${Math.round(game.stats.distance)} M COVERED · ${fmt(game.time)} IN COMBAT · ${Math.round(game.stats.healed)} HP RESTORED`;$('result-kills').textContent=game.stats.kills;$('result-headshots').textContent=game.stats.headshots;$('result-accuracy').textContent=`${game.stats.shots?Math.round(game.stats.hits/game.stats.shots*100):0}%`;
 let best=0;const key=`kinetic-missions-best-${MAP.id==='district'?'':MAP.id+'-'}${game.difficulty}-${game.missionIndex}`;if(!FRESH_SIM)try{best=Number(localStorage.getItem(key)||0);if(game.stats.score>best)localStorage.setItem(key,String(game.stats.score));}catch{}
 $('personal-best').textContent=game.stats.score>best?'NEW PERSONAL BEST':`BEST ${best.toLocaleString()} · ${settings.difficulty.toUpperCase()}`;$('play-again').firstChild.textContent=won?'REPLAY LAST MISSION ':'RETRY MISSION ';$('play-again').focus();
}
function consumeEvents(){
 if(!game.practice&&!game.frontline&&!game.story&&!game.combat){for(const e of game.events){if(e.type!=='shot')continue;const row=missionTelemetry.weapons[e.weapon]||(missionTelemetry.weapons[e.weapon]={shots:0,hits:0,damage:0,headHits:0});row.shots++;row.hits+=e.hit?1:0;row.damage+=Math.max(0,Number(e.damage)||0);row.headHits+=e.headHit?1:0;missionTelemetry.shots=(missionTelemetry.shots||0)+1;missionTelemetry.hits=(missionTelemetry.hits||0)+(e.hit?1:0);}}
 const hits=game.events.filter(e=>e.type==='hit');if(hits.length){const head=hits.some(e=>e.head),armored=hits.some(e=>e.armored);hitUntil=time+.24;$('hitmarker').classList.toggle('headshot',head);$('hitmarker').classList.toggle('armored',armored&&!head);$('hit-detail').textContent=`${head?'HEADSHOT':armored?'ARMOR HIT':'HIT'} · ${Math.round(hits.reduce((sum,e)=>sum+(e.damage||0),0))}`;sound.sound(head?'head':armored?'armor':'hit');}
 for(const e of game.events){
  if(e.type.startsWith('story')){storyUI.event(e);if(e.type==='storyComplete'){sound.sound(e.result.reason==='extracted'?'won':'lost');openStory();}else if(e.type==='storyCheckpoint'){sound.sound('pickup');}}
  if(e.type==='shot'){const w=weaponById(e.weapon);sound.sound('shot',{weapon:e.weapon,space:acousticSpace(eye(game.player),ROOFS)});recoil=Math.min(.18,recoil+w.recoil);muzzleUntil=time+(w.pellets>1?.065:.045);if(thirdPersonActive){playerView.muzzlePosition(muzzleWorld);playerView.fire(time);}else muzzle.getWorldPosition(muzzleWorld);for(const point of e.points||[e.point])tracer(muzzleWorld,point);const model=weaponModels.get(e.weapon);if(!thirdPersonActive){model.eject.getWorldPosition(temp);ballistics.eject(temp,camera.quaternion,e.weapon);}for(const impact of e.impacts){ballistics.impact(impact,w.pellets>1);burst(impact.point,impact.material==='metal'?'#ffd58b':'#a79f8e',w.pellets>1?1:4);}if(e.impacts.length)sound.sound('impact',{...audioPosition(e.impacts[0].point),material:e.impacts[0].material});}
  if(e.type==='trainingTarget'){killUntil=time+1;$('kill-confirm').querySelector('b').textContent=e.head?'HEADSHOT':'TARGET DOWN';$('kill-confirm').querySelector('span').textContent='RANGE';sound.sound('kill');}
  if(e.type==='frontlineStart'){sound.sound('round');showZonePrompt(game.frontline.zone.label);}
  if(e.type==='frontlineZone'){sound.sound('round');showZonePrompt(e.label);}
  if(e.type==='frontlineSecured'){shadowBudget.invalidate();sound.sound('pickup');say('ZONE SECURED · +250 · FIELD SUPPLIES RESTORED',3.5);}
  if(e.type==='frontlineStreak'){sound.sound('pickup');say(`${e.streak}× STREAK · ${e.reward}`,2.6);}
  if(e.type==='enemyGrenade'){sound.sound('fragThrow');say('INCOMING FRAG · MOVE',1.8);}
  if(e.type==='frontlinePressure'){sound.sound('round');say(`PRESSURE ${e.tier} · UP TO ${e.cap} HOSTILES`,3);}
  if(e.type==='frontlineWave'){sound.sound(e.boss?'signal':'round');say(e.boss?`WAVE ${e.wave} · BOSS JUGGERNAUT INBOUND`:`WAVE ${e.wave} · ${e.target} HOSTILES`,3.5);}
  if(e.type==='frontlineWaveClear'){sound.sound('pickup');say(`WAVE ${e.wave} CLEARED · +35 HP · +300`,3);}
  if(e.type==='frontlineComplete'){frontlineUI.completed(e.result);sound.sound(e.result.reason==='defeated'?'lost':'round');openFrontline();}
  if(e.type==='combatStart'){sound.sound('round');say(`ENDLESS TRAINING · UP TO ${e.cap} OPPONENTS · T TO LEAVE`,3);}
  if(e.type==='combatDown'){clearInput();say('RESPAWNING · YOUR SESSION CONTINUES',3);}
  if(e.type==='combatRespawn'){hintsShownAt=time;$('hud').classList.remove('hints-faded');clearInput();shadowBudget.invalidate();sound.sound('heal');say('BACK IN · FULL SUPPLIES · 3s SPAWN PROTECTION',3);}
  if(e.type==='combatComplete'){sound.sound('round');openCombat();}
  if(e.type==='trainingComplete'){rangeUI.completed(e.result);sound.sound('round');openRange();}
  if(e.type==='weapon'){equipView(e.weapon);sound.sound('weapon');say(`${weaponById(e.weapon).name} · ${weaponById(e.weapon).type}`,1.2);}
  if(e.type==='hit')burst(e,e.head?'#f6d99a':'#ffb17c',hits.length>1?2:7);
  if(e.type==='kill'){killUntil=time+1.5;$('kill-confirm').querySelector('b').textContent=e.role==='juggernaut'?'JUGGERNAUT ELIMINATED':e.head?'HEADSHOT':'HOSTILE DOWN';$('kill-confirm').querySelector('span').textContent=`+${e.score}`;addKillFeed(e);sound.sound('kill');}
  if(e.type==='enemyShot'){sound.sound('enemy',{...audioPosition(e.origin),weapon:e.weapon});tracer(e.origin,e.point,true);const b=bots.get(e.id);if(b)b.fireUntil=time+.065;if(e.impact){ballistics.impact(e.impact,true);burst(e.point,e.impact.material==='metal'?'#ffd39a':'#a59c88',3);}}
  if(e.type==='damage'){damageUntil=time+.38;sound.sound('damage');const angle=Math.atan2(e.x-game.player.x,-(e.z-game.player.z))+game.player.yaw;$('damage-direction').style.transform=`translate(-50%,-50%) rotate(${angle}rad)`;}
  if(['reload','loaded','dash','magInserted','shellLoaded','fragThrow','shotgunPump'].includes(e.type))sound.sound(e.type);
  if(e.type==='enemyStep'||e.type==='enemyReload'||e.type==='fragBounce')sound.sound(e.type,{...audioPosition(e),surface:e.surface,heavy:e.heavy});
  if(e.type==='pickup'){sound.sound('pickup');say(e.item==='medkit'?'+1 MEDKIT · H TO APPLY':e.item==='health'?'+35 HEALTH':'AMMO PACK · ALL WEAPONS',1.8);}
  if(e.type==='healStart')sound.sound('bandage');if(e.type==='healCancel')say(e.reason,1.8);if(e.type==='healed'){sound.sound('heal');healUntil=time+.7;say(`+${e.amount} HEALTH`,2);}
  if(e.type==='notice')say(e.message,2);if(e.type==='resupply'){shadowBudget.invalidate();sound.sound('pickup');say('RESUPPLIED · MEDKIT / AMMO / SMOKE / FRAG',2.5);}
  if(e.type==='smoke'){sound.sound('smoke',audioPosition(e));say('SMOKE DEPLOYED · BREAK LINE OF SIGHT',1.8);}
  if(e.type==='explosion'){shadowBudget.invalidate();frameMeter.beginBlast(performance.now());sound.sound('explosion',audioPosition(e));explosionView.burst(e);const d=Math.hypot(e.x-game.player.x,e.y-game.player.y,e.z-game.player.z);if(!settings.reducedMotion&&d<18&&lineOfSight(eye(game.player),e))blastKick=Math.max(blastKick,.018*(1-d/18));}
  if(e.type==='land')sound.sound('step',{surface:MAP.id==='quarry'?'sand':game.player.y>.3?'metal':'concrete'});
  if(e.type==='objectiveComplete'){sound.sound('pickup');say(`${e.label.toUpperCase()} · +250`,3);}
  if(e.type==='extractReady'){sound.sound('round');say('OBJECTIVES CLEAR · REACH THE GREEN EXTRACTION POINT',3.5);}
  if(e.type==='missionStart'){sound.sound('round');}if(e.type==='ready'){sound.sound('pickup');}
  if(e.type==='fight'){say(`${currentMission(game).name.toUpperCase()} · FOLLOW THE OBJECTIVE DIAMOND`,2.5);sound.sound('round');}
  if(e.type==='missionComplete'){sound.sound(e.final?'won':'round');toastUntil=time;completeMission(e);}
  if(e.type==='lost'){sound.sound('lost');endAt=time+.8;clearInput();}
 }game.events.length=0;
}
function audioPosition(point){const p=game.player,dx=point.x-p.x,dz=point.z-p.z,d=Math.hypot(dx,dz);return{distance:d,space:acousticSpace(point,ROOFS),occluded:!lineOfSight(eye(p),{x:point.x,y:point.y??floorHeight(point.x,point.z)+1,z:point.z}),pan:THREE.MathUtils.clamp((Math.cos(p.yaw)*dx-Math.sin(p.yaw)*dz)/Math.max(d,1),-1,1)};}
const radar=$('radar').getContext('2d'),tactical=$('tactical-map').getContext('2d');
function drawCover(c,b,sx,sz,scale){if(b.kind!=='rock'){c.fillRect(sx(b.x-b.w/2),sz(b.z-b.d/2),b.w*scale,b.d*scale);return;}c.beginPath();rockOutline(b).forEach((p,i)=>i?c.lineTo(sx(p.x),sz(p.z)):c.moveTo(sx(p.x),sz(p.z)));c.closePath();c.fill();}
function drawMap(c,full=false){const width=c.canvas.width,height=c.canvas.height,pad=full?36:10,scale=Math.min((width-pad*2)/(ARENA.x1-ARENA.x0),(height-pad*2)/(ARENA.z1-ARENA.z0)),sx=x=>width/2+x*scale,sz=z=>height/2+z*scale,p=game.player;
 c.clearRect(0,0,width,height);c.fillStyle='#111d27';c.fillRect(0,0,width,height);c.strokeStyle='#a6bfd418';c.lineWidth=1;for(let x=ARENA.x0;x<=ARENA.x1;x+=8){c.beginPath();c.moveTo(sx(x),sz(ARENA.z0));c.lineTo(sx(x),sz(ARENA.z1));c.stroke();}for(let z=ARENA.z0;z<=ARENA.z1;z+=8){c.beginPath();c.moveTo(sx(ARENA.x0),sz(z));c.lineTo(sx(ARENA.x1),sz(z));c.stroke();}
 c.fillStyle='#253b46';for(const r of [...PLATFORMS,...RAMPS])c.fillRect(sx(r.x0),sz(r.z0),(r.x1-r.x0)*scale,(r.z1-r.z0)*scale);c.fillStyle='#7b8d9699';for(const b of COVER)drawCover(c,b,sx,sz,scale);
 for(const s of game.supplies){if(s.used)continue;c.fillStyle='#81e8be';c.font=`bold ${full?18:10}px monospace`;c.textAlign='center';c.fillText('+',sx(s.x),sz(s.z)+3);}
 for(const smoke of game.smokes){const v=smokeVolume(smoke);c.fillStyle=`rgba(202,219,221,${v.opacity*.28})`;c.beginPath();c.arc(sx(smoke.x),sz(smoke.z),v.radius*scale,0,Math.PI*2);c.fill();}
 for(const e of game.enemies){if(e.hp<=0||smokeObscures(game.smokes,eye(p),eye(e)))continue;c.fillStyle=e.state==='aiming'?'#ffdda9':'#ff795c';c.beginPath();c.arc(sx(e.x),sz(e.z),full?4.5:2.5,0,Math.PI*2);c.fill();}
 drawObjectiveMap(c,game,sx,sz,full);
 c.save();c.translate(sx(p.x),sz(p.z));c.rotate(-p.yaw);c.fillStyle='#a0e8eb';c.beginPath();const r=full?10:5;c.moveTo(0,-r);c.lineTo(r*.65,r*.7);c.lineTo(0,r*.3);c.lineTo(-r*.65,r*.7);c.closePath();c.fill();c.restore();
 if(full){c.font='bold 13px monospace';c.textAlign='center';for(const zone of ZONES){const x=sx(zone.x),y=sz(zone.z);const measured=c.measureText(zone.name).width;c.fillStyle='#0b1825dd';c.fillRect(x-measured/2-6,y-26,measured+12,20);c.fillStyle='#e0e9ed';c.fillText(zone.name,x,y-12);}}c.fillStyle='#b9cdd7';c.font=`${full?14:9}px monospace`;c.textAlign='center';c.fillText('N',width/2,full?20:9);
}
function drawRadar(){drawMap(radar);}
function drawTactical(){drawMap(tactical,true);}
function updateHud(){
 document.body.classList.toggle('frontline-mode',!!game.frontline&&mode==='play');
 const p=game.player,remaining=game.enemies.filter(e=>e.hp>0).length,m=currentMission(game),w=currentWeapon(game);
 updateObjectiveUI(game,mode,camera,THREE);$('frag-count').textContent=p.frags;
 $('medkit-count').textContent=p.medkits;$('smoke-count').textContent=p.smokes;$('heal-progress').hidden=!p.healing;$('heal-seconds').textContent=p.healing.toFixed(1)+'s';$('heal-fill').style.width=(1-p.healing/RULES.healTime)*100+'%';$('heal-hint').hidden=p.hp>60||p.hp<=0||p.medkits<1||!!p.healing;
 $('peek-state').hidden=Math.abs(p.lean)<.1;$('peek-state').textContent=p.lean<0?'Q · PEEK LEFT':'E · PEEK RIGHT';const task=nearbyObjective(game),supply=nearbySupply(game);$('interact-hint').hidden=!task&&!supply;$('interact-name').textContent=task?.label||supply?.name||'';$('interact-detail').textContent=task?`HOLD F · ${task.seconds}s · stay in cover`:'PRESS F · Medkit + ammunition + smoke + frag';
 const activeSmoke=game.smokes.reduce((best,s)=>!best||s.life>best.life?s:best,null);
 $('smoke-status').textContent=activeSmoke?`${activeSmoke.life<1.6?'FADING':'COVER'} · ${Math.ceil(activeSmoke.life)}s`:'SMOKE';$('smoke-status').classList.toggle('active',!!activeSmoke);
 $('round').innerHTML=game.practice?'∞':`${String(game.missionIndex+1).padStart(2,'0')} <small>/ ${String(MISSIONS.length).padStart(2,'0')}</small>`;$('remaining').textContent=game.practice?'FREE':`${game.missionKills} / ${m.target}`;$('target-label').textContent=game.practice?'TRAINING':'KILL TARGET';$('objective').textContent=game.practice?'Explore / test your weapons':m.name;
 $('objective-fill').style.width=(game.practice?0:Math.min(1,(game.missionKills/m.target+game.objectives.index/m.tasks.length+Number(game.objectives.extracted))/3)*100)+'%';$('enemy-pressure').textContent=game.practice?MAP.name.toUpperCase()+' · ALL SIX WEAPONS':game.phase==='ready'?'MOVE OUT TO BEGIN':['missionComplete','won'].includes(game.phase)?'EXTRACTION CONFIRMED':`${remaining} ACTIVE · ${game.objectives.index}/${m.tasks.length} OBJECTIVES · ${game.objectives.stage==='extract'?'EXTRACT NOW':'THREAT '+m.threat+'/5'}`;
 $('weapon-name').textContent=w.name;$('weapon-mode').textContent=p.switching>0?'DRAWING':w.mode+(w.extended?' · EXT':'');for(const button of $('weapon-slots').children){button.classList.toggle('selected',button.dataset.weapon===w.id);button.setAttribute('aria-pressed',button.dataset.weapon===w.id);}
 const recovering=p.hp>0&&p.hp<RULES.regenCap&&!p.healing&&p.damageAgo>=RULES.regenDelay;
 $('recovery-state').textContent=p.healing?'MEDKIT IN PROGRESS':p.hp<=0?'DOWN':p.hp<RULES.regenCap?(recovering?'RECOVERING TO 70':`RECOVERY IN ${Math.max(0,Math.ceil(RULES.regenDelay-p.damageAgo))}s · FIND COVER`):p.hp<100?'H · MEDKIT TO FULL':'HEALTH READY';
 $('recovery-state').classList.toggle('recovering',recovering);
 $('health').textContent=Math.ceil(p.hp);$('health-fill').style.width=p.hp+'%';document.body.classList.toggle('low-health',p.hp<=30);
 $('ammo').textContent=String(p.ammo).padStart(2,'0');$('reserve').textContent=`/ ${p.reserve}`;$('ammo-state').textContent=p.reload>0?w.shellTime?'LOADING SHELLS · FIRE TO STOP':'RELOADING…':p.sprintRecovery>0?'RAISING WEAPON':w.id==='shotgun'&&p.fire>0?`PUMP · ${p.fire.toFixed(1)}s`:p.ammo===0?'R · RELOAD':p.ammo<=Math.ceil(w.magazine*.2)?'LOW AMMO · R TO RELOAD':w.ammoLabel;
 $('ammo-panel')?.classList.toggle('low-ammo',p.ammo<=Math.ceil(w.magazine*.2));$('reload-fill').style.width=p.reload>0?`${(1-p.reload/p.reloadTotal)*100}%`:'0%';
 $('dash-state').textContent=p.dashCooldown>0?`${p.dashCooldown.toFixed(1)}s`:'READY';$('dash-fill').style.width=(1-p.dashCooldown/RULES.dashCooldown)*100+'%';
 $('kills').textContent=game.stats.kills;$('timer').textContent=fmt(game.time);
 const boss=mode==='play'?game.enemies.find(e=>e.role==='juggernaut'&&e.hp>0):null;
 $('boss-bar').hidden=!boss;
 if(boss){$('boss-hp').textContent=`${Math.ceil(boss.hp)} / ${boss.maxHp}`;$('boss-fill').style.width=`${Math.max(0,boss.hp/boss.maxHp*100)}%`;}
 const banner=['ready','countdown'].includes(game.phase);$('round-banner').hidden=!banner;
 if(banner){$('banner-label').textContent=`MISSION ${game.missionIndex+1} / ${m.name.toUpperCase()}`;$('banner-main').textContent=game.phase==='ready'?'COMPLETE THE OPERATION':Math.ceil(game.phaseTime);$('banner-detail').textContent=game.phase==='ready'?`${m.target} kills + ${m.tasks.length} field objective${m.tasks.length>1?'s':''} + extraction. WASD to move. Follow the amber diamond.`:`${m.area} · ${m.intel}`;}
 $('combat-tip').classList.toggle('subtle',game.stats.distance>10);$('zone-name').textContent=zoneAt(p);
 const speed=Math.hypot(p.vx,p.vz);$('motion-status').textContent=speed>.1?`${p.crouching?'CROUCHING':speed>7?'SPRINTING':'MOVING'} · ${speed.toFixed(1)} M/S`:game.stats.distance<1?'WASD / ARROWS TO MOVE':'HOLD POSITION';
 $('motion-status').classList.toggle('moving',speed>.1);$('practice-badge').hidden=!game.practice;$('travel-distance').textContent=`${Math.floor(game.stats.distance)} m explored`;
 const degrees=(((-p.yaw*180/Math.PI)%360)+360)%360;$('heading').textContent=`${String(Math.round(degrees)%360).padStart(3,'0')}°`;$('compass').textContent=['N','NE','E','SE','S','SW','W','NW'][Math.round(degrees/45)%8];drawRadar();rangeUI.update();combatUI.update();frontlineUI.update();storyUI.update();
}
$('start').onclick=playFromLobby;$('practice').onclick=()=>start(true);$('lobby-explore-map').onclick=exploreFromLobby;$('foundry-tour').onclick=()=>start(true,0,'foundry');$('resume').onclick=resume;$('restart').onclick=()=>start(game.practice,game.missionIndex,game.practiceArea,game.difficulty);$('play-again').onclick=()=>start(false,game.missionIndex);$('quit').onclick=title;$('result-quit').onclick=title;$('mission-quit').onclick=title;$('next-mission').onclick=nextMission;
$('weapon-slots').innerHTML=WEAPONS.map(w=>`<button data-weapon="${w.id}" aria-label="Equip ${w.name} ${w.type}"><kbd>${w.key}</kbd>${w.name}</button>`).join('');for(const button of $('weapon-slots').children)button.onclick=()=>{if(mode==='play'){switchWeapon(game,button.dataset.weapon);consumeEvents();canvas.focus();}};
$('sound').onclick=()=>setAudio(!settings.sound);$('settings-button').onclick=settingsPanel;$('pause-settings').onclick=settingsPanel;$('close-settings').onclick=closeSettings;
$('map-button').onclick=openMap;$('close-map').onclick=resume;
$('controls-button').onclick=()=>{mode='help';showPanel('help-panel');$('close-help').focus();};$('close-help').onclick=()=>{mode='menu';hidePanels();$('start').focus();};
$('magazine-setup').onchange=e=>{settings.extendedMags=e.target.value==='extended';saveSettings();renderMenu();};
for(const button of document.querySelectorAll('.difficulty')){button.classList.toggle('selected',button.dataset.level===settings.difficulty);button.setAttribute('aria-pressed',button.dataset.level===settings.difficulty);button.onclick=()=>{settings.difficulty=button.dataset.level;document.querySelectorAll('.difficulty').forEach(b=>{b.classList.toggle('selected',b===button);b.setAttribute('aria-pressed',b===button);});saveSettings();selectedMission=unlockedMission(progress,settings.difficulty);renderMenu();};}
const perspectiveSelect=$('perspective');perspectiveSelect.value=settings.perspective;
function setPerspective(value,source='unknown'){
 const normalized=value==='tpp'?'tpp':'fpp';
 shoulderCamera.reset();thirdPersonAutoFallback=false;settings.perspective=normalized;perspectiveSelect.value=normalized;saveSettings();
 if(typeof window!=='undefined'&&window.__kineticDebugEnabled){
  const history=window.__kineticPerspectiveChanges||[];
  history.push({source,value:normalized,mode,at:Math.round(performance.now())});
  window.__kineticPerspectiveChanges=history.slice(-12);
 }
 say(normalized==='tpp'?'TPP · RIGHT CLICK TO AIM · Z SWAPS SHOULDER':'FPP · FIRST PERSON');
}
perspectiveSelect.onchange=e=>setPerspective(e.target.value,'settings-select');
$('peek-mode').value=settings.peekMode;$('peek-mode').onchange=e=>{settings.peekMode=e.target.value;peekToggle=0;saveSettings();};
$('sensitivity').value=settings.sensitivity;$('sensitivity-value').textContent=settings.sensitivity.toFixed(1)+'×';$('sensitivity').oninput=e=>{settings.sensitivity=Number(e.target.value);$('sensitivity-value').textContent=settings.sensitivity.toFixed(1)+'×';saveSettings();};
settings.fov=Math.min(100,Math.max(65,Number(settings.fov)||76));
$('fov').value=settings.fov;$('fov-value').textContent=settings.fov+'°';$('fov').oninput=e=>{settings.fov=Number(e.target.value);$('fov-value').textContent=settings.fov+'°';saveSettings();};
$('export-saves').onclick=()=>{const data={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k?.startsWith('kinetic-'))data[k]=localStorage.getItem(k);}const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download='kinetic-saves.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
$('import-saves').onclick=()=>$('import-saves-file').click();
$('import-saves-file').onchange=async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>1048576)throw new Error('save file too large');const data=JSON.parse(await f.text());if(!data||typeof data!=='object'||Array.isArray(data))throw new Error('invalid save file');const entries=Object.entries(data).filter(([k,v])=>k.startsWith('kinetic-')&&typeof v==='string'&&v.length<=262144);if(!entries.length)throw new Error('no saves in file');if(!confirm(`Import ${entries.length} saved item(s)? This replaces your current KINETIC progress and settings on this browser.`))return;const backup={};for(const [k]of entries)backup[k]=localStorage.getItem(k);try{for(const [k,v]of entries)localStorage.setItem(k,v);}catch(err){for(const [k,v]of Object.entries(backup)){if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);}throw err;}location.reload();}catch{say('INVALID SAVE FILE',2.5);}finally{e.target.value='';}};
let listeningBind=null;
function renderBinds(){
 const list=$('keybind-list');list.replaceChildren();
 const custom=Object.keys(DEFAULT_BINDS).some(k=>bind(k)!==DEFAULT_BINDS[k]);
 $('binds-summary').textContent=custom?'CUSTOM':'DEFAULT';
 for(const action of Object.keys(DEFAULT_BINDS)){
  const label=document.createElement('span');label.textContent=BIND_LABELS[action];
  const btn=document.createElement('button');btn.type='button';btn.className='secondary';btn.style.minWidth='84px';
  btn.textContent=listeningBind===action?'PRESS KEY...':formatBind(bind(action));
  btn.onclick=()=>{listeningBind=action;renderBinds();};
  list.append(label,btn);
 }
}
renderBinds();
$('reset-binds').onclick=()=>{settings.binds={...DEFAULT_BINDS};listeningBind=null;saveSettings();renderBinds();};
for(const channel of ['music','effects']){$(channel+'-volume').value=settings[channel];$(channel+'-value').textContent=Math.round(settings[channel]*100)+'%';$(channel+'-volume').oninput=e=>{settings[channel]=Number(e.target.value);$(channel+'-value').textContent=Math.round(settings[channel]*100)+'%';sound.start();sound.levels();saveSettings();};}
$('adaptive-resolution').checked=settings.adaptiveResolution;$('adaptive-resolution').onchange=e=>{settings.adaptiveResolution=e.target.checked;resolution.reset();applyResolution();saveSettings();};
$('performance-toggle').checked=settings.performance;$('performance-toggle').onchange=e=>{settings.performance=e.target.checked;saveSettings();};
$('hud-toggle').checked=hudHidden;$('hud-toggle').onchange=e=>{hudHidden=e.target.checked;applyHudVisibility();};applyHudVisibility();
$('quality').value=settings.quality;$('quality').onchange=e=>setQuality(e.target.value);$('reduced-motion').checked=settings.reducedMotion;$('reduced-motion').onchange=e=>{settings.reducedMotion=e.target.checked;saveSettings();lobby.render();};$('audio-enabled').checked=settings.sound;$('audio-enabled').onchange=e=>setAudio(e.target.checked);$('sound').classList.toggle('sound-on',settings.sound);$('sound').setAttribute('aria-label',settings.sound?'Mute sound':'Enable sound');
$('mobile-dismiss').onclick=()=>{$('mobile-note').hidden=true;};if(matchMedia('(pointer:coarse)').matches&&innerWidth<900)$('mobile-note').hidden=false;
const touchEnabled=()=>settings.touchControls==='on'||(settings.touchControls==='auto'&&isTouchDevice());
$('touch-controls').value=settings.touchControls||'auto';$('touch-controls').onchange=e=>{settings.touchControls=e.target.value;saveSettings();touch.update(mode==='play'&&touchEnabled());};
const touch=createTouchControls({
 onLook:(dx,dy)=>{if(mode!=='play'||endAt)return;const scale=.0035*settings.sensitivity*(aimHeld?.64:1);game.player.yaw-=dx*scale;game.player.pitch=THREE.MathUtils.clamp(game.player.pitch-dy*scale,-1.35,1.35);},
 onShoot:active=>{if(mode!=='play'||endAt)return;sound.start();fireHeld=active;game.triggerHeld=active;if(active){if(game.player.weapon==='marksman'&&game.player.sprintRecovery>0)game.triggerQueued=true;shoot(game,{ads:aimHeld,moving:Math.hypot(game.player.vx,game.player.vz)>1});consumeEvents();}},
 onAim:active=>{aimHeld=active;},
 onReload:()=>{if(mode==='play'&&!endAt){reload(game);consumeEvents();}},
 onJump:()=>{if(mode==='play'&&!endAt){step(game,{...movement(),jump:true},0);}},
 onHeal:()=>{if(mode==='play'&&!endAt){heal(game);consumeEvents();}},
 onSmoke:()=>{if(mode==='play'&&!endAt){throwSmoke(game);consumeEvents();}},
 onFrag:()=>{if(mode==='play'&&!endAt){throwFrag(game);consumeEvents();}},
 onDash:()=>{if(mode==='play'&&!endAt){dash(game,movement());consumeEvents();}},
 onSwitchWeapon:()=>{if(mode==='play'&&!endAt){const idx=WEAPONS.findIndex(w=>w.id===game.player.weapon);switchWeapon(game,WEAPONS[(idx+1)%WEAPONS.length].id);consumeEvents();}},
 onPause:()=>{if(mode==='play')pause();}
});
const movement=()=>{const m=keys.movement();return{forward:Math.max(-1,Math.min(1,m.forward+touch.state.forward)),strafe:Math.max(-1,Math.min(1,m.strafe+touch.state.strafe))};};
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('mousedown',e=>{if(mode!=='play'||endAt)return;sound.start();if(document.pointerLockElement!==canvas){lookDragging=true;lock();}if(e.button===0){fireHeld=true;game.triggerHeld=true;if(game.player.weapon==='marksman'&&game.player.sprintRecovery>0)game.triggerQueued=true;shoot(game,{ads:aimHeld,moving:Math.hypot(game.player.vx,game.player.vz)>1});consumeEvents();}if(e.button===2)aimHeld=true;});
addEventListener('mouseup',e=>{if(e.button===0){fireHeld=false;game.triggerHeld=false;}if(e.button===2)aimHeld=false;lookDragging=false;});
addEventListener('wheel',e=>{if(mode!=='play'||endAt||!aimHeld)return;const weapon=game.player.weapon;if(weapon==='marksman'){e.preventDefault();stepScopeZoom(e.deltaY<0?1:-1);return;}if(!['rifle','smg','lmg'].includes(weapon))return;e.preventDefault();const levels=[1,1.5,2],i=levels.indexOf(reflexZoom),next=levels[Math.max(0,Math.min(levels.length-1,(i<0?0:i)+(e.deltaY<0?1:-1)))];if(next!==reflexZoom){reflexZoom=next;say(`REFLEX ${reflexZoom}×`,1.1);}} ,{passive:false});
addEventListener('mousemove',e=>{if(mode!=='play')return;if(document.pointerLockElement===canvas||lookDragging){const zoomFactor=aimHeld&&game.player.weapon==='marksman'?Math.min(.64,1.2/scopeZoom):(aimHeld?.64:1);const scale=.002*settings.sensitivity*zoomFactor;game.player.yaw-=e.movementX*scale;game.player.pitch=THREE.MathUtils.clamp(game.player.pitch-e.movementY*scale,-1.35,1.35);}});
document.addEventListener('pointerlockchange',()=>{const locked=document.pointerLockElement===canvas;if(locked&&mode==='play')canvas.focus({preventScroll:true});$('pointer-hint').hidden=locked||mode!=='play';if(!locked&&lockWasActive&&mode==='play'&&!endAt)pause();lockWasActive=locked;});
document.addEventListener('pointerlockerror',()=>{if(mode==='play')$('pointer-hint').hidden=false;});
// Capture keyboard input before embedding-page shortcuts can consume it.
window.addEventListener('keydown',e=>{
 const code=keyCode(e);if(listeningBind&&mode==='settings'){e.preventDefault();e.stopPropagation();if(code&&code!=='Escape'){settings.binds[listeningBind]=code;saveSettings();}listeningBind=null;renderBinds();return;}
 if(!e.repeat&&mode==='play'&&!endAt&&aimHeld&&game.player.weapon==='marksman'){if(e.code==='Equal'||e.code==='NumpadAdd'){e.preventDefault();stepScopeZoom(1);return;}if(e.code==='Minus'||e.code==='NumpadSubtract'){e.preventDefault();stepScopeZoom(-1);return;}if(e.code==='KeyY'){e.preventDefault();scopeClear=!scopeClear;say(scopeClear?'SCOPE: CLEAR':'SCOPE: FULL',1.1);return;}}
 if(!code)return;
 if(opening.active){if(code==='Escape'){e.preventDefault();opening.skip();}return;}
 if(lobby.active&&mode==='menu'){if(code==='Escape'){e.preventDefault();lobby.close();}return;}
 if(code==='KeyT'&&game.story){e.preventDefault();if(!e.repeat){if(mode==='story')resume();else if(mode==='play'||mode==='pause')openStory();}return;}
 if(code==='F3'){e.preventDefault();if(!e.repeat){settings.performance=!settings.performance;$('performance-toggle').checked=settings.performance;saveSettings();}return;}
 if(code==='KeyT'&&game.frontline){e.preventDefault();if(!e.repeat){if(mode==='frontline')resume();else if(mode==='play'||mode==='pause')openFrontline();}return;}
 if(code==='KeyT'&&game.combat){e.preventDefault();if(!e.repeat){if(mode==='combat')resume();else if(mode==='play'||mode==='pause')openCombat();}return;}
 if(code==='KeyT'&&game.training){e.preventDefault();if(!e.repeat){if(mode==='range')resume();else if(mode==='play'||mode==='pause')openRange();}return;}
 if(code==='KeyU'&&!Object.values(settings.binds).includes('KeyU')){e.preventDefault();if(!e.repeat&&(mode==='play'||mode==='pause')){hudHidden=!hudHidden;applyHudVisibility();if(!hudHidden)say('HUD ON · U HIDES IT FOR RECORDING',1.4);}return;}
 if(code==='KeyM'){e.preventDefault();if(mode==='play')openMap();else if(mode==='map')resume();return;}
 if(code==='Escape'){if(mode==='map'||mode==='range'||mode==='combat'||mode==='frontline'||mode==='story')resume();else if(mode==='play')pause();else if(mode==='pause')resume();else if(mode==='settings')closeSettings();else if(mode==='help')$('close-help').click();return;}
 if(mode!=='play'||endAt)return;
 e.preventDefault();e.stopPropagation();keys.down(e);
 if(e.repeat)return;if(code===bind('shoulder')&&settings.perspective==='tpp'){settings.shoulder*=-1;saveSettings();say(settings.shoulder<0?'LEFT SHOULDER':'RIGHT SHOULDER');}if(code===bind('perspective'))setPerspective(settings.perspective==='fpp'?'tpp':'fpp','KeyN');if(/^Digit[1-6]$/.test(code))switchWeapon(game,WEAPONS[Number(code.slice(-1))-1].id);if(code===bind('reload'))reload(game);if(code===bind('dash'))dash(game,movement());if(code===bind('heal'))heal(game);if(code===bind('smoke'))throwSmoke(game);if(code===bind('frag'))throwFrag(game);if(code==='KeyB'&&game.training)refillTraining(game);if(code==='KeyB'&&game.combat)refillCombatTraining(game);if(code===bind('interact')){if(nearCombatExit(game)){finishCombatTraining(game);consumeEvents();updateHud();return;}const station=nearbyTrainingStation(game);if(station)openRange(station.id);else if(!nearbyObjective(game))resupply(game);}
 if((code===bind('peekLeft')||code===bind('peekRight'))&&settings.peekMode==='toggle'){const side=code===bind('peekLeft')?-1:1;peekToggle=peekToggle===side?0:side;}consumeEvents();
},{capture:true});
window.addEventListener('keyup',e=>{keys.up(e);if(mode==='play'&&keyCode(e)){e.preventDefault();e.stopPropagation();}},{capture:true});
addEventListener('blur',()=>{if(mode==='play')pause();else clearInput();});document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')pause();});
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();$('error').hidden=false;$('error-message').textContent='The graphics context was interrupted. Reload to restore the arena. Your best score is saved.';});
setQuality(settings.quality);
function frame(){
 requestAnimationFrame(frame);const debugFrameStart=typeof window!=='undefined'&&window.__kineticDebugEnabled?performance.now():0;const debugPhaseTimes={};let debugPerfCursor=debugFrameStart;const stampDebugPhase=name=>{if(debugFrameStart){const at=performance.now();debugPhaseTimes[name]=at-debugPerfCursor;debugPerfCursor=at;}};const now=performance.now(),elapsed=now-lastFrameTime,dt=Math.min(elapsed/1000,.05);frameMeter.sample(now,elapsed,mode==='play');if(settings.adaptiveResolution&&resolution.sample(elapsed,mode==='play'&&!document.hidden&&document.hasFocus()))applyResolution();lastFrameTime=now;time+=dt;
 // The lobby uses one captured arena image. Do not render the hidden world every frame.
 if(mode!=='play')touch.update(false);
 const introPlaying=mode==='opening'&&$('opening')?.dataset.state==='playing';
 if(mode==='opening')opening.update(Math.min(1,elapsed/1000));
 if(!introPlaying&&(mode==='menu'||mode==='opening'||mode==='help'||mode==='settings'&&['menu','help'].includes(panelFrom))){sound.update(false);return;}
 if(mode==='play'){
  touch.update(!endAt&&touchEnabled());
  if(!endAt){if(game.combat&&!game.combat.result)game.combat.elapsed+=Math.max(0,elapsed/1000-dt);if(keys.has('KeyJ'))game.player.yaw+=dt*1.5;if(keys.has('KeyL'))game.player.yaw-=dt*1.5;if(keys.has('KeyI'))game.player.pitch=Math.min(1.35,game.player.pitch+dt);if(keys.has('KeyK'))game.player.pitch=Math.max(-1.35,game.player.pitch-dt);
   if(keys.has(bind('sprint'))||keys.has('ShiftRight'))peekToggle=0;
   step(game,{...movement(),interact:keys.has(bind('interact'))||touch.state.interact,peek:settings.peekMode==='hold'?Number(keys.has(bind('peekRight')))-Number(keys.has(bind('peekLeft'))):peekToggle,jump:keys.has(bind('jump')),sprint:keys.has(bind('sprint'))||keys.has('ShiftRight')||touch.state.sprint,crouch:keys.has(bind('crouch'))||keys.has('ControlLeft'),ads:aimHeld,shoot:fireHeld},dt);consumeEvents();}stampDebugPhase('simulation');
  const p=game.player,w=currentWeapon(game),moving=Math.hypot(p.vx,p.vz),bob=settings.reducedMotion?0:Math.sin(time*(moving>6?14:10))*Math.min(moving/6,1)*.018*(p.grounded?1:0)*(aimHeld?.25:1);
  const scopedWeapon=w.id==='marksman'||w.id==='rifle'||w.id==='lmg';
  const view=eye(p),wantsThirdPerson=settings.perspective==='tpp'&&!(aimHeld&&scopedWeapon);
  const traceCamera=(o,d,max)=>{let limit=worldDistance(o,d,max);for(let t=.08;t<limit;t+=.08){if(o.y+d.y*t<floorHeight(o.x+d.x*t,o.z+d.z*t)+.2){limit=t;break;}}return limit;};
  const cameraProbeStarted=debugFrameStart?performance.now():0;
  const orbit=wantsThirdPerson?shoulderCamera.update(view,p.yaw,p.pitch,traceCamera,{dt,shoulder:settings.shoulder,aim:aimHeld,sprint:p.sprinting,reducedMotion:settings.reducedMotion}):null;
  const cameraProbeMs=debugFrameStart?performance.now()-cameraProbeStarted:0;
  thirdPersonActive=!!(wantsThirdPerson&&orbit&&thirdPersonClearanceSafe(orbit.distance,thirdPersonAutoFallback));
  thirdPersonAutoFallback=!!(wantsThirdPerson&&!thirdPersonActive);
  if(!thirdPersonActive)shoulderCamera.reset();
  camera.position.set(thirdPersonActive?orbit.x:view.x,thirdPersonActive?orbit.y:view.y+bob,thirdPersonActive?orbit.z:view.z);
  const playerViewStarted=debugFrameStart?performance.now():0;
  playerView.update(p,w,{dt,time,camera,reducedMotion:settings.reducedMotion,visible:thirdPersonActive,distance:thirdPersonActive?orbit.distance:0});
  const playerViewMs=debugFrameStart?performance.now()-playerViewStarted:0;
  stampDebugPhase('cameraAndRig');if(debugFrameStart)window.__kineticTPPLastPhaseTimes={cameraProbeMs,playerViewMs};
  $('view-indicator').textContent=(thirdPersonActive?`TPP · ${settings.shoulder<0?'LEFT':'RIGHT'}${aimHeld?' · AIM':''} · Z SWAP`:settings.perspective==='tpp'&&aimHeld&&w.id==='marksman'?'TPP · SCOPE':thirdPersonAutoFallback?'FPP · COVER':'FPP')+' · N';
  let tppLookTarget=null;
  if(thirdPersonActive){
   tppLookTarget=thirdPersonLookTarget(p,{yaw:p.yaw+(p.recoilYaw||0),pitch:p.pitch+(p.recoilPitch||0)});
   camera.lookAt(tppLookTarget.x,tppLookTarget.y,tppLookTarget.z);
   camera.rotation.z=-p.lean*.10;
  }else{
   camera.rotation.set(p.pitch+(p.recoilPitch||0),p.yaw+(p.recoilYaw||0),-p.lean*.10,'YXZ');
  }
  if(typeof window!=='undefined'&&window.__kineticDebugEnabled)window.__kineticCameraDebug={
   perspective:settings.perspective,mode,phase:game.phase,thirdPersonActive,requestedThirdPerson:wantsThirdPerson,autoFallback:thirdPersonAutoFallback,
   player:{x:p.x,y:p.y,z:p.z,eye:p.eye,yaw:p.yaw,pitch:p.pitch,vx:p.vx,vz:p.vz,grounded:p.grounded},
   orbit:orbit?{x:orbit.x,y:orbit.y,z:orbit.z,distance:orbit.distance}:null,
   camera:{x:camera.position.x,y:camera.position.y,z:camera.position.z,rotation:camera.rotation.toArray()},
   lookTarget:tppLookTarget,
   model:playerView.debugState()
  };
  aimBlend+=(Number(p.ads)-aimBlend)*(1-Math.exp(-dt*handlingFor(w).adsSpeed));scopeZoomDisplay+=(scopeZoom-scopeZoomDisplay)*(1-Math.exp(-dt*14));const baseFov=thirdPersonActive?Math.max(58,(settings.fov||76)-12):(settings.fov||76);const scopedAds=!thirdPersonActive&&w.id==='marksman';const adsFov=scopedAds?Math.max(10,baseFov/scopeZoomDisplay):(baseFov-w.zoom)/reflexZoom;const fov=(baseFov+(adsFov-baseFov)*aimBlend)+(p.dash>0&&!settings.reducedMotion?8:0);camera.fov+=(fov-camera.fov)*(1-Math.exp(-dt*12));camera.updateProjectionMatrix();
  if(!settings.reducedMotion){camera.rotation.x+=Math.sin(time*63)*blastKick;camera.rotation.z+=Math.cos(time*49)*blastKick*.6;}blastKick*=Math.exp(-dt*13);
  sprintBlend+=((p.sprinting||p.sprintRecovery>0?1:0)-sprintBlend)*(1-Math.exp(-dt*10));
  const reloadT=p.reload>0?1-p.reload/p.reloadTotal:0,tilt=p.reload>0?Math.sin(Math.PI*reloadT):0,handling=handlingFor(w),sway=settings.reducedMotion?0:Math.sin(time*1.8)*.0025*handling.sway*(1-aimBlend*.85),weight=handling.weight;
  medModel.visible=p.healing>0&&!thirdPersonActive;medModel.position.set(0,-.3+Math.sin(time*6)*.008,-.65);medModel.rotation.z=Math.sin(time*4)*.025;rifle.visible=!thirdPersonActive&&!p.healing&&!(w.id==='marksman'&&aimBlend>.55);
  // Wall proximity: retract and raise the viewmodel instead of clipping into geometry.
  const eyePos=eye(p),clearance=worldDistance(eyePos,direction(p.yaw,p.pitch),1.15),sideClearance=worldDistance(eyePos,{x:Math.cos(p.yaw),y:0,z:-Math.sin(p.yaw)},.85);
  const pullTarget=thirdPersonActive?0:Math.max(0,Math.min(1,Math.max((1.05-clearance)/.75,(.72-sideClearance)/.5)));
  wallPull+=(pullTarget-wallPull)*(1-Math.exp(-dt*14));
  rifle.position.set(.28*(1-aimBlend)+sway-wallPull*.16,-.25+aimBlend*.055-bob*.4*weight-tilt*.12-p.switching*.7-sprintBlend*.12-wallPull*.10,-.70+aimBlend*.15+recoil+tilt*.09+wallPull*.38);rifle.rotation.set(.14*(1-aimBlend)+recoil*.4+tilt*.35+sprintBlend*.35+sway*.4+wallPull*.55,.16*(1-aimBlend)-tilt*.25+wallPull*.18,tilt*-.45+(settings.reducedMotion?0:Math.sin(time*7)*.004*moving)*(1-aimBlend));
  const model=weaponModels.get(w.id);model.animateBolt(p.fire>0?Math.max(0,1-(w.interval-p.fire)/.07):0);model.animateReload(p,w,reloadT);if(model.handguard){const cycle=w.interval-p.fire;model.handguard.position.z=w.id==='shotgun'&&!p.reload&&p.fire>0&&cycle>.10&&cycle<.42?Math.sin((cycle-.10)/.32*Math.PI)*.18:0;}recoil*=Math.exp(-dt*(20/Math.sqrt(weight)));
  if(moving>1.5&&p.grounded){footsteps+=dt;if(footsteps>(moving>6?.29:.42)){sound.sound('step',{surface:MAP.id==='quarry'?'sand':game.player.y>.3?'metal':'concrete'});footsteps=0;}}
  ballistics.update(dt);
  if(endAt&&time>=endAt)endGame(game.phase==='won');stampDebugPhase('weaponAndBallistics');
 }else if(mode==='menu'||mode==='opening'||mode==='help'||mode==='settings'&&panelFrom==='menu'){
  playerView.hide();const view=MAP.camera;
  if(mode==='opening'&&$('opening')?.dataset.state==='playing'&&!settings.reducedMotion){
   const p=Math.min(1,Math.max(0,parseFloat($('opening').style.getPropertyValue('--film-progress'))||0));
   const ease=p*p*(3-2*p),angle=ease*1.05;
   const rx=view.x-view.tx,rz=view.z-view.tz,radius=Math.max(15,Math.hypot(rx,rz)*(1-ease*.40)),baseAngle=Math.atan2(rx,rz);
   camera.position.set(view.tx+Math.sin(baseAngle+angle)*radius,Math.max(8.5,view.y*(1-ease*.25)),view.tz+Math.cos(baseAngle+angle)*radius);
   camera.lookAt(view.tx,view.ty+1,view.tz);camera.fov=68-ease*12;camera.updateProjectionMatrix();
   // Patrols and distant tracer fire: the map is occupied, not empty.
   const patrol=game.enemies.filter(e=>e.id>=900);
   for(const e of patrol){e.yaw+=Math.sin(time*.35+e.id)*dt*.18;e.vx=-Math.sin(e.yaw)*1.15;e.vz=-Math.cos(e.yaw)*1.15;e.x+=e.vx*dt;e.z+=e.vz*dt;if(Math.abs(e.x)>42||Math.abs(e.z)>50)e.yaw+=Math.PI;e.y=floorHeight(e.x,e.z);}
   if(p>.42&&patrol.length>2&&time>introTracerAt){introTracerAt=time+(p<.85?.4+Math.random()*.35:.85+Math.random()*.7);const a=patrol[Math.floor(Math.random()*patrol.length)],b=patrol[Math.floor(Math.random()*patrol.length)];if(a!==b){const from={x:a.x,y:(a.y||0)+1.45,z:a.z},to={x:b.x+(Math.random()-.5)*6,y:(b.y||0)+1.1,z:b.z+(Math.random()-.5)*6};ballistics.tracer(from,to,true);ballistics.burst(from,'#ffd39a',5);ballistics.burst(to,'#ffd39a',8);}}
   // Warm rim light behind the patrol so the figures read against the dusk; intro only.
   if(!introLight){introLight=new THREE.PointLight('#ffb066',0,52,1.6);scene.add(introLight);}
   if(patrol.length){const cx=patrol.reduce((s,e)=>s+e.x,0)/patrol.length,cz=patrol.reduce((s,e)=>s+e.z,0)/patrol.length,dx=cx-camera.position.x,dz=cz-camera.position.z,dl=Math.hypot(dx,dz)||1;introLight.position.set(cx+dx/dl*7,6.5,cz+dz/dl*7);introLight.intensity=110*Math.min(1,Math.max(0,(p-.42)/.14))*(p>.92?Math.max(0,(1-p)/.08):1);}
   ballistics.update(dt);
  }else{
   if(introLight)introLight.intensity=0;
   camera.position.set(view.x+(settings.reducedMotion?0:Math.sin(time*.08)*.8),view.y,view.z);camera.lookAt(view.tx,view.ty,view.tz);camera.fov=63;camera.updateProjectionMatrix();
  }
 }
 if(mode!=='play'){medModel.visible=false;playerView.hide();}const showScope=mode==='play'&&!thirdPersonActive&&game.player.weapon==='marksman'&&aimBlend>.55&&!game.player.healing;$('scope-overlay').hidden=!showScope;$('crosshair').hidden=showScope;$('scope-overlay').classList.toggle('clear-scope',scopeClear);if(showScope){const swayScale=settings.reducedMotion?0:(game.player.crouching?1.4:3.6);$('scope-overlay').style.setProperty('--sway-x',`${Math.sin(time*1.5)*swayScale}px`);$('scope-overlay').style.setProperty('--sway-y',`${Math.cos(time*2.1)*swayScale*.75}px`);$('scope-label').textContent=`${currentWeapon(game).name} / ${scopeZoom}× OPTIC · SCROLL ZOOM · Y ${scopeClear?'FULL':'CLEAR'}`;}
 const animate=mode==='play'||mode==='menu'||mode==='opening'||mode==='help';if(animate){rotors.forEach(f=>f.rotation.z+=dt*3.5);dust.rotation.y=Math.sin(time*.02)*.015;}environment.update(time,camera,animate&&!settings.reducedMotion);
 syncBots(animate?dt:0);trainingTargets?.update(game,mode!=='menu'&&mode!=='opening'&&mode!=='help'&&!(mode==='settings'&&panelFrom==='menu'),camera);syncFieldProps();smokeView.update(game,settings.reducedMotion,!['menu','opening','help'].includes(mode)&&!(mode==='settings'&&panelFrom==='menu'));objectiveView.update(game,time,mode!=='menu'&&mode!=='opening'&&mode!=='help'&&!(mode==='settings'&&panelFrom==='menu'));
 explosionView.update(mode==='play'?dt:0,camera);stampDebugPhase('worldAndAgentSync');
 muzzle.visible=mode==='play'&&!thirdPersonActive&&time<muzzleUntil;muzzleLight.intensity=muzzle.visible?2.6:0;if(muzzle.visible){muzzleMesh.rotation.y=Math.random()*Math.PI;muzzleMesh.scale.setScalar(.85+Math.random()*.4);muzzle.getWorldPosition(muzzleLight.position);}
 const hit=mode==='play'?traceShot(game,eye(game.player),direction(game.player.yaw+(game.player.recoilYaw||0),game.player.pitch+(game.player.recoilPitch||0))):null;
 const visibleTarget=!!hit?.enemy&&!smokeObscures(game.smokes,eye(game.player),hit.point);
 $('target-readout').hidden=!visibleTarget||mode!=='play';if(visibleTarget){$('target-role').textContent=hit.enemy.trainingTarget?'RANGE TARGET · 100 HP':enemyProfile(hit.enemy.role).name+' · '+enemyProfile(hit.enemy.role).gun;$('target-health').style.width=Math.max(0,hit.enemy.hp/(hit.enemy.maxHp||100)*100)+'%';}
 $('hit-detail').style.opacity=time<hitUntil?'1':'0';
 if(thirdPersonActive&&hit){camera.updateMatrixWorld();temp.set(hit.point.x,hit.point.y,hit.point.z).project(camera);const x=Math.max(3,Math.min(97,(temp.x+1)*50)),y=Math.max(3,Math.min(97,(1-temp.y)*50));for(const id of ['crosshair','hitmarker']){$(id).style.left=`${x}%`;$(id).style.top=`${y}%`;}$('crosshair').classList.toggle('cover-blocked',hit.distance<1.5&&!hit.enemy);}else{for(const id of ['crosshair','hitmarker']){$(id).style.left='50%';$(id).style.top='50%';}$('crosshair').classList.remove('cover-blocked');}
 $('crosshair').classList.toggle('shotgun',game.player.weapon==='shotgun');
 $('crosshair').classList.toggle('on-enemy',visibleTarget);$('crosshair').classList.toggle('aiming',aimHeld);$('crosshair').style.setProperty('--spread',`${(game.player.weapon==='shotgun'?(aimHeld?12:20):4)+recoil*80+game.player.bloom*9+Math.min(Math.hypot(game.player.vx,game.player.vz),7)}px`);
 $('hitmarker').style.opacity=time<hitUntil?'1':'0';$('hitmarker').classList.toggle('pop',hitUntil-time>.14);$('kill-confirm').classList.toggle('visible',time<killUntil);$('damage-direction').style.opacity=time<damageUntil?'1':'0';$('flash').style.opacity=time<damageUntil?'.7':game.player.hp<30&&mode==='play'?'.14':'0';$('speed-lines').style.opacity=mode==='play'&&game.player.dash>0&&!settings.reducedMotion?'1':'0';
 if(time>toastUntil)$('toast').classList.remove('visible');if(time>zonePromptUntil){$('zone-prompt').classList.remove('visible');$('zone-prompt').hidden=true;}if(mode==='play'&&time-hintsShownAt>10)$('hud').classList.add('hints-faded');if(time-lastUi>.08&&mode!=='menu'){updateHud();lastUi=time;}
 $('heal-flash').style.opacity=time<healUntil?'.4':'0';
 $('smoke-cover').style.opacity=mode==='play'?String(smokeExposure(game.smokes,camera.position)*.98):'0';
 $('performance-meter').hidden=!settings.performance;$('performance-meter').textContent=frameMeter.text()+(settings.adaptiveResolution?' · RES '+Math.round(resolution.scale*100)+'%':'');
 localLighting.update(camera.position,dt,time);stampDebugPhase('hudAndLighting');
 renderer.shadowMap.needsUpdate=shadowBudget.update(now,renderProfile(settings.quality).shadowHz,mode==='play');
 const renderStarted=debugFrameStart?performance.now():0;
 sound.update(mode==='play'&&!endAt);renderFrame();
 if(debugFrameStart){
  const renderMs=performance.now()-renderStarted;stampDebugPhase('render');
  const frameDiagnostic={phases:{...debugPhaseTimes},renderMs,frameMs:performance.now()-debugFrameStart};
  window.__kineticTPPFramePerfLatest=frameDiagnostic;window.__kineticTPPFramePerf=frameDiagnostic;
  const previous=window.__kineticTPPFramePerfMax;if(!previous||frameDiagnostic.frameMs>previous.frameMs)window.__kineticTPPFramePerfMax=frameDiagnostic;
 }
}
let sessionEntered=false;try{sessionEntered=sessionStorage.getItem('kinetic-lobby-entered-v2')==='1';}catch{}
const directEntry=MAP.training||MAP.combatTraining||DIRECT_LOBBY;
if(directEntry||sessionEntered)ensureLobbyBoot();
opening.auto(directEntry);
if(AUTOSTART){
 // The rigged model may still be loading; retry briefly instead of
 // dropping the player in the lobby after pressing Play on another map.
 let autostartTries=0;
 const tryAutostart=()=>{if(mode==='play')return;start(AUTOSTART==='practice');if(mode!=='play'&&++autostartTries<60)setTimeout(tryAutostart,250);};
 tryAutostart();
}
// Lobby picker/menu and the captured arena preview are not needed for the
// title screen; build them once the browser is idle so ENTER LOBBY is
// responsive immediately. ensureLobbyBoot() also runs synchronously if the
// player enters before the idle callback fires.
if(typeof requestIdleCallback==='function')requestIdleCallback(ensureLobbyBoot,{timeout:1500});else setTimeout(ensureLobbyBoot,350);
Promise.allSettled([agentModels.prepare(renderer,camera),explosionView.prepare(renderer,camera),ballistics.prepare(renderer,camera),trainingTargets?.prepare(renderer,camera)]);
frame();

// Capture the actual arena once. Restore all renderer settings before gameplay.
function captureLobbyMap(){
 const size=renderer.getSize(new THREE.Vector2()),ratio=renderer.getPixelRatio(),aspect=camera.aspect,fov=camera.fov,shadows=renderer.shadowMap.enabled;
 const position=camera.position.clone(),rotation=camera.quaternion.clone();
 try{
  playerView.hide();const view=MAP.camera;camera.position.set(view.x,view.y,view.z);camera.lookAt(view.tx,view.ty,view.tz);camera.fov=63;camera.aspect=2.7;camera.updateProjectionMatrix();
  renderer.setPixelRatio(1);renderer.setSize(1080,400,false);renderer.shadowMap.enabled=true;renderer.shadowMap.needsUpdate=true;
  environment.update(0,camera,false);localLighting.update(camera.position,1,0);renderFrame();
  const img=$('lobby-map-preview'),shot=canvas.toDataURL('image/webp',.88);img.dataset.capturedSrc=shot;img.dataset.capturedBadge='IN-GAME VIEW';
  bannerCache.set(MAP.id,shot);capturedPreviews.add(MAP.id);try{localStorage.setItem('nbs-map-capture-34.8-'+MAP.id,shot);}catch{}
 }catch{
  const banner=mapBanner(MAP.id);
  if(banner){const img=$('lobby-map-preview');img.dataset.capturedSrc=banner;img.dataset.capturedBadge='MAP OVERVIEW';}
 }finally{
  lobby.render();
  renderer.shadowMap.enabled=shadows;renderer.setPixelRatio(ratio);renderer.setSize(size.x,size.y,false);camera.position.copy(position);camera.quaternion.copy(rotation);camera.aspect=aspect;camera.fov=fov;camera.updateProjectionMatrix();shadowBudget.invalidate();
 }
}

function renderMapPicker(){
 const layouts=MAP_LAYOUTS;
 const poster=$('chapter-map').getContext('2d'),scale=2.5,sx=x=>300+x*scale,sz=z=>135+z*scale;poster.fillStyle='#152b2f';poster.fillRect(0,0,600,270);poster.strokeStyle='#8ebbb826';for(let x=0;x<600;x+=30){poster.beginPath();poster.moveTo(x,0);poster.lineTo(x,270);poster.stroke();}poster.fillStyle='#92b8ae6b';for(const b of districtLayout.COVER)drawCover(poster,b,sx,sz,scale);poster.strokeStyle='#ecc590';poster.lineWidth=2;poster.setLineDash([4,5]);poster.beginPath();[[0,46],[3,-8],[-35,-20],[0,-42]].forEach(([x,z],i)=>{if(i)poster.lineTo(sx(x),sz(z));else poster.moveTo(sx(x),sz(z));});poster.stroke();poster.setLineDash([]);for(const [x,z]of [[0,46],[3,-8],[-35,-20],[0,-42]]){poster.fillStyle='#f3ce9c';poster.beginPath();poster.arc(sx(x),sz(z),4,0,Math.PI*2);poster.fill();}
 $('map-options').innerHTML=MAPS.map(m=>`<a class="map-choice ${m.id===MAP.id?'selected':''}" data-map="${m.id}" href="?map=${m.id}" ${m.id===MAP.id?'aria-current="true"':''} aria-label="Choose map ${m.name}"><canvas width="420" height="230" aria-hidden="true"></canvas><span><b>${m.name}</b><small>${m.style}</small></span></a>`).join('');
 for(const [i,card] of Array.from($('map-options').children).entries())drawMapCard(card.querySelector('canvas'),layouts[MAPS[i].id],MAPS[i]);
}
