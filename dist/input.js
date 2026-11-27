// Physical codes plus key-value fallback support different layouts and embedded browsers.
const KEY_CODES={F3:'F3','1':'Digit1','2':'Digit2','3':'Digit3','4':'Digit4','5':'Digit5',n:'KeyN',z:'KeyZ',w:'KeyW',a:'KeyA',s:'KeyS',d:'KeyD',q:'KeyQ',e:'KeyE',x:'KeyX',h:'KeyH',g:'KeyG',v:'KeyV',m:'KeyM',t:'KeyT',b:'KeyB',r:'KeyR',f:'KeyF',c:'KeyC',i:'KeyI',j:'KeyJ',k:'KeyK',l:'KeyL',' ':'Space',Spacebar:'Space',Shift:'ShiftLeft',Control:'ControlLeft',Escape:'Escape',Esc:'Escape',ArrowUp:'ArrowUp',ArrowDown:'ArrowDown',ArrowLeft:'ArrowLeft',ArrowRight:'ArrowRight'};
const GAME_CODES=new Set([...Object.values(KEY_CODES),'ShiftRight','ControlRight']);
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
