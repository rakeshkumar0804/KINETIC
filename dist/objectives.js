import {storyGoal} from './story.js?v=30.5';
import {missionAt} from './operations.js?v=30.5';
import {floorHeight} from './world.js?v=30.5';
export function createObjectives(){return{index:0,progress:0,extractionTime:0,extracted:false,contested:false,engaged:false,stage:'field'};}
export function objectiveGoal(g){
 if(g.story)return storyGoal(g);
 if(g.frontline)return g.frontline.zone;
 if(g.practice)return null;
 const m=missionAt(g.missionIndex),state=g.objectives;
 if(state.index<m.tasks.length)return{...m.tasks[state.index],stage:'field',number:state.index+1};
 if(g.missionKills<m.target)return null;
 return{...m.extraction,y:m.extraction.y??floorHeight(m.extraction.x,m.extraction.z),kind:'extract',stage:'extract',radius:3.5,seconds:3};
}
export function objectiveInRange(g,goal=objectiveGoal(g)){
 if(!goal)return false;const p=g.player;
 return Math.hypot(p.x-goal.x,p.z-goal.z)<=goal.radius&&Math.abs(p.y-(goal.y??floorHeight(goal.x,goal.z)))<1.2;
}
// Called after combat so a hit on this simulation step interrupts interaction.
export function updateObjectives(g,input,dt,sight){
 if(g.practice||g.phase!=='active')return;
 const s=g.objectives,goal=objectiveGoal(g);s.engaged=false;s.contested=false;
 if(!goal){s.stage='clear';s.progress=0;return;}
 if(goal.stage==='extract'&&s.stage!=='extract')g.events.push({type:'extractReady',label:goal.label});
 s.stage=goal.stage;
 const center={x:goal.x,y:(goal.y||0)+.9,z:goal.z};
 const inRange=objectiveInRange(g,goal)&&sight({x:g.player.x,y:g.player.y+g.player.eye,z:g.player.z},center);
 if(goal.kind==='extract'){
  s.extractionTime=inRange?s.extractionTime+dt:0;s.engaged=inRange;
  if(s.extractionTime>=goal.seconds)s.extracted=true;
  return;
 }
 if(goal.kind==='hold'){
  s.contested=g.enemies.some(e=>e.hp>0&&Math.hypot(e.x-goal.x,e.z-goal.z)<goal.radius+1&&Math.abs(e.y-(goal.y||0))<1.5&&sight(center,{x:e.x,y:e.y+1,z:e.z}));
  s.engaged=inRange&&!s.contested;if(s.engaged)s.progress+=dt;
 }else{
  s.engaged=inRange&&!!input.interact&&!input.shoot&&!input.sprint&&!input.jump&&!g.player.healing&&!g.player.reload&&g.player.switching<=0&&g.player.throwCooldown<=0&&g.player.dash<=0&&g.player.damageAgo>.2;
  s.progress=s.engaged?s.progress+dt:0;
 }
 if(s.progress>=goal.seconds){s.index++;s.progress=0;s.engaged=false;g.stats.score+=250;g.events.push({type:'objectiveComplete',label:goal.label,score:250});}
}
