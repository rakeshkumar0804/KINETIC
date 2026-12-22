// Small, deterministic rules shared by combat, sound and regression checks.
const patterns={
 rifle:[0,.25,.5,.7,.4,-.25,-.55,-.7],
 smg:[-.2,.4,-.55,.65,-.7,.45,.2,-.45],
 shotgun:[.16,-.16],marksman:[.12,-.12],sidearm:[.1,-.1],
 lmg:[.3,.45,.2,-.2,-.45,-.3,.1,.55]
};
const handling={
 rifle:{adsSpeed:14,recovery:10,settleDelay:.11,sprintOut:.16,bloom:.004,sway:1,weight:1},
 smg:{adsSpeed:19,recovery:15,settleDelay:.07,sprintOut:.10,bloom:.005,sway:1.18,weight:.7},
 shotgun:{adsSpeed:13,recovery:11,settleDelay:.12,sprintOut:.18,bloom:.003,sway:.7,weight:1.5},
 marksman:{adsSpeed:9,recovery:7,settleDelay:.15,sprintOut:.22,bloom:.005,sway:.58,weight:1.3},
 sidearm:{adsSpeed:22,recovery:17,settleDelay:.06,sprintOut:.08,bloom:.003,sway:.55,weight:.55},
 lmg:{adsSpeed:10,recovery:8,settleDelay:.14,sprintOut:.24,bloom:.006,sway:.85,weight:1.65}
};
export const handlingFor=w=>handling[typeof w==='string'?w:w.id]||handling.rifle;
export function settleWeapon(p,w,time,dt){
 const h=handlingFor(w);if(time-(p.lastShotAt??-99)<h.settleDelay)return;
 const keep=Math.exp(-h.recovery*dt);
 p.recoilPitch=(p.recoilPitch||0)*keep;p.recoilYaw=(p.recoilYaw||0)*keep;p.bloom=Math.max(0,(p.bloom||0)-dt*2.8);
}
export function recoilKick(weapon,index=0,ads=false,crouched=false){
 const pattern=patterns[weapon.id]||patterns.rifle,scale=(ads?.55:1)*(crouched?.8:1);
 return {pitch:weapon.kick*scale*(1+Math.min(index,9)*.025),yaw:pattern[index%pattern.length]*weapon.kick*scale*.65};
}
export function spatialMix({distance=0,pan=0,occluded=false}={}){
 const d=Math.max(0,distance);
 return {gain:(occluded?.27:1)/(1+Math.max(0,d-3)*.065),pan:Math.max(-1,Math.min(1,pan)),frequency:occluded?950:Math.max(1600,11000-d*140)};
}

export function playerBulletDamage(weapon,head,distance,role){const falloff=Math.max(weapon.minDamage,Math.min(1,1-Math.max(0,distance-weapon.falloff)/(weapon.falloff*2)));const armour=(role==='heavy'||role==='juggernaut')&&weapon.id==='marksman'?1.08:1;return(head?weapon.headDamage:weapon.damage)*falloff*armour;}
// P1 balance: a first hit interrupts, it no longer deletes the reply.
export function stoppingTime(weapon,role){const heavy=role==='heavy'||role==='breacher'||role==='juggernaut';return{rifle:heavy?.10:.22,smg:heavy?.06:.15,shotgun:heavy?.16:.35,marksman:heavy?.14:.30,lmg:heavy?.12:.26,sidearm:heavy?.08:.18}[weapon.id]||.18;}
