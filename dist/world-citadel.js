// A mountain garrison: three approaches onto the fort, two separate interiors,
// a lower perimeter loop and an offset eastern relay deck.
const c=(x,z,w,d,h=1.2,kind='barrier',y=0)=>({x,z,w,d,h,kind,y});
const task=(kind,label,x,z,seconds=3,y=0)=>({kind,label,x,z,y,seconds,radius:kind==='hold'?4.5:2.5});
const m=(id,name,area,target,cap,spawn,focus,tasks,extraction)=>({id,name,area,target,cap,threat:Math.min(5,cap-3),spawn,focus,tasks,extraction,brief:'Secure the garrison through its lower lanes, rooms and exposed high ground.',intel:'Three ramps reach the fort. The outer loop and barracks break long sightlines.'});
export const CITADEL={
 ARENA:{x0:-60,x1:60,z0:-52,z1:52},PLAYER_SPAWN:{x:0,z:44},
 ZONES:[{name:'SOUTH CHECKPOINT',x:0,z:40},{name:'BARRACKS',x:-40,z:17},{name:'WEST APPROACH',x:-38,z:-21},{name:'FORT COURT',x:0,z:-14},{name:'NORTH PERIMETER',x:0,z:-44},{name:'RELAY DECK',x:43,z:-30},{name:'MOTOR POOL',x:42,z:18}],
 COVER:[
  c(-60,0,.8,104,3.5,'perimeter'),c(60,0,.8,104,3.5,'perimeter'),c(0,-52,120,.8,3.5,'perimeter'),c(0,52,120,.8,3.5,'perimeter'),
  c(-54,-44,6,6,10,'tower'),c(54,44,6,6,10,'tower'),c(-54,44,6,6,7,'tower'),c(54,-44,6,6,7,'tower'),
  c(-13,34,14,.7,2.8,'wall'),c(13,34,14,.7,2.8,'wall'),c(0,26,7,1.4,1.2),c(-13,20,3,2,1.1),c(17,23,4,2,1.2),
  c(-48,14,.6,28,4.5,'wall'),c(-32,4,.6,8,4.5,'wall'),c(-32,23,.6,10,4.5,'wall'),
  c(-45,28,6,.6,4.5,'wall'),c(-35,28,6,.6,4.5,'wall'),c(-45,0,6,.6,4.5,'wall'),c(-35,0,6,.6,4.5,'wall'),c(-45,14,6,.6,4.5,'wall'),c(-35,14,6,.6,4.5,'wall'),
  c(-44,7,2,3,1.1,'crate'),c(-36,22,2,4,1.1,'crate'),
  c(32,12,.6,8,4.8,'wall'),c(32,25,.6,6,4.8,'wall'),c(49,18,.6,20,4.8,'wall'),c(35,8,6,.6,4.8,'wall'),c(45,8,8,.6,4.8,'wall'),c(35,28,6,.6,4.8,'wall'),c(46,28,6,.6,4.8,'wall'),c(36,20,2.8,5,2.2,'cargo'),c(46,12,2,3,1.1,'crate'),
  c(0,-24,8,6,9,'tower',3),c(-8,-10,3,1.2,1.2,'barrier',3),c(9,-19,1.2,5,1.2,'barrier',3),c(-9,-30,5,1.2,1.2,'barrier',3),
  c(0,-34,30,.3,1,'rail',3),c(-15,-29,.3,10,1,'rail',3),c(-15,-12,.3,12,1,'rail',3),c(15,-24,.3,20,1,'rail',3),
  c(-24,-5,4,2,1.3),c(-39,-20,7,1.5,1.3),c(-42,-34,3,5,2.8,'cargo'),c(-27,-39,5,1.4,1.25),c(0,-44,1.4,6,1.25),c(24,-32,4,3,1.25),c(26,-22,4,1.4,1.2),c(29,0,1.3,6,1.3),c(21,9,4,2,1.2),c(39,37,6,2,1.2),
  c(36,-31,.3,12,1,'rail',1.8),c(50,-31,.3,12,1,'rail',1.8),c(43,-37,14,.3,1,'rail',1.8),c(39,-32,2,2,1.2,'machine',1.8),
  c(-22,44,4,3,2.8,'cargo'),c(23,45,4,3,2.8,'cargo'),c(-51,-11,3,2,1.2)
 ],
 PLATFORMS:[{x0:-15,x1:15,z0:-34,z1:-6,h:3},{x0:36,x1:50,z0:-37,z1:-25,h:1.8}],
 RAMPS:[{x0:-4,x1:4,z0:-6,z1:10,h:3},{x0:-31,x1:-15,z0:-24,z1:-18,h:3,axis:'x',high:'max'},{x0:15,x1:31,z0:-12,z1:-6,h:3,axis:'x',high:'min'},{x0:40,x1:46,z0:-25,z1:-15,h:1.8}],
 ROOFS:[{x:-40,z:14,w:16.6,d:28.6,y:4.65},{x:40.5,z:18,w:17.6,d:20.6,y:4.95}],
 SUPPLIES:[{id:'citadel-stage',x:-6,z:44,name:'CHECKPOINT CACHE'},{id:'citadel-barracks',x:-44,z:22,name:'BARRACKS CACHE'},{id:'citadel-fort',x:-10,z:-26,y:3,name:'FORT COURT CACHE'},{id:'citadel-relay',x:45,z:-32,y:1.8,name:'RELAY CACHE'},{id:'citadel-motor',x:43,z:14,name:'MOTOR POOL CACHE'}],
 BARRELS:[{x:-35,z:8},{x:45,z:23},{x:-24,z:28},{x:24,z:-36},{x:18,z:15}],
 SPAWNS:[{x:-50,z:32},{x:-40,z:24},{x:-40,z:5},{x:-25,z:20},{x:-25,z:-8},{x:-40,z:-25},{x:-45,z:-38},{x:-25,z:-43},{x:-8,z:-26},{x:10,z:-30},{x:10,z:-12},{x:-10,z:-16},{x:0,z:14},{x:12,z:24},{x:-12,z:24},{x:26,z:36},{x:43,z:20},{x:43,z:10},{x:53,z:-8},{x:44,z:-31},{x:28,z:-40},{x:8,z:-45},{x:8,z:44},{x:-8,z:44}],
 PATROLS:[{x:-40,z:24},{x:-40,z:5},{x:-25,z:-8},{x:-10,z:-16},{x:10,z:-30},{x:44,z:-31},{x:43,z:20},{x:12,z:24}],
 MISSIONS:[
  m('citadel-entry','Outer perimeter','Checkpoint → Barracks',10,4,{x:0,z:44,yaw:0},{x:-30,z:22},[task('intel','Recover the barracks key',-40,22)],{x:-25,z:-8,label:'West approach pickup'}),
  m('citadel-court','Take the fort','West ramp → Fort court',15,5,{x:-40,z:5,yaw:0},{x:0,z:-14},[task('hold','Secure the fort court',-9,-16,12,3)],{x:12,z:24,label:'Parade ground extraction'}),
  m('citadel-relay','Relay silence','Motor pool → Relay deck',20,6,{x:43,z:20,yaw:0},{x:43,z:-20},[task('intel','Recover motor pool orders',43,14),task('sabotage','Disable the eastern relay',44,-31,3,1.8)],{x:28,z:-40,label:'North road pickup'}),
  m('citadel-watch','Watchtower signal','North loop → Upper fort',25,7,{x:28,z:-40,yaw:Math.PI},{x:0,z:-25},[task('hold','Transmit from the upper fort',10,-29,14,3),task('intel','Recover garrison records',-40,5)],{x:0,z:44,label:'Checkpoint extraction'}),
  m('citadel-secure','Garrison secured','Barracks → Motor pool',30,8,{x:-50,z:32,yaw:0},{x:10,z:15},[task('sabotage','Cut the barracks network',-40,22),task('hold','Secure the motor pool',43,20,12)],{x:44,z:-31,y:1.8,label:'Relay pickup'}),
  m('citadel-counter','Counterattack','Checkpoint → Fort',20,8,{x:0,z:44,yaw:0},{x:0,z:-14},[task('hold','Repel the courtyard assault',-9,-16,18,3),task('intel','Recover relay intelligence',44,-31,3,1.8)],{x:-25,z:-8,label:'West exit'}),
  m('citadel-cutoff','Supply cutoff','Relay → Barracks',24,9,{x:44,z:-31,yaw:Math.PI},{x:-25,z:10},[task('sabotage','Disable motor pool fuel control',43,14),task('sabotage','Disable the barracks terminal',-40,5)],{x:8,z:-45,label:'North perimeter extraction'}),
  m('citadel-final','Final transmission','Entire garrison',30,10,{x:-40,z:24,yaw:0},{x:0,z:-20},[task('intel','Retrieve the command archive',43,20),task('hold','Broadcast the final signal',10,-29,18,3),task('sabotage','Shut down the relay',44,-31,3,1.8)],{x:0,z:44,label:'South gate extraction'})
 ]
};
