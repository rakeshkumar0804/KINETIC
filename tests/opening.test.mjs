import test from 'node:test';
import assert from 'node:assert/strict';
import {OpeningFlow,OPENING_DURATION,OPENING_SHOTS,OPENING_SEEN_KEY,OPENING_SESSION_KEY} from '../dist/opening-flow.js';
import {CombatAudio} from '../dist/audio.js';
const storage=initial=>{const values=new Map(Object.entries(initial||{}));return {getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v),values};};
test('first visit enters a title gate; the film finishes before releasing the lobby',()=>{
 const disk=storage({'kinetic-black-signal-v1':'saved-checkpoint'}),session=storage(),flow=new OpeningFlow(disk,session);
 assert.equal(flow.auto(),true);assert.equal(flow.state,'title');flow.tick(100);assert.equal(flow.elapsed,0);
 assert.equal(flow.enter(),true);assert.equal(flow.state,'playing');assert.equal(flow.tick(OPENING_SHOTS[1].at-.05),false);assert.equal(flow.shot,0);
 for(let i=1;i<OPENING_SHOTS.length;i++){flow.tick(OPENING_SHOTS[i].at-flow.elapsed+.01);assert.equal(flow.shot,i);}
 assert.equal(flow.tick(3),true);assert.equal(flow.elapsed,OPENING_DURATION);assert.equal(flow.finish(),true);assert.equal(flow.finish(),false);
 assert.equal(flow.state,'closed');assert.equal(disk.getItem(OPENING_SEEN_KEY),'1');assert.equal(session.getItem(OPENING_SESSION_KEY),'1');assert.equal(disk.getItem('kinetic-black-signal-v1'),'saved-checkpoint');
});
test('returning players enter directly; switching maps in the same tab bypasses the gate',()=>{
 const disk=storage({[OPENING_SEEN_KEY]:'1'}),session=storage(),flow=new OpeningFlow(disk,session);
 assert.equal(flow.auto(),true);assert.equal(flow.enter(),false);assert.equal(flow.state,'closed');
 const nextMap=new OpeningFlow(disk,session);assert.equal(nextMap.auto(),false);assert.equal(nextMap.state,'closed');
 nextMap.play();assert.equal(nextMap.state,'playing');assert.equal(nextMap.elapsed,0);
});
test('skip, replay, hidden tabs and unavailable storage cannot strand the opening',()=>{
 const blocked={getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}},flow=new OpeningFlow(blocked,blocked);
 flow.auto();assert.equal(flow.finish(),true);flow.play();flow.tick(1);flow.tick(30,true);assert.equal(flow.elapsed,1);
 flow.tick(-3);flow.tick(NaN);assert.equal(flow.elapsed,1);flow.finish();flow.play();assert.equal(flow.elapsed,0);
 assert.equal(flow.tick(OPENING_DURATION),true);flow.finish();assert.equal(flow.state,'closed');
});
test('direct training links do not interrupt practice with the title gate',()=>{
 const flow=new OpeningFlow(storage(),storage());assert.equal(flow.auto(true),false);assert.equal(flow.state,'closed');
});
test('cinematic sound has isolated buses, respects music volume, and releases on skip',async()=>{
 const gains=[],events=[];const settings={sound:true,music:.4,effects:.8};const audio=new CombatAudio(settings);
 audio.ctx={currentTime:10,createGain(){const b={gain:{value:1,cancelScheduledValues:t=>events.push(['cancel',t]),setTargetAtTime:v=>events.push(['fade',v])},connect:target=>events.push(['connect',target]),disconnect:()=>events.push(['disconnect'])};gains.push(b);return b;}};
 audio.effects={name:'effects'};audio.master={name:'master'};audio.oscillator=(...args)=>events.push(['tone',...args]);audio.noise=(...args)=>events.push(['noise',...args]);
 audio.beginIntro();assert.equal(gains.length,2);assert.equal(gains[1].gain.value,settings.music*.8);
 for(let i=0;i<4;i++)audio.introCue(i);assert.ok(events.some(e=>e[0]==='tone'));assert.ok(events.some(e=>e[0]==='noise'));
 const oldEffects=audio.introEffects;audio.stopIntro();assert.equal(audio.introEffects,null);assert.equal(audio.introScore,null);assert.equal(events.filter(e=>e[0]==='fade'&&e[1]===0).length,2);
 const count=events.length;audio.introCue(1);assert.equal(events.length,count);
 audio.beginIntro();assert.notEqual(audio.introEffects,oldEffects);audio.stopIntro();settings.sound=false;audio.beginIntro();assert.equal(audio.introEffects,null);
 await new Promise(resolve=>setTimeout(resolve,110));assert.equal(events.filter(e=>e[0]==='disconnect').length,4);
});
test('title hero artwork is not overridden by inline critical CSS',async()=>{
 const {readFile}=await import('node:fs/promises');
 const html=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
 const lobby=await readFile(new URL('../dist/lobby.css',import.meta.url),'utf8');
 assert.match(lobby,/#opening\{background:url\('\.\/assets\/intro-hero\.jpg'\)/);
 assert.match(lobby,/#opening\[data-state=title\]\{background-image:url\('\.\/assets\/intro-hero\.jpg'\)/,'title-state hero rule must out-specify any inline #opening background shorthand');
 assert.doesNotMatch(lobby,/#05090ef0|#040a11aa/,'title overlay must not crush the hero artwork to near-black');
 const critical=html.match(/<style>[\s\S]*?<\/style>/)?.[0]||'';
 assert.ok(critical.includes("url('./assets/intro-hero.jpg')"),'critical CSS must carry the hero image, not a plain background shorthand that resets it');
 assert.ok(html.indexOf('<style>')<html.indexOf('lobby.css'),'critical CSS must precede lobby.css so lobby rules win the cascade');
 assert.match(html,/<link rel="preload" as="image" href="\.\/assets\/intro-hero\.jpg" fetchpriority="low">/,'hero preload must not starve the engine modules of bandwidth');
});

test('title buttons are usable before the engine modules finish loading',async()=>{
 const {readFile}=await import('node:fs/promises');
 const html=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
 const opening=await readFile(new URL('../dist/opening.js',import.meta.url),'utf8');
 const playerView=await readFile(new URL('../dist/player-view.js',import.meta.url),'utf8');
 // Static HTML must not gate the button behind module execution.
 assert.match(html,/<button id="opening-enter"><span id="opening-enter-label">ENTER LOBBY<\/span>/);
 assert.doesNotMatch(html,/opening-enter" disabled/);
 assert.doesNotMatch(html,/PREPARING/);
 // Inline boot script queues clicks with progress; opening.js executes them.
 assert.match(html,/window\.__nbsBoot=\{intent:null,ready:false,arrivalMode:/);
 assert.match(html,/LOADING ENGINE/);
 assert.ok(html.indexOf('__nbsBoot')<html.indexOf('<script type="module"'),'boot script must run before the game module');
 assert.match(opening,/boot\.ready=true/);
 assert.match(opening,/intent==='enter'/);
 assert.match(opening,/intent==='watch'/);
 // GLTF loader chain stays off the title critical path.
 assert.doesNotMatch(html,/modulepreload" href="\.\/vendor\/GLTFLoader\.js/);
 assert.doesNotMatch(playerView,/^import \{GLTFLoader\}/m);
 assert.match(playerView,/import\('\.\/vendor\/GLTFLoader\.js/);
});
