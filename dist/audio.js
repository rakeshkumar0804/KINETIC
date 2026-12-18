import {spatialMix} from './combat-feel.js?v=31.5';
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
    if(c.createWaveShaper){const ws=c.createWaveShaper(),curve=new Float32Array(256);for(let i=0;i<256;i++){const x=i*2/255-1;curve[i]=Math.tanh(x*2.6);}ws.curve=curve;ws.connect(this.music);this.sat=ws;}else this.sat=this.music;
    if(c.createBiquadFilter&&c.createDelay){const lpf=c.createBiquadFilter(),del=c.createDelay(.5),fb=c.createGain();lpf.type='lowpass';lpf.frequency.value=2100;del.delayTime.value=.34;fb.gain.value=.28;lpf.connect(this.music);lpf.connect(del);del.connect(fb).connect(del);del.connect(this.music);this.musicHall=lpf;}else this.musicHall=this.music;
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
  let acid=m,fx=m;
  if(c.createBiquadFilter&&c.createDelay){
   const lpf=c.createBiquadFilter(),del=c.createDelay(.5),fb=c.createGain(),boost=c.createGain();
   lpf.type='lowpass';lpf.Q.value=5;lpf.frequency.setValueAtTime(280,t);lpf.frequency.exponentialRampToValueAtTime(2400,t+1.6);
   boost.gain.value=1.8;del.delayTime.value=.24;fb.gain.value=.32;
   lpf.connect(boost).connect(m);lpf.connect(del);del.connect(fb).connect(del);del.connect(boost);
   acid=lpf;fx=del;setTimeout(()=>{lpf.disconnect();del.disconnect();fb.disconnect();boost.disconnect();},4000);
  }
  const kick=(at,g=.75)=>{this.oscillator(165,t+at,.19,'sine',g,m,44);this.noise(t+at,.025,g*.32,1600,e,'lowpass');};
  const sn=(at,g=.36)=>{this.noise(t+at,.12,g,2900,fx,'bandpass');this.oscillator(230,t+at,.065,'triangle',g*.55,e,130);};
  const ghost=(at)=>this.noise(t+at,.055,.11,3400,e,'bandpass');
  const shaker=(at,g=.065)=>this.noise(t+at,.024,g,9200,e,'highpass');
  const reese=(at,f,dur=.34)=>{this.oscillator(f,t+at,dur,'sawtooth',.16,acid,f*.995);this.oscillator(f*1.012,t+at,dur,'square',.09,acid,f*1.008);};
  const stab=(at,f)=>this.oscillator(f,t+at,.11,'sawtooth',.11,fx,f*.97);
  // Syncopated breakbeat (F# minor — completely different groove & key)
  for(const at of [0,.375,1.125,1.625])kick(at,at===0?.84:.68);
  sn(.625,.42);sn(1.375,.40);ghost(.875);ghost(1.75);
  for(const at of [.125,.25,.5,.75,1.0,1.25,1.5,1.875])shaker(at,at===.5||at===1.5?.09:.055);
  const roots=[92.50,73.42,82.41,69.30],r=roots[index%4];
  reese(0,r,.38);reese(.42,r,.24);reese(.75,r*1.189,.34);reese(1.18,r*1.122,.28);reese(1.55,r*1.5,.38);
  const riff=[[369.99,.125],[440,.5],[554.37,1.0],[493.88,1.5]];
  for(const [f,at] of riff)stab(at,f*(index===1?1.122:index===2?.891:1));
  if(index===3){kick(1.85,.88);sn(1.85,.44);stab(1.75,369.99);stab(1.87,554.37);}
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
  while(this.next<c.currentTime+.13){this.beat(this.step++,this.next);this.next+=60/156/4;}
 }
 beat(step,t){
  if(this.settings.music<=0||!this.settings.sound)return;
  const b=step%16,bar=Math.floor(step/16)%8,sat=this.sat||this.music,hall=this.musicHall||this.music;
  // Two-step Breakbeat / DnB pattern (156 BPM, F# minor)
  if(b===0||b===10){this.oscillator(160,t,.17,'sine',.78,sat,42);this.noise(t,.02,.08,1500,this.music,'lowpass');}
  if(b===4||b===12){this.noise(t,.11,.28,2800,hall,'bandpass');this.oscillator(225,t,.06,'triangle',.18,hall,125);}
  if(b===7||b===9)this.noise(t,.055,.09,3200,this.music,'bandpass');
  this.noise(t,.022,b%2===0?.075:.035,8800,this.music,'highpass');
  const roots=[42,42,38,38,40,40,37,37],root=roots[bar];
  const bass=[0,null,null,0,null,3,null,null,0,null,7,null,null,5,null,null];
  if(bass[b]!==null){const f=440*2**((root+bass[b]-69)/12);this.oscillator(f,t,.20,'sawtooth',.24,sat,f*.99);this.oscillator(f*1.01,t,.20,'square',.08,sat,f*1.01);}
  const stab=[null,null,12,null,null,null,15,null,null,null,19,null,null,null,17,null];
  if(bar>=1&&stab[b]!==null){const f=440*2**((root+24+stab[b]-69)/12);this.oscillator(f,t,.09,'sawtooth',.065,hall,f*.98);}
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
