// Combat Academy is a separate arena, not a reskin of the precision range.
const wall=(x,z,w,d,h=3.4,kind='wall',y=0)=>({x,z,w,d,h,kind,y});
export const COMBAT_WORLD={
 ARENA:{x0:-32,x1:32,z0:-36,z1:36},PLAYER_SPAWN:{x:0,z:29},EXIT:{x:0,z:33},
 ZONES:[{name:'STAGING AREA',x:0,z:29},{name:'A / BREACH HOUSE',x:-20,z:-4},{name:'B / CROSSCOURT',x:0,z:0},{name:'C / FLANK LANE',x:25,z:6},{name:'OBSERVATION DECK',x:16,z:-25}],
 COVER:[
  wall(-31.7,0,.6,72,4.5,'perimeter'),wall(31.7,0,.6,72,4.5,'perimeter'),wall(0,-35.7,64,.6,4.5,'perimeter'),wall(0,35.7,64,.6,4.5,'perimeter'),
  // A: a connected two-room breach house with three independent approaches.
  wall(-28,-4,.5,30),wall(-24,-19,8,.5),wall(-13,-19,4,.5),wall(-24,11,8,.5),wall(-13,11,4,.5),
  wall(-11,-12,.5,14),wall(-11,7,.5,8),wall(-24,-4,8,.45),wall(-13,-4,4,.45),wall(-20,-11,.45,8),
  wall(-24,-12,2,2,1.05,'crate'),wall(-15,5,2,2,1.05,'crate'),
  // B: staggered cover breaks up sightlines without making a single chokepoint.
  wall(0,13,7,1.2,1.25,'barricade'),wall(-4,1,1.2,6,2.5,'screen'),wall(4,-7,7,1.2,1.25,'barricade'),
  wall(-3,-14,.55,9,3.1,'screen'),wall(1,-22,8,.55,2.9,'screen'),wall(-7,22,3,1,1.15,'barricade'),
  // C: containers, off-axis barricades and a ramp to a real raised deck.
  wall(20,9,5,9,2.8,'container'),wall(13,-3,5,1,1.15,'barricade'),wall(26,-12,4,7,2.8,'container'),wall(26,23,3,2,1.1,'crate'),
  wall(10,-24,.15,10,.9,'rail',2),wall(22,-24,.15,10,.9,'rail',2),wall(16,-29,12,.15,.9,'rail',2),
  wall(-25,28,7,1,.9,'bench'),wall(-30,24,.18,.18,4.1,'support'),wall(-20,24,.18,.18,4.1,'support')
 ],
 PLATFORMS:[{x0:10,x1:22,z0:-29,z1:-19,h:2}],
 RAMPS:[{x0:13,x1:19,z0:-19,z1:-10,h:2}],
 ROOFS:[{x:-19.5,z:-11.5,w:17.6,d:15.5,y:3.7},{x:-25,z:28,w:11,d:8,y:4.2}],
 SUPPLIES:[{id:'academy-stage',x:-23,z:25,name:'STAGING SUPPLIES'},{id:'academy-house',x:-25,z:6,name:'BREACH HOUSE SUPPLIES'},{id:'academy-deck',x:20,z:-26,y:2,name:'DECK SUPPLIES'}],
 BARRELS:[],
 SPAWNS:[{x:-25,z:-27},{x:-16,z:-27},{x:3,z:-30},{x:26,z:-29},{x:28,z:1},{x:-24,z:0},{x:16,z:-25},{x:-28,z:20},{x:28,z:29},{x:8,z:29},{x:-8,z:30},{x:4,z:-17},{x:-18,z:5},{x:-23,z:-16},{x:9,z:18},{x:29,z:-19},{x:6,z:-25},{x:-29,z:-10}],
 PATROLS:[{x:-16,z:6},{x:-16,z:-14},{x:-23,z:-25},{x:4,z:5},{x:5,z:-15},{x:26,z:0},{x:25,z:20},{x:16,z:-25},{x:0,z:26}],
 MISSIONS:[{id:'academy',name:'Combat Academy',area:'Training / The Yard',target:0,cap:0,threat:0,spawn:{x:0,z:29,yaw:0},focus:{x:0,z:0},tasks:[],extraction:{x:0,z:29,label:'Staging area'},brief:'Real opponents. Room to improve.',intel:'Use cover, change angles and heal between engagements.'}]
};
