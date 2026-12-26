// Physical codes plus key-value fallback support different layouts and embedded browsers.
export const DEFAULT_BINDS=Object.freeze({reload:'KeyR',heal:'KeyH',smoke:'KeyG',frag:'KeyV',dash:'KeyX',interact:'KeyF',crouch:'KeyC',jump:'Space',sprint:'ShiftLeft',peekLeft:'KeyQ',peekRight:'KeyE',perspective:'KeyN',shoulder:'KeyZ'});
export const BIND_LABELS=Object.freeze({reload:'Reload',heal:'Use medkit',smoke:'Throw smoke',frag:'Throw frag',dash:'Tactical dash',interact:'Interact / Resupply',crouch:'Crouch',jump:'Jump',sprint:'Sprint',peekLeft:'Peek left',peekRight:'Peek right',perspective:'Toggle FPP / TPP',shoulder:'Swap shoulder'});
export const formatBind=code=>!code?'—':code.startsWith('Key')?code.slice(3):code.startsWith('Digit')?code.slice(5):code==='Space'?'SPACE':code.replace(/Left$|Right$/,'').toUpperCase();
const KEY_CODES={F3:'F3','1':'Digit1','2':'Digit2','3':'Digit3','4':'Digit4','5':'Digit5','6':'Digit6',n:'KeyN',z:'KeyZ',w:'KeyW',a:'KeyA',s:'KeyS',d:'KeyD',q:'KeyQ',e:'KeyE',x:'KeyX',h:'KeyH',g:'KeyG',v:'KeyV',m:'KeyM',t:'KeyT',b:'KeyB',u:'KeyU',r:'KeyR',f:'KeyF',c:'KeyC',i:'KeyI',j:'KeyJ',k:'KeyK',l:'KeyL',' ':'Space',Spacebar:'Space',Shift:'ShiftLeft',Control:'ControlLeft',Escape:'Escape',Esc:'Escape',ArrowUp:'ArrowUp',ArrowDown:'ArrowDown',ArrowLeft:'ArrowLeft',ArrowRight:'ArrowRight'};
const GAME_CODES=new Set([...Object.values(KEY_CODES),'ShiftRight','ControlRight',...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(c=>'Key'+c)]);
export function keyCode(event){const code=event.code;if(GAME_CODES.has(code))return code;return KEY_CODES[event.key]||KEY_CODES[String(event.key||'').toLowerCase()]||null;}
export class MovementInput{
 constructor(now=()=>performance.now()){this.now=now;this.downKeys=new Map();this.taps=new Map();}
 down(event){const code=keyCode(event);if(!code)return null;if(!this.downKeys.has(code))this.downKeys.set(code,{started:this.now(),sampled:false});this.taps.delete(code);return code;}
 up(event){const code=keyCode(event);if(!code)return;const held=this.downKeys.get(code);this.downKeys.delete(code);if(held&&(!held.sampled||this.now()-held.started<45))this.taps.set(code,{until:held.started+45,pending:!held.sampled});}
 // A press that begins and ends between rendered frames must be sampled once,
 // even if a slow frame took longer than the minimum tap duration.
 has(code){const held=this.downKeys.get(code);if(held){held.sampled=true;return true;}const tap=this.taps.get(code);if(tap){const active=tap.pending||tap.until>this.now();tap.pending=false;if(active)return true;}this.taps.delete(code);return false;}
 clear(){this.downKeys.clear();this.taps.clear();}
 movement(){return{forward:Number(this.has('KeyW')||this.has('ArrowUp'))-Number(this.has('KeyS')||this.has('ArrowDown')),strafe:Number(this.has('KeyD')||this.has('ArrowRight'))-Number(this.has('KeyA')||this.has('ArrowLeft'))};}
}
