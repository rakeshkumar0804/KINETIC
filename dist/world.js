import * as district from './world-district.js?v=29.0';
import {CITADEL} from './world-citadel.js?v=29.0';
import {SUBSTATION} from './world-substation.js?v=29.0';
import {HARBOR,QUARRY} from './world-expeditions.js?v=29.0';
import {TRAINING_WORLD} from './world-training.js?v=29.0';
import {COMBAT_WORLD} from './world-combat.js?v=29.0';
import {MAPS,TRAINING_MAP,COMBAT_MAP,resolveMapId} from './map-catalog.js?v=29.0';
import {rampHeight} from './terrain.js?v=29.0';
// A map change navigates to a fresh page, resetting simulation and GPU resources together.
export const MAP=[...MAPS,TRAINING_MAP,COMBAT_MAP].find(m=>m.id===resolveMapId(globalThis.location?.search||''));
const data=MAP.combatTraining?COMBAT_WORLD:MAP.training?TRAINING_WORLD:MAP.id==='harbor'?HARBOR:MAP.id==='quarry'?QUARRY:MAP.id==='citadel'?CITADEL:MAP.id==='substation'?SUBSTATION:district;
export const {ARENA,PLAYER_SPAWN,ZONES,COVER,PLATFORMS,RAMPS,ROOFS,SUPPLIES,BARRELS,SPAWNS}=data;
export const MAP_MISSIONS=data.MISSIONS;
export const PATROLS=data.PATROLS||[{x:-20,z:20},{x:-34,z:-16},{x:0,z:0},{x:22,z:20},{x:34,z:-33},{x:0,z:-32}];
export function floorHeight(x,z){let y=0;for(const p of PLATFORMS)if(x>=p.x0-1e-6&&x<=p.x1+1e-6&&z>=p.z0-1e-6&&z<=p.z1+1e-6)y=Math.max(y,p.h);for(const r of RAMPS)if(x>=r.x0-1e-6&&x<=r.x1+1e-6&&z>=r.z0-1e-6&&z<=r.z1+1e-6)y=Math.max(y,rampHeight(r,x,z));return y;}
export function zoneAt(p){if(MAP.combatTraining)return p.z>24?'STAGING AREA':p.x<-10?'A / BREACH HOUSE':p.x>9&&p.z<-18?'OBSERVATION DECK':p.x>10?'C / FLANK LANE':'B / CROSSCOURT';if(MAP.training)return p.z>23?'ARMORY':p.x<0?'PRECISION LANES':p.z<-1?'GRENADE YARD':'TRACKING / REFLEX';if(MAP.id==='district')return district.zoneAt(p);return ZONES.reduce((best,z)=>Math.hypot(z.x-p.x,z.z-p.z)<Math.hypot(best.x-p.x,best.z-p.z)?z:best,ZONES[0]).name;}
