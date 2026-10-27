// Damage tuning is shared by combat and tests; range practice keeps its scoring rules.
export const FRAG=Object.freeze({radius:10,innerRadius:2.75,peakDamage:260,edgeDamage:12,selfPeak:100});
export function fragDamage(distance,self=false){
 if(!Number.isFinite(distance)||distance>=FRAG.radius)return 0;
 const peak=self?FRAG.selfPeak:FRAG.peakDamage;
 if(distance<=FRAG.innerRadius)return peak;
 const t=(distance-FRAG.innerRadius)/(FRAG.radius-FRAG.innerRadius);
 return Math.round(FRAG.edgeDamage+(peak-FRAG.edgeDamage)*(1-t)**1.25);
}
