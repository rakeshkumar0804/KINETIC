const $=id=>document.getElementById(id);
export const isTouchDevice=()=>typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches;
export function createTouchControls({onLook,onShoot,onAim,onReload,onJump,onHeal,onSmoke,onFrag,onDash,onSwitchWeapon,onPause}){
 const root=$('touch-hud'),stick=$('touch-stick'),knob=$('touch-knob'),look=$('touch-look');
 const state={forward:0,strafe:0,interact:false,sprint:false,ads:false,shoot:false};
 let stickId=null,stickCenter={x:0,y:0},lookId=null,lookLast={x:0,y:0};
 const reset=()=>{
  stickId=null;lookId=null;state.forward=0;state.strafe=0;state.interact=false;
  if(state.shoot){state.shoot=false;onShoot(false);}
  if(knob)knob.style.transform='translate(0px,0px)';
 };
 const updateStick=t=>{
  const r=42,dx=t.clientX-stickCenter.x,dy=t.clientY-stickCenter.y,dist=Math.hypot(dx,dy)||1,clamped=Math.min(r,dist),nx=dx/dist*clamped,ny=dy/dist*clamped;
  if(knob)knob.style.transform=`translate(${nx.toFixed(1)}px,${ny.toFixed(1)}px)`;
  state.strafe=Math.abs(nx)<6?0:nx/r;
  state.forward=Math.abs(ny)<6?0:-ny/r;
 };
 if(stick){
  stick.addEventListener('touchstart',e=>{
   e.preventDefault();if(stickId!==null)return;
   const t=e.changedTouches[0],rect=stick.getBoundingClientRect();
   stickId=t.identifier;stickCenter={x:rect.left+rect.width/2,y:rect.top+rect.height/2};
   updateStick(t);
  },{passive:false});
  stick.addEventListener('touchmove',e=>{
   e.preventDefault();
   for(const t of e.changedTouches)if(t.identifier===stickId)updateStick(t);
  },{passive:false});
  const endStick=e=>{
   for(const t of e.changedTouches)if(t.identifier===stickId){stickId=null;state.forward=0;state.strafe=0;if(knob)knob.style.transform='translate(0px,0px)';}
  };
  stick.addEventListener('touchend',endStick,{passive:false});
  stick.addEventListener('touchcancel',endStick,{passive:false});
 }
 if(look){
  look.addEventListener('touchstart',e=>{
   e.preventDefault();if(lookId!==null)return;
   const t=e.changedTouches[0];lookId=t.identifier;lookLast={x:t.clientX,y:t.clientY};
  },{passive:false});
  look.addEventListener('touchmove',e=>{
   e.preventDefault();
   for(const t of e.changedTouches)if(t.identifier===lookId){
    onLook(t.clientX-lookLast.x,t.clientY-lookLast.y);
    lookLast={x:t.clientX,y:t.clientY};
   }
  },{passive:false});
  const endLook=e=>{for(const t of e.changedTouches)if(t.identifier===lookId)lookId=null;};
  look.addEventListener('touchend',endLook,{passive:false});
  look.addEventListener('touchcancel',endLook,{passive:false});
 }
 const hold=(id,down,up)=>{
  const el=$(id);if(!el)return;
  el.addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();down();},{passive:false});
  const end=e=>{e.preventDefault();e.stopPropagation();up?.();};
  el.addEventListener('touchend',end,{passive:false});
  el.addEventListener('touchcancel',end,{passive:false});
 };
 hold('touch-fire',()=>{state.shoot=true;onShoot(true);},()=>{state.shoot=false;onShoot(false);});
 hold('touch-interact',()=>{state.interact=true;},()=>{state.interact=false;});
 hold('touch-ads',()=>{state.ads=!state.ads;onAim(state.ads);$('touch-ads')?.classList.toggle('active',state.ads);});
 hold('touch-sprint',()=>{state.sprint=!state.sprint;$('touch-sprint')?.classList.toggle('active',state.sprint);});
 hold('touch-reload',onReload);
 hold('touch-jump',onJump);
 hold('touch-heal',onHeal);
 hold('touch-smoke',onSmoke);
 hold('touch-frag',onFrag);
 hold('touch-dash',onDash);
 hold('touch-weapon',onSwitchWeapon);
 hold('touch-pause',onPause);
 return{
  state,
  reset,
  update(enabled){
   if(!root)return;
   root.hidden=!enabled;
   document.body.classList.toggle('touch-active',!!enabled);
   if(!enabled)reset();
  }
 };
}
