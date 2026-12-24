import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createLobbyUI} from '../dist/lobby.js';
import {playDestination} from '../dist/lobby-navigation.js';

// Rakesh video 2026-12-24 18:41 IST: in Story (Chapter 01, District 09)
// clicking the Citadel card reloaded the page, flashed the title screen,
// showed Endless + INITIALIZING + empty weapons, then jumped to Chapter 04.
// Map cards must select in place; in Story they preview only and the
// chapter follows saved progress, never the clicked card.
function bootLobby({runMode='story',saved={}}={}){
 const elements=new Map(),replaced=[];
 const makeEl=()=>{
  const classes=new Set();
  const el={hidden:false,textContent:'',innerHTML:'',href:'',value:'0',disabled:false,
   dataset:{},style:{},attrs:{},children:[],qs:{},handlers:{},
   classList:{toggle(c,on){on?classes.add(c):classes.delete(c);},add:c=>classes.add(c),remove:c=>classes.delete(c),contains:c=>classes.has(c)},
   setAttribute(k,v){el.attrs[k]=v;},getAttribute(k){return el.attrs[k]??null;},removeAttribute(k){delete el.attrs[k];},
   querySelector(sel){return el.qs[sel]??=makeEl();},
   querySelectorAll(){return[];},
   append(c){el.children.push(c);},appendChild(c){el.children.push(c);},
   replaceChildren(...c){el.children=c;},
   addEventListener(type,fn){el.handlers[type]=fn;},
   focus(){},closest(){return null;}};
  return el;
 };
 const store=new Map(Object.entries(saved));
 globalThis.localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k),key:i=>[...store.keys()][i]??null,get length(){return store.size;}};
 globalThis.location={search:'?map=district&mode='+runMode,href:'https://rakeshkumar0804.github.io/NBS/?map=district&mode='+runMode};
 globalThis.history={replaceState:(s,t,u)=>{replaced.push(String(u));globalThis.location.href=String(u);}};
 const body=makeEl();
 const docQs=new Map();
 globalThis.document={
  body,activeElement:null,
  getElementById:id=>{if(!elements.has(id))elements.set(id,makeEl());return elements.get(id);},
  querySelector:sel=>{if(!docQs.has(sel))docQs.set(sel,makeEl());return docQs.get(sel);},
  createElement:()=>makeEl()
 };
 const cards=['district','harbor','quarry','citadel','substation'].map(id=>{
  const card=makeEl();
  card.dataset.map=id;
  card.href='https://rakeshkumar0804.github.io/NBS/?map='+id+'&mode='+runMode;
  card.qs.canvas={toDataURL:()=>'data:thumb-'+id};
  card.closest=sel=>sel==='a.map-choice'?card:null;
  return card;
 });
 const $=id=>globalThis.document.getElementById(id);
 $('map-options').querySelectorAll=sel=>sel==='a'?cards:[];
 $('frontline-daily').attrs['aria-pressed']='false';
 $('frontline-wave').attrs['aria-pressed']='false';
 $('start').querySelector('span').textContent='REPLAY STORY';
 $('story-save-status').textContent='CHAPTER COMPLETE · REPLAY AVAILABLE';
 $('campaign-progress').textContent='0 / 8 CLEARED';
 $('deployment-name').textContent='FIRST BREACH';
 $('deployment-detail').textContent='MISSION 01';
 let mode=runMode;
 const lobby=createLobbyUI({
  map:{id:'district',name:'District 09',tag:'BREACH / INDUSTRIAL',route:'Breach → sabotage → extract',description:'d'},
  settings:{weapon:'rifle',extendedMags:true,reducedMotion:false,difficulty:'standard'},
  getRunMode:()=>mode,getStartHere:()=>false,
  sound:{start(){},sound(){}},onWeaponSelect(){}});
 lobby.render();
 const click=(id,extra={})=>{
  const card=cards.find(c=>c.dataset.map===id);
  const event={target:card,button:0,defaultPrevented:false,preventDefault(){event.defaultPrevented=true;},...extra};
  $('map-options').handlers.click(event);
  return event;
 };
 return {lobby,elements,cards,replaced,click,$,setMode:m=>{mode=m;lobby.render();}};
}

test('story map click previews in place: no navigation, chapter stays at progress',()=>{
 const {lobby,click,replaced,$,cards}=bootLobby({runMode:'story'});
 const event=click('citadel');
 assert.equal(event.defaultPrevented,true,'plain click intercepted, page does not reload');
 assert.equal(lobby.selectedMapId,'citadel');
 const url=new URL(replaced.at(-1));
 assert.equal(url.searchParams.get('map'),'citadel');
 assert.equal(url.searchParams.get('mode'),'story');
 assert.equal($('lobby-map-name').textContent,'Citadel','banner previews the clicked map');
 assert.equal($('lobby-selection-tag').textContent,'CHAPTER 01','chapter does not jump to 04');
 assert.equal($('lobby-selection-name').textContent,'Black Signal');
 assert.match($('lobby-selection-detail').textContent,/District 09/);
 assert.match($('lobby-map-note').textContent,/Previewing Citadel — CHAPTER 01 on District 09 stays selected/);
 assert.equal($('start').querySelector('span').textContent,'REPLAY STORY','Play still targets Chapter 01');
 assert.equal($('lobby-map-preview').src,'data:thumb-citadel');
 assert.ok(cards.find(c=>c.dataset.map==='citadel').classList.contains('selected'));
 assert.ok(!cards.find(c=>c.dataset.map==='district').classList.contains('selected'));
 // Previewing Substation (no chapter) also keeps the chapter.
 click('substation');
 assert.equal($('lobby-selection-tag').textContent,'CHAPTER 01');
 assert.match($('lobby-map-note').textContent,/Previewing Substation/);
 // Back to the loaded map: preview state clears.
 click('district');
 assert.equal($('lobby-map-name').textContent,'District 09');
 assert.doesNotMatch($('lobby-map-note').textContent,/Previewing/);
});

test('endless map click selects in place and updates URL via replaceState',()=>{
 const {lobby,click,replaced,$}=bootLobby({runMode:'frontline'});
 const event=click('quarry');
 assert.equal(event.defaultPrevented,true);
 assert.equal(lobby.selectedMapId,'quarry');
 const url=new URL(replaced.at(-1));
 assert.equal(url.searchParams.get('map'),'quarry');
 assert.equal(url.searchParams.get('mode'),'frontline');
 assert.equal($('lobby-map-name').textContent,'Redstone');
 assert.match($('lobby-map-note').textContent,/Redstone selected — it loads when you press Play/);
 assert.equal($('start').querySelector('span').textContent,'PLAY ENDLESS');
});

test('missions preview shows that map progress, disables loaded-map mission list',()=>{
 const saved={'kinetic-missions-harbor-v1':JSON.stringify({version:1,completed:{standard:{a:{score:1,seconds:60},b:{score:2,seconds:70}}}})};
 const {click,$}=bootLobby({runMode:'campaign',saved});
 click('harbor');
 assert.equal($('lobby-selection-tag').textContent,'2 / 8 CLEARED','progress of previewed map, not loaded map');
 assert.equal($('lobby-mission-select').disabled,true);
 assert.equal($('start').querySelector('span').textContent,'PLAY MISSIONS');
 assert.equal($('start').disabled,false);
 click('district');
 assert.equal($('lobby-mission-select').disabled,false);
 assert.equal($('start').querySelector('span').textContent,'PLAY MISSION 01');
});

test('modifier click keeps native link behaviour (new tab still works)',()=>{
 const {lobby,click}=bootLobby({runMode:'story'});
 const event=click('citadel',{ctrlKey:true});
 assert.equal(event.defaultPrevented,false);
 assert.equal(lobby.selectedMapId,'district','selection unchanged');
});

test('playDestination lands straight in the run on the chosen map',()=>{
 const daily=new URLSearchParams(playDestination('citadel','frontline',{daily:true}));
 assert.equal(daily.get('map'),'citadel');assert.equal(daily.get('mode'),'frontline');
 assert.equal(daily.get('challenge'),'daily');assert.equal(daily.get('play'),'1');
 const wave=new URLSearchParams(playDestination('quarry','frontline',{wave:true}));
 assert.equal(wave.get('challenge'),'wave');assert.equal(wave.has('play'),true);
 const story=new URLSearchParams(playDestination('substation','story'));
 assert.equal(story.get('map'),'district','story from Substation starts Chapter 01');
 const explore=new URLSearchParams(playDestination('harbor','campaign',{practice:true,fresh:true,debug:true}));
 assert.equal(explore.get('practice'),'1');assert.equal(explore.get('fresh'),'1');assert.equal(explore.get('debug'),'1');
 assert.equal(explore.has('challenge'),false,'daily/wave never leak into missions');
});

test('lobby controls never navigate; only Play loads another map',()=>{
 const lobby=readFileSync(new URL('../dist/lobby.js',import.meta.url),'utf8');
 const frontline=readFileSync(new URL('../dist/frontline-ui.js',import.meta.url),'utf8');
 assert.doesNotMatch(lobby,/location\.href\s*=/,'map click must not assign location');
 assert.doesNotMatch(frontline,/location\.href\s*=/,'mode click must not assign location');
 assert.match(frontline,/\$\('mode-story'\)\.onclick=\(\)=>choose\('story'\)/);
 const game=readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');
 assert.match(game,/\$\('start'\)\.onclick=playFromLobby/);
 assert.match(game,/if\(runMode==='story'\)\{[\s\S]*?start\(\);return;/,'story Play starts loaded chapter in place');
 // Lobby-first arrivals render before the lobby is visible: no static
 // Endless / INITIALIZING / empty-weapons flash after a reload.
 assert.ok(game.indexOf('if(directEntry||sessionEntered)ensureLobbyBoot();')<game.indexOf('opening.auto(directEntry);'));
 const story=readFileSync(new URL('../dist/story-ui.js',import.meta.url),'utf8');
 assert.match(story,/map=quarry&mode=story&play=1/,'next chapter lands straight in the run');
 assert.match(story,/map=citadel&mode=story&play=1/);
});
