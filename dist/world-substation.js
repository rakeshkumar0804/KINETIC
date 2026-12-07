// High-voltage substation: central transformer deck with two ramps, side conduit halls,
// turbine bays and perimeter catwalk approaches.
const c=(x,z,w,d,h=1.2,kind='barrier',y=0)=>({x,z,w,d,h,kind,y});
const task=(kind,label,x,z,seconds=3,y=0)=>({kind,label,x,z,y,seconds,radius:kind==='hold'?4.5:2.5});
const m=(id,name,area,target,cap,spawn,focus,tasks,extraction)=>({id,name,area,target,cap,threat:Math.min(5,cap-3),spawn,focus,tasks,extraction,brief:'Breach the power grid through conduit halls, turbine bays and the central transformer deck.',intel:'Two ramps climb the central deck. Flank through the east and west conduit corridors.'});
export const SUBSTATION={
 ARENA:{x0:-52,x1:52,z0:-48,z1:48},PLAYER_SPAWN:{x:0,z:42},
 ZONES:[{name:'SOUTH GATE',x:0,z:38},{name:'WEST CONDUIT',x:-36,z:0},{name:'TRANSFORMER DECK',x:0,z:0},{name:'EAST TURBINE',x:36,z:0},{name:'NORTH SWITCHYARD',x:0,z:-36}],
 COVER:[
  c(-52,0,.8,96,3.4,'perimeter'),c(52,0,.8,96,3.4,'perimeter'),c(0,-48,104,.8,3.4,'perimeter'),c(0,48,104,.8,3.4,'perimeter'),
  c(-14,32,12,.7,2.4,'wall'),c(14,32,12,.7,2.4,'wall'),c(0,28,6,1.3,1.2),
  c(-38,14,2.8,6,2.4,'cargo'),c(-38,-14,2.8,6,2.4,'cargo'),c(-26,0,2,8,1.25),
  c(38,14,2.8,6,2.4,'cargo'),c(38,-14,2.8,6,2.4,'cargo'),c(26,0,2,8,1.25),
  c(-4,0,3.2,3.2,3.2,'machine',2.4),c(4,0,3.2,3.2,3.2,'machine',2.4),
  c(-8,8,2.5,1.2,1.1,'barrier',2.4),c(8,-8,2.5,1.2,1.1,'barrier',2.4),
  c(-12,0,.3,24,1,'rail',2.4),c(12,0,.3,24,1,'rail',2.4),
  c(-18,-30,8,2,1.3),c(18,-30,8,2,1.3),c(0,-38,6,2,1.3),
  c(-36,-34,4,4,2.6,'crate'),c(36,-34,4,4,2.6,'crate'),c(-36,34,4,4,2.6,'crate'),c(36,34,4,4,2.6,'crate')
 ],
 PLATFORMS:[{x0:-12,x1:12,z0:-12,z1:12,h:2.4}],
 RAMPS:[{x0:-4,x1:4,z0:12,z1:22,h:2.4},{x0:-4,x1:4,z0:-22,z1:-12,h:2.4,high:'max'}],
 ROOFS:[],
 SUPPLIES:[{id:'sub-south',x:-6,z:42,name:'GATE CACHE'},{id:'sub-west',x:-42,z:0,name:'WEST CONDUIT CACHE'},{id:'sub-deck',x:0,z:7,y:2.4,name:'DECK CACHE'},{id:'sub-east',x:42,z:0,name:'EAST TURBINE CACHE'},{id:'sub-north',x:0,z:-42,name:'SWITCHYARD CACHE'}],
 BARRELS:[{x:-28,z:18},{x:28,z:18},{x:-28,z:-18},{x:28,z:-18},{x:0,z:-28}],
 SPAWNS:[{x:-44,z:24},{x:-36,z:0},{x:-44,z:-24},{x:-20,z:-38},{x:0,z:-42},{x:20,z:-38},{x:44,z:-24},{x:36,z:0},{x:44,z:24},{x:22,z:38},{x:-22,z:38},{x:-16,z:16},{x:16,z:16},{x:-16,z:-16},{x:16,z:-16},{x:0,z:25}],
 PATROLS:[{x:-36,z:0},{x:0,z:0},{x:36,z:0},{x:0,z:-36},{x:-22,z:22},{x:22,z:22}],
 MISSIONS:[
  m('sub-entry','Grid perimeter','South gate → West conduit',10,4,{x:0,z:42,yaw:0},{x:-20,z:16},[task('intel','Recover grid access codes',-36,0)],{x:-44,z:-24,label:'West yard pickup'}),
  m('sub-west','Conduit sweep','West conduit → North switchyard',15,5,{x:-44,z:24,yaw:0},{x:0,z:-20},[task('sabotage','Trip the west breaker',-38,-14)],{x:0,z:-42,label:'North gate extraction'}),
  m('sub-deck','Transformer deck','South ramp → Central deck',20,6,{x:0,z:42,yaw:0},{x:0,z:0},[task('hold','Hold the transformer deck',0,0,12,2.4)],{x:42,z:0,label:'East turbine pickup'}),
  m('sub-east','Turbine lockout','East turbine → Switchyard',25,7,{x:44,z:24,yaw:0},{x:36,z:-10},[task('sabotage','Shut down east turbine',38,14),task('intel','Recover load telemetry',42,0)],{x:0,z:-42,label:'North road pickup'}),
  m('sub-surge','Overload','West → East crossfire',28,8,{x:-44,z:-24,yaw:Math.PI},{x:0,z:0},[task('sabotage','Cut transformer relay',0,7,3,2.4),task('hold','Secure the switchyard',0,-36,12)],{x:0,z:42,label:'South gate extraction'}),
  m('sub-counter','Grid counterattack','North → Central deck',20,8,{x:0,z:-42,yaw:Math.PI},{x:0,z:0},[task('hold','Repel the deck push',0,0,16,2.4),task('intel','Recover control logs',-36,0)],{x:44,z:24,label:'East gate pickup'}),
  m('sub-cutoff','Blackout','East → West conduits',24,9,{x:44,z:-24,yaw:Math.PI},{x:0,z:0},[task('sabotage','Disable east busbar',38,-14),task('sabotage','Disable west busbar',-38,14)],{x:-44,z:24,label:'West perimeter pickup'}),
  m('sub-final','Full shutdown','Entire substation',30,10,{x:0,z:42,yaw:0},{x:0,z:0},[task('intel','Pull master key',-36,0),task('hold','Broadcast grid lock',0,0,18,2.4),task('sabotage','Trip north relay',0,-36)],{x:0,z:42,label:'South gate extraction'})
 ]
};
