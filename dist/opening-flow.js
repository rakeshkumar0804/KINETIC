// The opening owns only its two presentation flags. Combat and story saves stay separate.
export const OPENING_SEEN_KEY='kinetic-cinematic-seen-v2';
export const OPENING_SESSION_KEY='kinetic-lobby-entered-v2';
export const OPENING_DURATION=4;
export const OPENING_SHOTS=[
 {at:0,until:.9,name:'ready'},
 {at:.9,until:1.8,name:'deploy'},
 {at:1.8,until:2.6,name:'arrival'},
 {at:2.6,until:OPENING_DURATION,name:'signature'}
];
const read=(storage,key)=>{try{return storage?.getItem(key)==='1';}catch{return false;}};
const write=(storage,key)=>{try{storage?.setItem(key,'1');}catch{}};
export class OpeningFlow{
 constructor(storage,session){this.storage=storage;this.session=session;this.state='closed';this.elapsed=0;this.seen=read(storage,OPENING_SEEN_KEY);this.entered=read(session,OPENING_SESSION_KEY);}
 auto(direct=false){if(direct||this.entered)return false;this.state='title';return true;}
 play(){this.state='playing';this.elapsed=0;}
 enter(){if(this.seen){this.finish();return false;}this.play();return true;}
 finish(){if(this.state==='closed')return false;this.state='closed';this.seen=true;this.entered=true;write(this.storage,OPENING_SEEN_KEY);write(this.session,OPENING_SESSION_KEY);return true;}
 tick(dt,hidden=false){if(this.state!=='playing'||hidden)return false;this.elapsed=Math.min(OPENING_DURATION,this.elapsed+Math.max(0,Number.isFinite(dt)?dt:0));return this.elapsed>=OPENING_DURATION;}
 get shot(){return Math.max(0,OPENING_SHOTS.findLastIndex(s=>this.elapsed>=s.at));}
}
