import test from 'node:test';
import assert from 'node:assert/strict';

// Integration-style boot test: run createFrontlineUI + menu() against stubbed
// DOM/localStorage/history, exactly as a first visit boots. The pure
// resolveInitialMode tests passed while live first visits failed, so this
// covers the wiring: arrival capture, saved-mode read, returning-progress
// scan, START HERE tag, and URL writes.
let bootSeq=0;
async function bootLobby({search='',saved={},arrivalMode=null}={}){
 const elements=new Map();
 const makeEl=()=>{
  const el={hidden:false,textContent:'',innerHTML:'',href:'https://rakeshkumar0804.github.io/NBS/?map=district',
   style:{},attrs:{},children:[],
   setAttribute(k,v){el.attrs[k]=v;},getAttribute(k){return el.attrs[k]??null;},
   querySelector(){return makeEl();},querySelectorAll(){return[];},
   replaceChildren(){},appendChild(c){el.children.push(c);}};
  return el;
 };
 const store=new Map(Object.entries(saved));
 const replaced=[];
 globalThis.localStorage={
  getItem:k=>store.has(k)?store.get(k):null,
  setItem:(k,v)=>store.set(k,String(v)),
  removeItem:k=>store.delete(k),
  key:i=>[...store.keys()][i]??null,
  get length(){return store.size;}
 };
 globalThis.location={search,href:'https://rakeshkumar0804.github.io/NBS/'+search};
 globalThis.history={replaceState:(s,t,u)=>{replaced.push(String(u));globalThis.location.href=String(u);}};
 globalThis.window={__nbsBoot:{intent:null,ready:false,arrivalMode}};
 const body=makeEl();body.classList={toggle(){}};
 globalThis.document={
  body,
  getElementById:id=>{if(!elements.has(id))elements.set(id,makeEl());return elements.get(id);},
  querySelector:()=>makeEl(),
  createElement:()=>makeEl()
 };
 const mod=await import(`../dist/frontline-ui.js?boot-test=${++bootSeq}`);
 const ui=mod.createFrontlineUI({map:{id:'district',name:'District 09'},getGame:()=>({}),getMode:()=>'menu',
  onOpen(){},onResume(){},onBank(){},onRestart(){},onTitle(){},onModeChange(){}});
 ui.menu('standard');
 return {ui,elements,store,replaced,initial:globalThis.window.__nbsInitialMode,body};
}

test('boot wiring: true first visit selects Story, shows START HERE, writes no mode param',async()=>{
 const {ui,elements,replaced,initial}=await bootLobby();
 assert.equal(ui.options().runMode,'story');
 assert.equal(ui.options().startHere,true);
 assert.equal(elements.get('mode-story').attrs['aria-pressed'],'true');
 assert.equal(elements.get('mode-frontline').attrs['aria-pressed'],'false');
 assert.equal(elements.get('mode-story-tag').hidden,false,'START HERE tag visible');
 assert.ok(replaced.length>0,'menu renders and writes URL');
 for(const url of replaced)assert.ok(!new URL(url).searchParams.has('mode'),'no self-written mode param: '+url);
 assert.equal(initial.reason,'first visit');
 assert.equal(initial.version,'34.4');
});

test('boot wiring: explicit ?mode=frontline arrival still lands on Endless, no tag',async()=>{
 const {ui,elements,initial}=await bootLobby({search:'?mode=frontline',arrivalMode:'frontline'});
 assert.equal(ui.options().runMode,'frontline');
 assert.equal(ui.options().startHere,false);
 assert.equal(elements.get('mode-story-tag').hidden,true);
 assert.equal(initial.reason,'explicit ?mode= link');
});

test('boot wiring: ?fresh=1 ignores saved mode and progress without deleting saves',async()=>{
 const saved={'kinetic-lobby-mode-v1':'frontline','kinetic-black-signal-v1':'{"x":1}'};
 const {ui,elements,store,initial,body}=await bootLobby({search:'?fresh=1&debug=1',saved});
 assert.equal(ui.options().runMode,'story');
 assert.equal(ui.options().startHere,true);
 assert.equal(elements.get('mode-story-tag').hidden,false);
 assert.equal(initial.reason,'fresh simulation');
 assert.equal(store.get('kinetic-lobby-mode-v1'),'frontline','saves untouched by fresh simulation');
 assert.equal(store.get('kinetic-black-signal-v1'),'{"x":1}');
 // rememberMode (Play) must not overwrite the real saved choice in fresh mode.
 ui.rememberMode();
 assert.equal(store.get('kinetic-lobby-mode-v1'),'frontline');
 // ?debug=1 badge is visible proof of which branch fired.
 assert.ok(body.children.some(c=>/DEBUG v34\.4 initial=story startHere=true reason=fresh simulation/.test(c.textContent)),'debug badge shows branch');
});

test('boot wiring: returning profile without fresh keeps Endless default, no tag',async()=>{
 const {ui,elements,initial}=await bootLobby({saved:{'kinetic-lobby-mode-v1':'frontline'}});
 assert.equal(ui.options().runMode,'frontline');
 assert.equal(elements.get('mode-story-tag').hidden,true);
 assert.equal(initial.reason,'remembered choice');
});
