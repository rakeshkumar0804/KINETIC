const WEAPON_NAMES={rifle:'K-30',smg:'V-9',shotgun:'B-8',marksman:'M-14',lmg:'M-60',sidearm:'P-9'};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const integer=n=>Math.max(0,Math.floor(Number.isFinite(Number(n))?Number(n):0));
export function buildAfterActionReport(input={}){
 const shots=integer(input.shots),hits=Math.min(shots,integer(input.hits)),kills=integer(input.kills),headshots=Math.min(kills,integer(input.headshots));
 const accuracy=shots?Math.round(hits/shots*100):0,headshotRate=kills?Math.round(headshots/kills*100):0;
 const objectiveTotal=integer(input.objectivesTotal),objectivesCompleted=clamp(integer(input.objectivesCompleted),0,objectiveTotal);
 const objectiveRate=objectiveTotal?Math.round(objectivesCompleted/objectiveTotal*100):100;
 const health=clamp(integer(input.health),0,100),target=Math.max(1,integer(input.missionTarget)),killRate=Math.min(100,Math.round(kills/target*100));
 const gradeScore=Math.round(objectiveRate*.35+accuracy*.25+headshotRate*.15+health*.15+killRate*.10);
 const grade=gradeScore>=90?'S':gradeScore>=80?'A':gradeScore>=68?'B':gradeScore>=55?'C':'D';
 const weapons=Object.entries(input.weaponStats||{}).map(([id,v])=>{
  const weaponShots=integer(v?.shots),weaponHits=Math.min(weaponShots,integer(v?.hits));
  return{id,name:WEAPON_NAMES[id]||id.toUpperCase(),shots:weaponShots,hits:weaponHits,accuracy:weaponShots?Math.round(weaponHits/weaponShots*100):0,
   damage:integer(v?.damage),headHits:Math.min(weaponShots,integer(v?.headHits))};
 }).filter(v=>v.shots>0).sort((a,b)=>b.damage-a.damage||b.shots-a.shots);
 const damageDealt=weapons.reduce((sum,v)=>sum+v.damage,0),bestWeapon=weapons.find(v=>v.damage>0)||null,notes=[];
 if(accuracy>=55)notes.push('Disciplined fire: more than half of your shots connected.');
 else if(shots)notes.push('Tighten your bursts and use cover before taking longer shots.');
 else notes.push('No weapon fire was recorded in this operation.');
 if(objectiveTotal&&objectivesCompleted===objectiveTotal)notes.push('All field objectives were completed before extraction.');
 else if(objectiveTotal)notes.push(`Field objectives: ${objectivesCompleted} of ${objectiveTotal} completed.`);
 if(headshotRate>=30)notes.push('Strong precision: a high share of eliminations were headshots.');
 else if(kills&&headshots===0)notes.push('Aim for controlled upper-body and head-level shots to improve precision.');
 if(health<=25)notes.push('Critical extraction condition: you finished with very little health.');
 else if(health>=80)notes.push('Clean extraction: you kept most of your health.');
 if(bestWeapon)notes.push(`${bestWeapon.name} led your loadout with ${bestWeapon.damage.toLocaleString()} damage dealt.`);
 return{mission:String(input.mission||'Operation'),map:String(input.map||'Unknown map'),difficulty:String(input.difficulty||'standard').toUpperCase(),
  seconds:Math.max(0,Number(input.seconds)||0),score:integer(input.score),grade,gradeScore,shots,hits,accuracy,kills,headshots,headshotRate,
  objectivesCompleted,objectivesTotal:objectiveTotal,objectiveRate,health,damageTaken:integer(input.damageTaken),damageDealt,
  distance:Math.round(Math.max(0,Number(input.distance)||0)*10)/10,healed:integer(input.healed),barrelKills:integer(input.barrelKills),bestWeapon,weapons,notes:notes.slice(0,4)};
}
export function renderAfterActionReport(root,report){
 if(!root||!report)return;const d=root.ownerDocument;root.replaceChildren();root.classList.add('after-action');
 const el=(tag,cls,txt)=>{const n=d.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=String(txt);return n;};
 const heading=el('div','debrief-heading'),copy=el('div','debrief-heading-copy');
 copy.append(el('span','debrief-kicker','TACTICAL DEBRIEF'),el('strong','debrief-mission',report.mission),el('small','debrief-meta',`${report.map.toUpperCase()} · ${report.difficulty} · ${Math.floor(report.seconds/60)}:${String(Math.floor(report.seconds%60)).padStart(2,'0')}`));
 const grade=el('div','debrief-grade');grade.append(el('strong','',report.grade),el('small','',`GRADE · ${report.gradeScore}/100`));heading.append(copy,grade);root.append(heading);
 const metrics=el('div','debrief-metrics');
 const cards=[['ACCURACY',`${report.accuracy}%`,`${report.hits} / ${report.shots} hit shots`],['DAMAGE DEALT',report.damageDealt.toLocaleString(),`${report.kills} eliminations`],['OBJECTIVES',`${report.objectivesCompleted} / ${report.objectivesTotal}`,`${report.objectiveRate}% complete`],['HEALTH LEFT',`${report.health}%`,`${report.damageTaken} damage received`]];
 for(const [label,value,note]of cards){const card=el('div','debrief-metric');card.append(el('span','',label),el('strong','',value),el('small','',note));metrics.append(card);}root.append(metrics);
 const block=el('div','debrief-weapons');block.append(el('div','debrief-section-title','WEAPON PERFORMANCE'));
 if(!report.weapons.length)block.append(el('p','debrief-empty','No weapon data recorded.'));
 for(const w of report.weapons){const row=el('div','debrief-weapon'),top=el('div','debrief-weapon-top');top.append(el('strong','',w.name),el('span','',`${w.accuracy}% · ${w.damage.toLocaleString()} DMG`));const track=el('div','debrief-track'),fill=el('i','');fill.style.width=`${w.accuracy}%`;track.append(fill);row.append(top,track,el('small','',`${w.shots} shots · ${w.hits} hit shots · ${w.headHits} head-hit shots`));block.append(row);}root.append(block);
 const notes=el('div','debrief-notes');notes.append(el('div','debrief-section-title','FIELD NOTES'));for(const note of report.notes)notes.append(el('p','',note));root.append(notes);
 root.append(el('div','debrief-footer',`RUN SCORE ${report.score.toLocaleString()} · ${report.distance.toFixed(0)} M COVERED · ${report.healed} HP RESTORED · ${report.barrelKills} BARREL ELIMINATIONS`));
}
