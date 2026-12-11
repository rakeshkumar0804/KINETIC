import {rampHeight} from './terrain.js?v=30.1';
// Shared level data: rendering, collision, navigation and the tactical map.
export const ARENA={x0:-48,x1:48,z0:-56,z1:56};
export const PLAYER_SPAWN={x:0,z:46};
export const ZONES=[
 {name:"CARGO OVERLOOK",x:-41,z:38,hint:"Raised west flank / two approaches / field cache"},
 {name:'DEPLOYMENT',x:0,z:44,hint:'Cover and field supplies'},
 {name:'CARGO MAZE',x:-22,z:19,hint:'Close quarters / flank routes'},
 {name:'RELAY',x:0,z:-8,hint:'Three entrances / central control'},
 {name:'PUMP YARD',x:24,z:1,hint:'Machines and covered service bays'},
 {name:'SERVICE DECK',x:35,z:-11,hint:'Elevated flank / two ramps / field supplies'},
 {name:'FOUNDRY',x:-35,z:-22,hint:'Furnace hall / service balcony / rear flank'},
 {name:'LOADING DOCK',x:0,z:-42,hint:'Elevated position / two ramps'},
 {name:'EAST WAREHOUSE',x:36,z:-36,hint:'Interior lanes / north flank'},
 {name:'WEST PASSAGE',x:-40,z:8,hint:'Long flank / cargo access'}
];
export function zoneAt(p){if(p.x<-35&&p.z>35&&p.z<42&&p.y>1)return "CARGO OVERLOOK";if(p.x>30&&p.x<41&&p.z<-6&&p.z>-16)return 'SERVICE DECK';if(p.z>34)return 'DEPLOYMENT';if(p.z<-35&&Math.abs(p.x)<20)return 'LOADING DOCK';if(p.x>29&&p.z<-22)return 'EAST WAREHOUSE';if(p.x<-26&&p.z<-10)return 'FOUNDRY';if(p.x<-32)return 'WEST PASSAGE';if(p.x<-10)return 'CARGO MAZE';if(p.x>11)return 'PUMP YARD';return 'RELAY';}
export const COVER=[
 // Cargo overlook: a west flank reached from the south or from a lateral ramp.
 {x:-41,z:36,y:2.2,w:10,d:.3,h:.9,kind:'barrier'},
 {x:-46,z:38.5,y:2.2,w:.3,d:5,h:.9,kind:'barrier'},
 {x:-38,z:40.8,y:2.2,w:3.5,d:.3,h:.9,kind:'barrier'},
 {x:-39,z:38.4,y:2.2,w:1.6,d:1.2,h:1.1,kind:'machine'},
 {x:-22,z:38.7,w:2,d:1.4,h:1.2,kind:'barrier'},
 {x:30,z:18,w:2.2,d:2,h:1.3,kind:'barrier'},
 {x:17,z:-34,w:2.2,d:2.5,h:1.35,kind:'barrier'},
 // Wrecks create new protection on the outer approaches; pipe supports are solid.
 {x:24,z:44,w:2.8,d:7,h:2.28,kind:'wreck'}, {x:-33,z:-40,w:2.8,d:6.6,h:2.28,kind:'wreck'},
 {x:-12,z:43,w:.22,d:.24,h:8.8,kind:'support'}, {x:12,z:43,w:.22,d:.24,h:8.8,kind:'support'},
 // Deployment: three exits and protection from the first enemy wave.
 {x:-7,z:39,w:6,d:1.4,h:1.35,kind:'barrier'}, {x:7,z:39,w:6,d:1.4,h:1.35,kind:'barrier'},
 {x:0,z:34,w:5,d:1.4,h:1.2,kind:'barrier'},
 {x:-18,z:43,w:8,d:3.4,h:3.1,kind:'cargo'}, {x:18,z:43,w:8,d:3.4,h:3.1,kind:'cargo'},
 {x:-6,z:25,w:4,d:2.8,h:1.35,kind:'barrier'}, {x:6,z:25,w:4,d:2.8,h:1.35,kind:'barrier'},
 {x:-16,z:28,w:7,d:3.4,h:3.1,kind:'cargo'}, {x:17,z:30,w:7,d:3.4,h:3.1,kind:'cargo'},
 {x:0,z:16,w:4.2,d:1.4,h:1.15,kind:'barrier'},
 // Alternating containers form a traversable maze, with a separate west flank.
 {x:-11,z:14,w:3.4,d:7,h:3.1,kind:'cargo'}, {x:12,z:14,w:3.4,d:7,h:3.1,kind:'cargo'},
 {x:-23,z:14,w:8,d:3.4,h:6.2,kind:'cargo'}, {x:-25,z:2,w:3.4,d:8,h:3.1,kind:'cargo'},
 {x:-16,z:1,w:7,d:3.4,h:3.1,kind:'cargo'}, {x:-23,z:-12,w:8,d:3.4,h:3.1,kind:'cargo'},
 {x:-14,z:-18,w:3.4,d:7,h:3.1,kind:'cargo'},
 {x:-32,z:26,w:3.4,d:10,h:6.2,kind:'cargo'}, {x:-27,z:35,w:8,d:3.4,h:3.1,kind:'cargo'},
 {x:-36,z:14,w:3.4,d:7,h:3.1,kind:'cargo'}, {x:-34,z:-2,w:7,d:3.4,h:3.1,kind:'cargo'},
 {x:-43,z:28,w:2,d:4,h:1.3,kind:'barrier'}, {x:-43,z:0,w:2,d:5,h:1.3,kind:'barrier'},
 // Pump yard and service shed, two open entrances.
 {x:23,z:14,w:4,d:2.2,h:1.25,kind:'barrier'}, {x:22,z:4,w:3.2,d:4.6,h:2.5,kind:'machine'},
 {x:28,z:-15,w:.5,d:10,h:5.2,kind:'wall'}, {x:28,z:-3,w:.5,d:2,h:5.2,kind:'wall'},
 {x:22,z:-20,w:12.5,d:.5,h:5.2,kind:'wall'}, {x:16,z:-15,w:.5,d:10,h:5.2,kind:'wall'},
 {x:21,z:-12,w:3.4,d:2.8,h:1.2,kind:'barrier'},
 {x:36,z:22,w:3.5,d:7,h:3.3,kind:'tank'}, {x:36,z:9,w:5,d:5,h:4.5,kind:'tank'},
 {x:42,z:-4,w:3,d:5,h:2.7,kind:'machine'}, {x:29,z:36,w:4,d:1.4,h:1.15,kind:'barrier'},
 // Relay: front, back and east doors make this a contested shortcut.
 {x:-7,z:-10,w:.5,d:12,h:5.2,kind:'wall'},
 {x:7,z:-14,w:.5,d:4,h:5.2,kind:'wall'}, {x:7,z:-5,w:.5,d:2,h:5.2,kind:'wall'},
 {x:-5,z:-16,w:4.5,d:.5,h:5.2,kind:'wall'}, {x:5,z:-16,w:4.5,d:.5,h:5.2,kind:'wall'},
 {x:-5,z:-4,w:4.5,d:.5,h:5.2,kind:'wall'}, {x:5,z:-4,w:4.5,d:.5,h:5.2,kind:'wall'},
 {x:0,z:-11,w:3.4,d:2.3,h:2.4,kind:'reactor'},
 {x:-5,z:5,w:2.6,d:1.3,h:1.1,kind:'barrier'}, {x:5,z:5,w:2.6,d:1.3,h:1.1,kind:'barrier'},
 // Foundry: central furnace, north/south/east entrances and a raised service bay.
 {x:-43,z:-23,w:.6,d:21,h:6.5,kind:'wall'}, {x:-39.7,z:-33.5,w:6.6,d:.6,h:6.5,kind:'wall'}, {x:-28.3,z:-33.5,w:6.6,d:.6,h:6.5,kind:'wall'},
 {x:-39,z:-12.5,w:8,d:.6,h:6.5,kind:'wall'}, {x:-27,z:-12.5,w:4,d:.6,h:6.5,kind:'wall'},
 {x:-25,z:-29,w:.6,d:9,h:6.5,kind:'wall'}, {x:-25,z:-15,w:.6,d:5,h:6.5,kind:'wall'},
 {x:-32.8,z:-23.5,w:4.8,d:4,h:3.2,kind:'furnace'}, {x:-28,z:-29,w:2.8,d:1.5,h:1.2,kind:'barrier'},
 {x:-38.5,z:-29,y:2.4,w:.22,d:6.3,h:.9,kind:'barrier'}, {x:-40.2,z:-32.4,y:2.4,w:3.5,d:.22,h:.9,kind:'barrier'},
 {x:-27.4,z:-17.8,w:2.4,d:1.6,h:1.1,kind:'machine'},
 // East warehouse: an interior route to the elevated northern dock.
 {x:45,z:-37,w:.6,d:22,h:7,kind:'wall'}, {x:36,z:-48,w:18,d:.6,h:7,kind:'wall'},
 {x:28,z:-42,w:.6,d:12,h:7,kind:'wall'}, {x:28,z:-28,w:.6,d:4,h:7,kind:'wall'},
 {x:32,z:-26,w:8,d:.6,h:7,kind:'wall'}, {x:43,z:-26,w:4,d:.6,h:7,kind:'wall'},
 {x:38,z:-38,w:3.4,d:7,h:3.1,kind:'cargo'}, {x:33,z:-43,w:3,d:2,h:1.1,kind:'barrier'},
 {x:40,z:-31,w:2.5,d:2,h:1.2,kind:'barrier'},
 // North approaches and raised dock cover.
 {x:-21,z:-41,w:7,d:3.4,h:3.1,kind:'cargo'}, {x:21,z:-29,w:7,d:3.4,h:3.1,kind:'cargo'},
 {x:-4,z:-27,w:4,d:2.4,h:1.25,kind:'barrier'}, {x:5,z:-28,w:3,d:2.4,h:1.25,kind:'barrier'},
 {x:0,z:-45,y:3.6,w:30,d:.5,h:.95,kind:'barrier'},
 {x:-15,z:-42,y:3.6,w:.5,d:6,h:.95,kind:'barrier'}, {x:15,z:-42,y:3.6,w:.5,d:6,h:.95,kind:'barrier'},
 {x:0,z:-39.3,y:3.6,w:8,d:.6,h:.95,kind:'barrier'},
 {x:-6,z:-42,y:3.6,w:2,d:2,h:1.25,kind:'machine'}, {x:6,z:-42,y:3.6,w:2,d:2,h:1.25,kind:'machine'},
 {x:-30,z:-48,w:6,d:2,h:1.3,kind:'barrier'}, {x:30,z:50,w:4,d:3,h:2.5,kind:'machine'},
 // East service deck gives the open pump approach a second vertical route.
 {x:31,z:-11,y:2.8,w:.35,d:8,h:.95,kind:'barrier'}, {x:40,z:-11,y:2.8,w:.35,d:8,h:.95,kind:'barrier'},
 {x:35.5,z:-15,y:2.8,w:9,d:.35,h:.95,kind:'barrier'}, {x:35.8,z:-7,y:2.8,w:1.1,d:.35,h:.95,kind:'barrier'},
 {x:35.5,z:-11.5,y:2.8,w:2,d:1.3,h:1.15,kind:'machine'},
 // Covered west passage and staggered workshop cover break long sightlines.
 {x:-46.5,z:-6,w:.45,d:11,h:3.8,kind:'wall'}, {x:-38.8,z:-7,w:.45,d:4,h:3.8,kind:'wall'},
 {x:-31,z:-17,w:3,d:1.5,h:1.15,kind:'barrier'},
 {x:31.5,z:-33,w:2,d:3.8,h:1.15,kind:'barrier'}, {x:42.5,z:-39,w:2,d:4,h:2.2,kind:'machine'},
 {x:21,z:24,w:3,d:1.5,h:1.1,kind:'barrier'}, {x:-20,z:8,w:2,d:2,h:1.1,kind:'barrier'}
];
export const PLATFORMS=[{x0:-46,x1:-36,z0:36,z1:41,h:2.2},{x0:-15,x1:15,z0:-45,z1:-39,h:3.6},{x0:31,x1:40,z0:-15,z1:-7,h:2.8},{x0:-42,x1:-38.4,z0:-32.5,z1:-25,h:2.4}];
export const RAMPS=[{x0:-45,x1:-41,z0:41,z1:51,h:2.2},{x0:-36,x1:-26,z0:37.3,z1:40.5,h:2.2,axis:"x",high:"min"},{x0:-12,x1:-8,z0:-39,z1:-28,h:3.6},{x0:8,x1:12,z0:-39,z1:-28,h:3.6},{x0:31.3,x1:34.8,z0:-7,z1:3,h:2.8},{x0:36.8,x1:39.8,z0:-7,z1:3,h:2.8},{x0:-42,x1:-38.4,z0:-25,z1:-17,h:2.4}];
export function floorHeight(x,z){let y=0;for(const p of PLATFORMS)if(x>=p.x0-1e-6&&x<=p.x1+1e-6&&z>=p.z0-1e-6&&z<=p.z1+1e-6)y=Math.max(y,p.h);for(const r of RAMPS)if(x>=r.x0-1e-6&&x<=r.x1+1e-6&&z>=r.z0-1e-6&&z<=r.z1+1e-6)y=Math.max(y,rampHeight(r,x,z));return y;}
export const ROOFS=[{x:0,z:-10,w:15.3,d:13.4,y:5.35},{x:22,z:-11,w:13.3,d:19.2,y:5.35},{x:-40,z:-23,w:6.5,d:22,y:6.65,foundry:true},{x:-27,z:-23,w:4.5,d:22,y:6.65,foundry:true},{x:-33.5,z:-30.7,w:6.5,d:6.5,y:6.65,foundry:true},{x:-33.5,z:-13,w:6.5,d:2,y:6.65,foundry:true},{x:36.5,z:-37,w:18.5,d:23,y:7.15},{x:-42.5,z:-6,w:8.5,d:11.5,y:4}];
export const SUPPLIES=[{id:"overlook",x:-44,z:39,y:2.2,name:"CARGO OVERLOOK CACHE"},{id:'south',x:-5,z:47,name:'DEPLOYMENT CACHE'},{id:'west',x:-40,z:-30,y:2.4,name:'FOUNDRY SERVICE CACHE'},{id:'east',x:41,z:-43,name:'WAREHOUSE CACHE'},{id:'pump',x:24,z:-16,name:'SERVICE CACHE'},{id:'dock',x:0,z:-43,y:3.6,name:'DOCK CACHE'},{id:'deck',x:38,z:-13,y:2.8,name:'SERVICE DECK CACHE'}];
export const BARRELS=[{x:-9,z:18},{x:25,z:13},{x:-30,z:-19},{x:32,z:-31},{x:-19,z:-24},{x:13,z:2},{x:6,z:42}];
export const SPAWNS=[{x:-41,z:38},{x:0,z:24},{x:-18,z:20},{x:18,z:20},{x:-11,z:-8},{x:11,z:-9},{x:0,z:-24},{x:-33,z:-17},{x:36,z:-32},{x:22,z:-24},{x:-23,z:-22},{x:0,z:-41},{x:-40,z:6},{x:40,z:29},{x:-28,z:45},{x:38,z:-10},{x:43,z:-22},{x:-40,z:-29},{x:3,z:-8},{x:-20,z:-34},{x:15,z:5},{x:-3,z:44}];

COVER.push({x:-9,z:49,w:3,d:1.2,h:1.1,kind:'barrier'},{x:9,z:-50,w:3,d:1.2,h:1.25,kind:'barrier'});
