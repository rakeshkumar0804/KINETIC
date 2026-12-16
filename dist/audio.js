import {spatialMix} from './combat-feel.js?v=30.9';
// A layered impulse: broadband crack, low body, mechanical action and short reflections.
// Pure PCM generation keeps the weapon voice testable without an audio device.
const shotProfiles={
 lmg:{crack:.020,body:.095,pitch:73,thump:.52,action:.034,tail:.12,gain:1.03},
 rifle:{crack:.018,body:.072,pitch:91,thump:.42,action:.027,tail:.10,gain:1},
 smg:{crack:.012,body:.038,pitch:139,thump:.26,action:.019,tail:.065,gain:.76},
 shotgun:{crack:.031,body:.13,pitch:63,thump:.66,action:.058,tail:.16,gain:1.1},
 marksman:{crack:.014,body:.095,pitch:76,thump:.55,action:.042,tail:.13,gain:1.04},
 sidearm:{crack:.008,body:.026,pitch:165,thump:.18,action:.015,tail:.045,gain:.68}
};
export function acousticSpace(point,roofs){return roofs.some(r=>point.x>=r.x-r.w/2&&point.x<=r.x+r.w/2&&point.z>=r.z-r.d/2&&point.z<=r.z+r.d/2&&(point.y||0)<r.y-(r.thickness||.3)/2)?'room':'open';}
export function makeGunshot(sampleRate,seed=17,weapon='rifle',space='open'){
 const v=shotProfiles[weapon]||shotProfiles.rifle,data=new Float32Array(Math.ceil(sampleRate*.48));let low=0,mid=0,peak=0;
 for(let i=0;i<data.length;i++){
  const t=i/sampleRate;seed=(Math.imul(seed,1664525)+1013904223)>>>0;const white=seed/2147483648-1;
  low+=.075*(white-low);mid+=.36*(white-mid);
  const attack=Math.min(1,t/.0007),crack=(white-mid)*1.1*Math.exp(-t/v.crack),body=low*2.9*Math.exp(-t/v.body),punch=Math.sin(2*Math.PI*v.pitch*t)*v.thump*Math.exp(-t/(v.body*.65));
  const action=t>v.action?(white-low)*.22*Math.exp(-(t-v.action)/.012):0,tail=mid*.4*Math.exp(-t/v.tail);
  data[i]=attack*(crack+body+punch+action+tail);
 }
 const reflections=space==='room'?[[.018,.25],[.037,.19],[.071,.13],[.127,.07]]:[[.062,.10],[.115,.045]];
 for(let i=data.length-1;i>=0;i--){for(const [delay,gain]of reflections){const j=i-Math.round(sampleRate*delay);if(j>=0)data[i]+=data[j]*gain;}peak=Math.max(peak,Math.abs(data[i]));}
 for(let i=0;i<data.length;i++)data[i]*=.88/Math.max(peak,.01);return data;
}
export function makeExplosion(sampleRate,seed=71){
 const data=new Float32Array(Math.ceil(sampleRate*1.6));let low=0,mid=0,peak=0;
 for(let i=0;i<data.length;i++){const t=i/sampleRate;seed=(Math.imul(seed,1664525)+1013904223)>>>0;const white=seed/2147483648-1;low+=.035*(white-low);mid+=.22*(white-mid);
 const crack=(white-mid)*Math.exp(-t/.022)*1.3,body=low*4.2*Math.exp(-t/.24),thump=Math.sin(2*Math.PI*(65*t-12*t*t))*.7*Math.exp(-t/.19),tail=mid*.45*Math.exp(-t/.48),grit=t>.14?white*.16*Math.exp(-(t-.14)/.28)*(Math.sin(t*137)**8):0;
 data[i]=Math.min(1,t/.0005)*(crack+body+thump+tail+grit)*Math.min(1,(1.6-t)/.12);peak=Math.max(peak,Math.abs(data[i]));}
 for(let i=0;i<data.length;i++)data[i]*=.94/Math.max(peak,.001);return data;
}
// Original 126 BPM score: drums, syncopated bass, chords and a melodic hook.
// Every sound is generated locally; there are no external streams or autoplay.
export class CombatAudio {
 constructor(settings){this.settings=settings;this.ctx=null;this.active=false;this.next=0;this.step=0;this.duckUntil=0;this.ducked=false;this.mapId='district';this.nextAmbient=0;}
 setMap(mapId){this.mapId=mapId||'district';}
 start(){
  try{
   if(!this.ctx){
    const C=window.AudioContext||window.webkitAudioContext;this.ctx=new C();const c=this.ctx;
    this.master=c.createGain();this.master.gain.value=.68;const compressor=c.createDynamicsCompressor();compressor.threshold.value=-16;compressor.ratio.value=5;this.master.connect(compressor).connect(c.destination);
    this.music=c.createGain();this.effects=c.createGain();this.music.connect(this.master);this.effects.connect(this.master);
    this.buffer=c.createBuffer(1,c.sampleRate,c.sampleRate);const d=this.buffer.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    this.shots={};for(const weapon of Object.keys(shotProfiles))for(const space of ['open','room'])this.shots[weapon+':'+space]=[17,69,127].map(seed=>{const pcm=makeGunshot(c.sampleRate,seed,weapon,space),buffer=c.createBuffer(1,pcm.length,c.sampleRate);buffer.copyToChannel(pcm,0);return buffer;});
    const blastPCM=makeExplosion(c.sampleRate);this.blastBuffer=c.createBuffer(1,blastPCM.length,c.sampleRate);this.blastBuffer.copyToChannel(blastPCM,0);
    this.next=c.currentTime+.06;
   }
   this.ctx.resume().catch(()=>{});this.levels();
  }catch{}
 }
 levels(){if(!this.ctx)return;const t=this.ctx.currentTime;this.master.gain.setTargetAtTime(this.settings.sound?.68:0,t,.03);this.music.gain.setTargetAtTime(this.settings.music*(this.active?1:.24),t,.08);this.effects.gain.setTargetAtTime(this.settings.effects,t,.03);}
 oscillator(freq,time,duration,type,volume,bus,end=freq){
  if(!this.ctx)return;const c=this.ctx,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(freq,time);o.frequency.exponentialRampToValueAtTime(Math.max(20,end),time+duration);g.gain.setValueAtTime(.001,time);g.gain.linearRampToValueAtTime(volume,time+.004);g.gain.exponentialRampToValueAtTime(.0001,time+duration);o.connect(g).connect(bus);o.onended=()=>{o.disconnect();g.disconnect();};o.start(time);o.stop(time+duration+.01);
 }
 noise(time,duration,volume,frequency,bus,type='highpass'){
  if(!this.ctx)return;const c=this.ctx,s=c.createBufferSource(),g=c.createGain(),f=c.createBiquadFilter();s.buffer=this.buffer;f.type=type;f.frequency.value=frequency;g.gain.setValueAtTime(volume,time);g.gain.exponentialRampToValueAtTime(.0001,time+duration);s.connect(f).connect(g).connect(bus);s.onended=()=>{s.disconnect();f.disconnect();g.disconnect();};s.start(time,Math.random()*.6,duration);s.stop(time+duration);
 }
 // A short, original percussion-led ident. Separate buses make skip/mute immediate,
 // including notes already scheduled by a cut. It never starts the combat loop.
 beginIntro(){
  this.stopIntro();if(!this.ctx||!this.settings.sound)return;
  this.introEffects=this.ctx.createGain();this.introEffects.connect(this.effects);
  this.introScore=this.ctx.createGain();this.introScore.gain.value=this.settings.music*.8;this.introScore.connect(this.master);
 }
 stopIntro(){
  const buses=[this.introEffects,this.introScore];this.introEffects=null;this.introScore=null;
  for(const bus of buses){if(!bus)continue;const t=this.ctx.currentTime;bus.gain.cancelScheduledValues(t);bus.gain.setTargetAtTime(0,t,.012);setTimeout(()=>bus.disconnect(),90);}
 }
 introCue(index){
  if(!this.ctx||!this.settings.sound||!this.introEffects)return;
  const c=this.ctx,t=c.currentTime,e=this.introEffects,m=this.introScore;
  let warm=m;
  if(c.createBiquadFilter&&c.createDelay){
   const lpf=c.createBiquadFilter(),del=c.createDelay(.6),fb=c.createGain();
   lpf.type='lowpass';lpf.frequency.setValueAtTime(650,t);lpf.frequency.exponentialRampToValueAtTime(2200,t+1.7);
   del.delayTime.value=.375;fb.gain.value=.35;
   lpf.connect(m);lpf.connect(del);del.connect(fb).connect(del);del.connect(m);
   warm=lpf;setTimeout(()=>{lpf.disconnect();del.disconnect();fb.disconnect();},3500);
  }
  const kick=(at,g=.65)=>{this.oscillator(130,t+at,.38,'sine',g,m,34);this.noise(t+at,.025,g*.22,900,e,'lowpass');};
  const snare=(at,g=.28)=>{this.noise(t+at,.18,g,1600,e,'bandpass');this.oscillator(165,t+at,.09,'sine',g*.45,e,88);};
  const hat=(at,g=.065)=>this.noise(t+at,.03,g,6800,e,'highpass');
  const sub=(at,f,dur=.9)=>{this.oscillator(f*.5,t+at,dur,'sine',.34,m,f*.49);this.oscillator(f,t+at,dur,'triangle',.12,warm,f*.99);};
  const chord=(freqs,dur=1.95)=>{for(const f of freqs){this.oscillator(f,t,dur,'sawtooth',.045,warm,f*1.003);this.oscillator(f*.996,t,dur,'sawtooth',.045,warm,f*.999);}};
  const arp=(at,f,dur=.34)=>{this.oscillator(f,t+at,dur,'triangle',.11,warm,f);this.oscillator(f*1.004,t+at,dur,'sine',.07,warm,f);};
  const chords=[[146.83,220,261.63,349.23],[130.81,196,246.94,329.63],[116.54,174.61,220,293.66],[130.81,196,261.63,392]];
  const bassNotes=[73.42,65.41,58.27,65.41],arpNotes=[[293.66,349.23,440,523.25],[261.63,329.63,392,493.88],[233.08,293.66,349.23,440],[261.63,329.63,392,587.33]];
  chord(chords[index%4]);sub(0,bassNotes[index%4],.95);sub(1,bassNotes[index%4]*1.5,.9);
  for(let i=0;i<8;i++){
   const at=i*.25;
   if(i===0||i===3||i===4)kick(at,i===0?.70:.54);
   if(i===2||i===6)snare(at,.28);
   hat(at,.06);hat(at+.125,.035);
   arp(at,arpNotes[index%4][i%4],.32);
  }
  if(index===3){kick(1.75,.75);snare(1.75,.34);sub(1.75,73.42,1.4);}
 }
 update(active){
  if(!this.ctx)return;if(active!==this.active){this.active=active;this.levels();}
  const c=this.ctx;if(c.state!=='running')return;if(this.next<c.currentTime-.2)this.next=c.currentTime+.04;
  const duck=c.currentTime<this.duckUntil;if(duck!==this.ducked){this.ducked=duck;this.music.gain.setTargetAtTime(this.settings.music*(active?1:.24)*(duck?.3:1),c.currentTime,duck?.025:.2);}
  if(!active){this.next=c.currentTime+.06;return;}
  if(this.settings.sound&&this.settings.effects>0&&c.currentTime>=this.nextAmbient){
   this.nextAmbient=c.currentTime+2.4;
   const env=this.mapId==='harbor'?[260,'lowpass',.028]:this.mapId==='quarry'?[620,'bandpass',.022]:this.mapId==='citadel'?[380,'bandpass',.024]:this.mapId==='substation'?[120,'bandpass',.026]:[180,'lowpass',.02];
   this.noise(c.currentTime,2.3,env[2],env[0],this.effects,env[1]);
  }
  while(this.next<c.currentTime+.13){this.beat(this.step++,this.next);this.next+=60/126/4;}
 }
 beat(step,t){
  if(this.settings.music<=0||!this.settings.sound)return;
  const b=step%16,bar=Math.floor(step/16)%8,bus=this.music;
  if([0,6,8,11].includes(b)){this.oscillator(135,t,.17,'sine',.7,bus,42);this.noise(t,.025,.09,900,bus);}
  if(b===4||b===12){this.noise(t,.15,.27,1500,bus);this.oscillator(175,t,.11,'triangle',.18,bus,115);}
  this.noise(t,b===14?.16:.033,b%2?.095:.045,7500,bus);
  const roots=[38,38,34,34,41,41,36,36],root=roots[bar];
  const bass=[0,null,0,null,12,null,7,0,null,0,null,10,12,null,7,null];
  if(bass[b]!==null){const f=440*2**((root+bass[b]-69)/12);this.oscillator(f,t,.13,'triangle',.26,bus);this.oscillator(f*2,t,.075,'sawtooth',.025,bus);}
  if(b===0||b===10){for(const note of [0,3,7])this.oscillator(440*2**((root+24+note-69)/12),t,.33,'triangle',.035,bus);}
  const hook=[12,null,null,19,null,null,15,null,12,null,10,null,7,null,10,null];
  if(bar>=2&&hook[b]!==null){const f=440*2**((root+24+hook[b]-69)/12);this.oscillator(f,t,.12,'triangle',.045,bus);this.oscillator(f,t+.19,.12,'sine',.018,bus);}
 }
 spatialBus(position={}){const c=this.ctx,g=c.createGain(),p=c.createStereoPanner(),f=c.createBiquadFilter(),mix=spatialMix(position);g.gain.value=mix.gain;p.pan.value=mix.pan;f.type='lowpass';f.frequency.value=mix.frequency;g.connect(f).connect(p).connect(this.effects);setTimeout(()=>{g.disconnect();f.disconnect();p.disconnect();},3000);return g;}
 gunshot(enemy=false,position={},weapon='rifle'){const c=this.ctx,s=c.createBufferSource(),g=c.createGain(),voice=shotProfiles[weapon]||shotProfiles.rifle,clips=this.shots[(shotProfiles[weapon]?weapon:'rifle')+':'+(position?.space==='room'?'room':'open')];s.buffer=clips[Math.floor(Math.random()*clips.length)];s.playbackRate.value=1+(Math.random()-.5)*.035;g.gain.value=(enemy?.70:1)*voice.gain;s.connect(g).connect(enemy?this.spatialBus(position):this.effects);s.onended=()=>{s.disconnect();g.disconnect();};s.start();this.duckUntil=c.currentTime+.35;}

 sound(name,position){
  if(!this.ctx||!this.settings.sound)return;const t=this.ctx.currentTime,b=this.effects;
  const tone=(f,d,v=.15,type='triangle',end=f)=>this.oscillator(f,t,d,type,v,b,end);
  if(name==='radio'){this.noise(t,.15,.09,1800,b,'bandpass');tone(1250,.055,.09,'sine');this.oscillator(930,t+.085,.06,'sine',.07,b);this.duckUntil=t+2;}
  if(name==='signal'){this.noise(t,.16,.14,1300,b,'lowpass');this.oscillator(110,t,.42,'sine',.28,b,40);for(let i=0;i<4;i++)this.oscillator([146.83,174.61,220,293.66][i],t+i*.14,.35,'triangle',.10,this.music);}
  if(name==='shot')this.gunshot(false,position,position?.weapon);
  if(name==='weapon'){this.noise(t,.08,.13,2800,b,'bandpass');tone(250,.045,.05,'triangle',180);}
  if(name==='shotgunPump'){this.noise(t,.075,.23,1750,b,'bandpass');this.noise(t+.11,.06,.19,2900,b,'highpass');}
  if(name==='fragThrow'){this.noise(t,.055,.15,3300,b,'bandpass');this.noise(t+.12,.10,.09,800,b,'lowpass');}
  if(name==='fragBounce'){const bus=this.spatialBus(position);this.noise(t,.055,.15,1400,bus,'bandpass');this.oscillator(290,t,.07,'triangle',.07,bus,120);}
  if(name==='armor'){tone(1800,.08,.12,'sine',1000);this.noise(t,.04,.07,4200,b);}
  if(name==='enemy')this.gunshot(true,position,position?.weapon);
  if(name==='enemyStep'&&position.distance<26){const bus=this.spatialBus(position),metal=position.surface==='metal',weight=position.heavy?1.2:1;this.noise(t,.085,.18*weight,metal?1650:650,bus,metal?'bandpass':'lowpass');this.oscillator(metal?180:85,t,.085,'sine',.12*weight,bus,metal?110:42);}
  if(name==='enemyReload'&&position.distance<24){const bus=this.spatialBus(position);this.noise(t,.09,.23,2300,bus,'bandpass');this.noise(t+.65,.10,.20,1700,bus,'bandpass');this.noise(t+1.7,.07,.25,3300,bus,'bandpass');}
  if(name==='impact'&&position.distance<36){const bus=this.spatialBus(position),metal=position.material==='metal';this.noise(t,metal?.045:.075,metal?.15:.10,metal?4300:950,bus,metal?'highpass':'lowpass');if(metal)this.oscillator(2300,t,.07,'sine',.055,bus,1300);}
  if(name==='shellLoaded'){this.noise(t,.07,.17,1900,b,'bandpass');tone(190,.055,.045,'triangle',130);}
  if(name==='magInserted'){this.noise(t,.08,.21,1700,b,'bandpass');tone(180,.05,.07,'triangle',110);}
  if(name==='explosion'){const bus=this.spatialBus(position),source=this.ctx.createBufferSource();source.buffer=this.blastBuffer;source.connect(bus);source.start(t);source.onended=()=>source.disconnect();this.duckUntil=Math.max(this.duckUntil,t+.65);}
  if(name==='smoke'){const bus=this.spatialBus(position);this.noise(t,.1,.2,2200,bus,'bandpass');this.noise(t+.12,.7,.12,1800,bus,'lowpass');}
  if(name==='bandage'){this.noise(t,.4,.13,3500,b,'bandpass');this.noise(t+.5,.25,.08,2200,b,'bandpass');}
  if(name==='heal'){tone(520,.16,.12,'sine');this.oscillator(780,t+.12,.22,'sine',.12,b);}
  if(name==='hit'){tone(1450,.05,.16,'sine',980);}
  if(name==='head'){tone(2200,.065,.21,'sine',2850);this.oscillator(3300,t+.012,.055,'triangle',.11,b,2400);}
  if(name==='kill'){tone(720,.12,.17,'triangle',960);this.oscillator(1140,t+.075,.15,'triangle',.14,b);}
  if(name==='damage'){this.noise(t,.16,.2,550,b,'lowpass');tone(70,.16,.2,'sine',36);}
  if(name==='reload'){this.noise(t,.09,.18,2600,b,'bandpass');tone(310,.055,.10,'square',175);}
  if(name==='loaded'){this.noise(t,.08,.21,3400,b,'bandpass');tone(510,.055,.08,'square',295);}
  if(name==='step'){const sand=position?.surface==='sand',metal=position?.surface==='metal';this.noise(t,sand?.10:.065,sand?.095:.082,sand?1800:metal?1500:620,b,metal?'bandpass':'lowpass');tone(metal?165:78,.065,metal?.065:.062,'sine',metal?95:42);}
  if(name==='dash'){this.noise(t,.3,.17,1400,b,'bandpass');tone(160,.2,.08,'sawtooth',45);}
  if(name==='pickup'){tone(660,.1,.12);this.oscillator(990,t+.08,.13,'triangle',.1,b);}
  if(name==='round'){for(let i=0;i<3;i++)this.oscillator([220,330,440][i],t+i*.13,.2,'triangle',.14,b);}
  if(name==='won'){for(let i=0;i<5;i++)this.oscillator([293.66,349.23,440,587.33,880][i],t+i*.12,.5,'triangle',.13,b);}
  if(name==='lost'){tone(160,.7,.2,'triangle',50);}
 }
}
