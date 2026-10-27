// A dedicated range. These bounds drive both the renderer and collision.
export const RANGE_LANES=[{distance:10,x:-24,z:8},{distance:25,x:-16,z:-7},{distance:50,x:-8,z:-32}];
export const GRENADE_RINGS=[{x:8,z:-16,label:'15 M'},{x:20,z:-32,label:'25 M'},{x:29,z:-40.823069,label:'35 M'}];
export const TRAINING_STATIONS=[
 {id:'precision',name:'Precision lanes',x:-30,z:22},
 {id:'tracking',name:'Tracking bay',x:29,z:22},
 {id:'reflex',name:'Reflex drill',x:19,z:22},
 {id:'grenade',name:'Grenade yard',x:2,z:-8}
];
const wall=(x,z,w,d,h=3.8,kind='wall')=>({x,z,w,d,h,kind});
export const TRAINING_WORLD={
 ARENA:{x0:-38,x1:38,z0:-48,z1:32},PLAYER_SPAWN:{x:-24,z:18},
 ZONES:[{name:'PRECISION LANES',x:-18,z:-12},{name:'ARMORY',x:-17,z:26},{name:'TRACKING / REFLEX',x:19,z:11},{name:'GRENADE YARD',x:20,z:-28}],
 COVER:[...RANGE_LANES.map(l=>wall(l.x,l.z-3,5,.24,2.5,'backstop')),...TRAINING_STATIONS.map(s=>wall(s.x,s.z,.8,.65,1.4,'terminal')),wall(-37.6,-8,.8,80),wall(37.6,-8,.8,80),wall(0,-47.6,76,.8,6),wall(0,31.6,76,.8),
  ...[-28,-20,-12,-4].map(x=>wall(x,-8,.18,54,.65,'barrier')),
  wall(-16,-38,27,1,4),wall(21,-1,30,.5,3.6),wall(-32,6,7,.5,3.4),
  wall(-32,27,7,1.4,.9,'bench'),wall(6,-12,3,.7,1.2,'barrier'),wall(31,-22,3,.7,1.2,'barrier'),
  ...[-31,-2,5,34].map(x=>wall(x,22,.16,.16,4.3,'support'))],
 PLATFORMS:[],RAMPS:[],ROOFS:[{x:-16.5,z:23,w:30,d:8,y:4.4},{x:19.5,z:23,w:30,d:8,y:4.4}],
 SUPPLIES:[],BARRELS:[],SPAWNS:[],PATROLS:[],
 MISSIONS:[{id:'range',name:'Training ground',area:'KINETIC RANGE',target:0,cap:0,threat:0,spawn:{x:-24,z:18,yaw:0},focus:{x:-24,z:8},tasks:[],extraction:{x:-24,z:18,label:'Range exit'},brief:'Set your pace. Make every shot count.',intel:'T opens practice settings. B refills ammunition and equipment.'}]
};
