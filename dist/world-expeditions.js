// The port runs west to east; the quarry winds around a butte and a high mesa.
// Rendering, navigation and combat use these same authored objects.
const c=(x,z,w,d,h,kind='barrier',y=0)=>({x,z,w,d,h,kind,y});
const task=(kind,label,x,z,seconds=3,y=0)=>({kind,label,x,z,y,seconds,radius:kind==='hold'?5:2.5});
const m=(id,name,area,target,spawn,focus,brief,intel,tasks,extraction)=>({id,name,area,target,cap:target/5+2,threat:target/5-1,spawn,focus,brief,intel,tasks,extraction});
export const HARBOR={
 ARENA:{x0:-60,x1:60,z0:-32,z1:32},PLAYER_SPAWN:{x:-52,z:22},
 ZONES:[{name:'GATEHOUSE',x:-50,z:21},{name:'CONTAINER CUT',x:-28,z:-2},{name:'WAREHOUSE',x:9,z:17},{name:'DRY DOCK',x:21,z:-21},{name:'CONTROL',x:49,z:-10},{name:'EAST PIER',x:49,z:22}],
 COVER:[
  // Loading checkpoint: staggered cover across the east pier and dock crossing.
  c(37,26,7,3,3.1,'cargo'),c(39,18,3.8,1.2,1.2),c(49,28,4,1.2,1.2),
  c(56,15,2.4,3,2.1,'machine'),c(28,5,4,3,3.1,'cargo'),c(8,0,3,1.2,1.2),c(10,-8,3,2,2.1,'machine'),
  c(-49,10,18,3.5,6.2,'cargo'),c(-55,-9,3.5,22,6.2,'cargo'),c(-43,-20,20,3.5,6.2,'cargo'),
  c(-39,22,3.5,17,3.1,'cargo'),c(-34,2,3.5,22,6.2,'cargo'),c(-25,15,14,3.5,3.1,'cargo'),
  c(-24,-9,3.5,12,3.1,'cargo'),c(-14,-18,16,3.5,6.2,'cargo'),c(-16,3,12,3.5,3.1,'cargo'),
  c(-45,-1,4,1.5,1.25),c(-48,27,4,1.4,1.25),c(-28,26,5,1.5,1.2),c(-8,-6,2,3,1.25),
  // South warehouse: side doors, long interior aisles and a loading exit.
  c(-4,17,.7,19,6.5,'wall'),c(24,22,.7,10,6.5,'wall'),c(24,10,.7,4,6.5,'wall'),
  c(10,27,28,.7,6.5,'wall'),c(1,7,10,.7,6.5,'wall'),c(19,7,10,.7,6.5,'wall'),
  c(3,18,3.5,9,3.1,'cargo'),c(14,15,3.5,8,3.1,'cargo'),c(18,23,5,2,1.25,'machine'),
  c(21,-28,44,.5,1,'barrier',3.2),c(44,-23,.5,10,1,'barrier',3.2),
  c(9,-20,6,3.5,3.1,'cargo',3.2),c(29,-22,7,3.5,3.1,'cargo',3.2),
  c(3,-12,3,2,1.15),c(23,-6,6,2.5,1.2),c(14,-2,5,2,1.25),
  c(45,-9,.6,16,5.2,'wall'),c(55,-12,.6,10,5.2,'wall'),
  c(50,-17,10,.6,5.2,'wall'),c(48,-1,6,.6,5.2,'wall'),
  c(36,6,3.5,12,6.2,'cargo'),c(44,12,9,3.5,3.1,'cargo'),c(54,24,5,2.5,1.25),
  c(32,25,5,2,1.2),c(-6,-26,.6,.6,15,'support'),c(39,-26,.6,.6,15,'support')
 ],
 PLATFORMS:[{x0:0,x1:44,z0:-28,z1:-17,h:3.2}],
 RAMPS:[{x0:-13,x1:0,z0:-27,z1:-22,h:3.2,axis:'x',high:'max'},{x0:32,x1:38,z0:-17,z1:-4,h:3.2}],
 ROOFS:[{x:10,z:17,w:29,d:21,y:6.65},{x:50,z:-9,w:11,d:17,y:5.35}],
 SUPPLIES:[{id:'gate',x:-54,z:27,name:'GATEHOUSE CACHE'},{id:'cut',x:-44,z:-14,name:'CONTAINER CUT CACHE'},{id:'warehouse',x:8,z:23,name:'WAREHOUSE CACHE'},{id:'dock',x:21,z:-24,y:3.2,name:'DRY DOCK CACHE'},{id:'pier',x:51,z:18,name:'EAST PIER CACHE'}],
 BARRELS:[{x:-28,z:9},{x:-18,z:-25},{x:20,z:20},{x:41,z:16},{x:27,z:-12}],
 SPAWNS:[{x:-50,z:1},{x:-43,z:-13},{x:-39,z:-6},{x:-29,z:-17},{x:-23,z:24},{x:-15,z:10},{x:-8,z:23},{x:10,z:10},{x:9,z:23},{x:20,z:10},{x:29,z:17},{x:40,z:23},{x:51,z:18},{x:51,z:5},{x:50,z:-11},{x:40,z:-10},{x:20,z:-24},{x:4,z:-25},{x:16,z:-11},{x:-2,z:-10},{x:-50,z:25},{x:55,z:-26}],
 PATROLS:[{x:-43,z:-13},{x:-23,z:24},{x:10,z:10},{x:29,z:17},{x:20,z:-24},{x:51,z:5}],
 MISSIONS:[
  m('gate','Port entry','Gatehouse → Container cut',10,{x:-52,z:22,yaw:0},{x:-30,z:0},'Recover the cargo manifest and reach the south warehouse.','Tight corners favour the SMG. The north cut avoids the main cargo aisle.',[task('intel','Recover cargo manifest',-43,-13)],{x:9,z:10,label:'Warehouse rendezvous'}),
  m('quay','Quay control','Cargo cut → Dry dock',15,{x:-20,z:26,yaw:0},{x:8,z:-16},'Cross the west ramp and hold the dock transmitter.','The western ramp climbs sideways; the south gangway is a separate retreat route.',[task('hold','Transmit from the dock',20,-24,12,3.2)],{x:40,z:-9,label:'Gangway extraction'}),
  m('customs','Customs sweep','Warehouse → Control office',20,{x:-9,z:24,yaw:-Math.PI/2},{x:9,z:15},'Collect both shipping records, then cross to the east pier.','Warehouse aisles are close quarters. The open pier rewards aimed fire.',[task('intel','Collect warehouse records',9,23),task('intel','Collect control records',50,-11)],{x:51,z:24,label:'Pier pickup'}),
  m('gantry','Gantry lockdown','Dry dock → Crane control',25,{x:4,z:-25,yaw:-Math.PI/2},{x:28,z:-8},'Disable crane control and secure the eastern loading lane.','The high dock exposes you to crossfire. Smoke the gangway before descending.',[task('sabotage','Disable crane control',50,-11),task('hold','Secure the loading lane',41,20,10)],{x:9,z:10,label:'Warehouse extraction'}),
  m('harbor-clear','Harbour secured','East pier → West gate',30,{x:51,z:25,yaw:0},{x:20,z:1},'Retrieve the dock data and carry it through the port to the west gate.','A full east-to-west return route. Clear corners before committing to the next lane.',[task('intel','Retrieve berth data',20,-24,3,3.2),task('sabotage','Disable cargo relay',-43,-13)],{x:-52,z:24,label:'West gate extraction'})
 ]
};
export const QUARRY={
 ARENA:{x0:-62,x1:62,z0:-56,z1:56},PLAYER_SPAWN:{x:-48,z:45},
 ZONES:[{name:'SURVEY OUTPOST',x:41,z:35},{name:'BASE CAMP',x:-47,z:40},{name:'CANYON BEND',x:-19,z:22},{name:'STONE ARCH',x:23,z:27},{name:'CRUSHER',x:43,z:0},{name:'CAVE STATION',x:38,z:-30},{name:'HIGH MESA',x:-42,z:-15},{name:'NORTH PASS',x:-6,z:-44}],
 COVER:[
  // Survey outpost and low canyon pockets divide otherwise exposed crossings.
  c(40,33,4,4,2.6,'rock'),c(43,41,5,2,1.3),c(21,9,3,4,2,'rock'),
  c(-17,30,3,2,1.2),c(0,-36,4,2,1.3),c(-14,-25,4,2,1.5,'rock'),
  c(-55,40,2,4,2.6,'cargo'),c(-29,-15,3,2,1.2,'barrier',5.4),
  c(-32,37,12,27,10,'rock'),c(-8,35,19,12,8,'rock'),c(6,18,18,24,13,'rock'),
  c(-12,4,12,20,11,'rock'),c(7,-13,28,11,12,'rock'),c(31,12,10,17,9,'rock'),
  c(53,32,14,24,11,'rock'),c(-58,15,6,10,9,'rock'),c(45,-10,22,10,11,'rock'),
  c(20,-39,12,26,14,'rock'),c(-18,-41,12,20,10,'rock'),c(-51,-45,18,18,13,'rock'),
  // Stone arch and cave use actual roof colliders over open ground passages.
  c(19,28,5,14,8.5,'rock'),c(33,30,5,10,9,'rock'),
  c(31,-29,6,17,8,'rock'),c(48,-31,7,22,10,'rock'),c(39,-41,12,5,8,'rock'),
  c(38,-29,3,2,1.25,'machine'),c(42,-35,2,2,1.2),
  c(-54,-7,.6,33,1.2,'rock',5.4),c(-45.5,-30,17,.6,1.25,'rock',5.4),c(-26,-30,4,.6,1.25,'rock',5.4),
  c(-24,-15,.6,9,1.2,'rock',5.4),c(-43,-18,5,4,3.3,'rock',5.4),c(-33,-5,4,3,1.25,'barrier',5.4),
  c(-50,34,5,2,1.2),c(-43,49,4,3.5,2.8,'cargo'),c(-19,22,3,3,1.25),
  c(10,46,6,2,1.2),c(26,40,4,3,1.2),c(45,9,5,6,3.5,'machine'),
  c(38,0,3,2,1.25),c(54,-3,2,4,1.2),c(0,-28,5,2,1.3),c(-5,-46,4,2,1.2),
  c(53,-48,5,3,3.1,'cargo'),c(-36,-46,5,2,1.2),c(-23,-12,2,3,1.15)
 ],
 PLATFORMS:[{x0:-54,x1:-24,z0:-30,z1:10,h:5.4},{x0:48,x1:55,z0:-2,z1:5,h:2.4}],
 RAMPS:[{x0:49,x1:53,z0:5,z1:15,h:2.4},{x0:-49,x1:-42,z0:10,z1:32,h:5.4},{x0:-36,x1:-29,z0:-52,z1:-30,h:5.4,high:'max'}],
 ROOFS:[{x:26,z:28,w:14,d:8,y:7.8,thickness:2.4,kind:'rock'},{x:39,z:-30,w:17,d:19,y:6.4,thickness:1.8,kind:'rock'},{x:-49,z:42,w:8,d:7,y:3.4}],
 SUPPLIES:[{id:'lookout',x:50,z:1,y:2.4,name:'CRUSHER LOOKOUT CACHE'},{id:'camp',x:-53,z:45,name:'BASE CAMP CACHE'},{id:'mesa',x:-48,z:-8,y:5.4,name:'MESA CACHE'},{id:'arch',x:26,z:29,name:'STONE ARCH CACHE'},{id:'cave',x:41,z:-25,name:'CAVE STATION CACHE'},{id:'north',x:-7,z:-52,name:'NORTH PASS CACHE'}],
 BARRELS:[{x:-42,z:39},{x:11,z:44},{x:41,z:4},{x:41,z:-38},{x:-28,z:-39}],
 SPAWNS:[{x:-47,z:22},{x:-19,z:33},{x:-19,z:18},{x:-5,z:48},{x:24,z:44},{x:26,z:24},{x:44,z:22},{x:56,z:9},{x:39,z:7},{x:26,z:-7},{x:14,z:0},{x:-5,z:-2},{x:-18,z:-24},{x:-31,z:-23},{x:-48,z:-8},{x:-32,z:2},{x:39,z:-23},{x:40,z:-35},{x:54,z:-22},{x:7,z:-31},{x:-7,z:-40},{x:-34,z:-54},{x:51,z:-44},{x:-51,z:49}],
 PATROLS:[{x:-19,z:18},{x:26,z:24},{x:39,z:7},{x:40,z:-35},{x:-7,z:-40},{x:-31,z:-23}],
 MISSIONS:[
  m('camp','Sandline breach','Base camp → Stone arch',10,{x:-48,z:45,yaw:0},{x:-17,z:23},'Recover the survey data beneath the stone arch and reach the crusher.','Follow the canyon bend or climb the mesa. The arch is a sheltered crossing.',[task('intel','Recover survey data',26,27)],{x:41,z:17,label:'Crusher rendezvous'}),
  m('west-cut','Into the cut','Southern climb → High mesa',15,{x:-48,z:40,yaw:0},{x:-37,z:-7},'Climb the western mesa and transmit from the lookout.','The south slope is direct. A long northern approach reaches the opposite ramp.',[task('hold','Transmit from high mesa',-38,-23,12,5.4)],{x:-33,z:-53,label:'North ramp extraction'}),
  m('crusher','Crusher sweep','Crusher → Cave station',20,{x:40,z:22,yaw:0},{x:26,z:-3},'Disable the crusher, then recover the cave station archive.','Rock walls divide the approach. Watch the cave mouth and its eastern escape lane.',[task('sabotage','Disable crusher feed',39,7),task('intel','Recover cave archive',40,-35)],{x:53,z:-43,label:'Drill camp extraction'}),
  m('drill','Deep extraction','Cave station → North pass',25,{x:53,z:-43,yaw:Math.PI},{x:25,z:-23},'Destroy the cave transmitter and hold the northern pass.','Two canyon bends separate the objectives. Use the rocks to isolate enemy squads.',[task('sabotage','Disable cave transmitter',41,-25),task('hold','Secure north pass',-7,-40,10)],{x:-31,z:-23,y:5.4,label:'Mesa pickup'}),
  m('redstone-clear','Redstone secured','North pass → Base camp',30,{x:-7,z:-51,yaw:Math.PI},{x:1,z:-24},'Collect the final survey package and carry it back through the canyon.','A long extraction run through stone passages. Choose the high mesa or low canyon.',[task('intel','Collect final survey package',40,-35),task('hold','Secure the stone arch',26,27,10)],{x:-49,z:45,label:'Base camp extraction'})
 ]
};

HARBOR.COVER.push(c(-2,-1,2,3,1.1,'barrier'),c(48,8,3,1.2,1.2,'barrier'),c(8,15,1.2,3,1.1,'barrier'));
QUARRY.COVER.push(c(48,1.5,.25,7,1,'barrier',2.4),c(55,1.5,.25,7,1,'barrier',2.4),c(51.5,-2,7,.25,1,'barrier',2.4));
