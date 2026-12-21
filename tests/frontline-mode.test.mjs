import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../dist/engine.js';
import * as F from '../dist/frontline.js';
import * as R from '../dist/frontline-records.js';
import {cleanProgress,recordMission,unlockedMission} from '../dist/operations.js';
const advance=(g,s,input={})=>{for(let t=0;t<s-1e-7;t+=1/60)E.step(g,input,1/60);};
const ready=(options={})=>{const g=E.createGame({runMode:'frontline',seed:42,...options});advance(g,4.05);g.events=[];return g;};
const isolated=()=>{const g=ready();g.enemies=[];g.frontline.zone={x:0,z:-1,y:0,radius:5,label:'Relay',seconds:15,kind:'hold',stage:'field'};Object.assign(g.player,{x:0,z:-1,y:0});g.frontline.zoneLeft=75;return g;};
const controller=(g,seconds,sight=E.lineOfSight)=>{for(let t=0;t<seconds-1e-7;t+=.05){g.time+=.05;F.updateFrontline(g,.05,()=>false,()=>{},sight);}};
test('Frontline has a protected countdown, finite supplies and no campaign kill target',()=>{
 const g=E.createGame({runMode:'frontline',seed:77});assert.equal(g.frontline.state,'countdown');assert.equal(g.practice,false);assert.equal(g.enemies.length,0);assert.equal(E.currentMission(g).target,Infinity);assert.equal(E.shoot(g),null);assert.equal(E.throwFrag(g),false);E.damagePlayer(g,999,g.player);assert.equal(g.player.hp,100);
 advance(g,4.1);assert.equal(g.frontline.state,'fighting');assert.equal(g.enemies.length,5);assert.equal(g.player.frags,2);assert.equal(g.player.medkits,3);assert.equal(g.player.inventory.rifle.reserve,210);assert.ok(g.enemies.every(e=>Math.hypot(e.x-g.player.x,e.z-g.player.z)>18));assert.equal(g.results.length,0);assert.equal(g.events.some(e=>e.type==='missionComplete'),false);
});
test('Daily runs reproduce zone and starting squad per date/map/difficulty, independent of launch time',()=>{
 const a=ready({daily:true,day:'2026-10-24',seed:123}),b=ready({daily:true,day:'2026-10-24',seed:999});assert.equal(a.frontline.initialSeed,b.frontline.initialSeed);assert.deepEqual(a.frontline.zone,b.frontline.zone);assert.deepEqual(a.enemies.map(e=>[e.x,e.z,e.role]),b.enemies.map(e=>[e.x,e.z,e.role]));
 const unique=new Set([F.dailySeed('district','standard','2026-10-24'),F.dailySeed('district','standard','2026-10-25'),F.dailySeed('quarry','standard','2026-10-24'),F.dailySeed('district','veteran','2026-10-24')]);assert.equal(unique.size,4);assert.equal(F.utcDay(new Date('2026-10-24T23:59:59Z')),'2026-10-24');assert.equal(F.utcDay(new Date('2026-10-25T00:00:00Z')),'2026-10-25');
 assert.notDeepEqual(ready({seed:71}).frontline.order,ready({seed:987}).frontline.order);
});
test('Every zone is visited before recycling; zone changes direct agents without revealing player position',()=>{
 const g=ready(),visited=new Set([g.frontline.zone.label]);g.enemies[0].lastSeen=null;
 for(let i=0;i<5;i++){g.frontline.zoneLeft=.01;F.updateFrontline(g,.05,()=>false,()=>{},E.lineOfSight);visited.add(g.frontline.zone.label);assert.deepEqual(g.enemies[0].searchGoal,g.frontline.zone);assert.equal(g.enemies[0].lastSeen,null);}
 assert.equal(visited.size,6);const last=g.frontline.zone.label;g.frontline.zoneLeft=.01;F.updateFrontline(g,.05,()=>false,()=>{},E.lineOfSight);assert.notEqual(g.frontline.zone.label,last);
});
test('A held zone pays score and one supply reward; range, elevation, cover and contesting matter',()=>{
 const g=isolated();g.player.frags=0;g.player.smokes=0;g.player.medkits=0;g.player.ammo=1;g.player.reserve=0;controller(g,15.1);assert.equal(g.frontline.zones,1);assert.ok(g.stats.score>=400&&g.stats.score<=402);assert.equal(g.player.frags,1);assert.equal(g.player.smokes,1);assert.equal(g.player.medkits,1);assert.equal(g.player.ammo,1,'reward never bypasses reload');assert.equal(g.player.reserve,60);
 controller(g,2);assert.equal(g.frontline.zones,1);assert.equal(g.player.frags,1);const score=g.stats.score;g.player.x+=8;controller(g,1);assert.equal(g.stats.score,score);g.player.x-=8;g.player.y=3;controller(g,1);assert.equal(g.stats.score,score);g.player.y=0;controller(g,1,()=>false);assert.equal(g.stats.score,score);
 g.enemies=[{id:2,x:1,z:-1,y:0,hp:100}];controller(g,1);assert.equal(g.objectives.contested,true);assert.equal(g.stats.score,score);g.enemies[0].hp=0;controller(g,1);assert.ok(g.stats.score>score);
});
test('Kill chains multiply real frag eliminations, expire and cannot advance the campaign',()=>{
 const g=ready();g.enemies=[];g.barrels=[];Object.assign(g.player,{x:20,z:45,y:0});const base=E.createGame().enemies[0];
 for(let n=0;n<10;n++){g.enemies=[{...base,id:900+n,x:40,z:43,y:0,hp:100,state:'patrol'}];E.explodeFrag(g,{x:40,y:.2,z:42});}
 assert.equal(g.stats.kills,10);assert.equal(g.stats.score,1750);assert.equal(g.frontline.multiplier,3);assert.equal(g.missionKills,0);assert.equal(g.stats.shots,0);assert.equal(g.frontline.bestStreak,10);controller(g,10.1);assert.equal(g.frontline.streak,0);assert.equal(g.frontline.multiplier,1);assert.equal(g.phase,'active');assert.deepEqual(g.results,[]);
});
test('Death saves exactly one result and freezes the run instead of starting another mission',()=>{
 const g=ready();g.stats.score=823;E.damagePlayer(g,200,g.player);assert.equal(g.phase,'frontlineComplete');assert.equal(g.frontline.result.reason,'defeated');assert.equal(g.frontline.result.score,823);const snapshot=JSON.stringify(g.frontline.result),p={x:g.player.x,z:g.player.z},t=g.time;advance(g,20,{forward:1,shoot:true});assert.equal(JSON.stringify(g.frontline.result),snapshot);assert.equal(g.time,t);assert.deepEqual({x:g.player.x,z:g.player.z},p);assert.equal(F.finishFrontline(g),false);assert.equal(g.events.filter(e=>e.type==='frontlineComplete').length,1);assert.equal(g.events.some(e=>['lost','missionComplete'].includes(e.type)),false);
});
test('Banking ends a live run and a fresh run resets only its own session',()=>{
 const g=ready();g.stats.score=1200;assert.ok(F.finishFrontline(g));assert.equal(g.frontline.result.reason,'banked');assert.equal(g.frontline.result.score,1200);assert.equal(E.shoot(g),null);assert.equal(E.throwFrag(g),false);const fresh=E.createGame({runMode:'frontline',seed:1});assert.equal(fresh.stats.score,0);assert.equal(fresh.frontline.result,null);assert.equal(fresh.player.hp,100);assert.equal(fresh.frontline.state,'countdown');
});
test('Rising pressure caps active squads at ten; long-run cleanup keeps corpses and drops bounded',()=>{
 const g=isolated();g.player.x=40;g.player.z=45;let serial=0,peak=0;
 const spawn=state=>{state.enemies.push({id:++serial,hp:100,x:-40,y:0,z:10,deadFor:0});return true;};
 const age=(state,dt)=>{for(const e of state.enemies){if(e.hp<=0)e.deadFor+=dt;else if(state.time%20<dt){e.hp=0;state.pickups.push({id:e.id,active:true,x:-40,z:10,createdAt:state.time});}}};
 for(let i=0;i<6000;i++){g.time+=.1;F.updateFrontline(g,.1,spawn,age,E.lineOfSight);peak=Math.max(peak,g.enemies.filter(e=>e.hp>0).length);assert.ok(g.enemies.length<=14);assert.ok(g.pickups.length<=24);assert.ok(g.enemies.filter(e=>e.hp>0).length<=g.frontline.plan.cap);g.events=[];}
 assert.equal(g.frontline.plan.cap,10);assert.ok(peak>5);assert.equal(g.phase,'active');assert.ok(g.frontline.round>=8);assert.equal(g.frontline.result,null);
});
test('Reusable field caches refresh at thirty seconds; expired pickups are removed',()=>{
 const g=ready();g.enemies=[];Object.assign(g.player,{x:-5,z:47,medkits:0,frags:0});assert.ok(E.resupply(g));const cache=g.supplies.find(s=>s.used);assert.equal(cache.cooldown,30);controller(g,29.8);assert.equal(cache.used,true);controller(g,.3);assert.equal(cache.used,false);assert.ok(E.resupply(g));g.pickups=[{id:1,active:true,x:40,z:40,createdAt:g.time-46},{id:2,active:false,x:40,z:40,createdAt:g.time},{id:3,active:true,x:40,z:40,createdAt:g.time}];controller(g,.05);assert.deepEqual(g.pickups.map(p=>p.id),[3]);
});
test('Records survive JSON, keep maps/difficulty/daily separate and bound historical dates',()=>{
 const run={map:'district',difficulty:'standard',score:1234,seconds:120,kills:9,zones:2,daily:false,day:'2026-10-24'};let r=R.recordFrontlineRun(null,run);r=R.recordFrontlineRun(JSON.parse(JSON.stringify(r)),{...run,score:100,seconds:200});let record=r.runs[R.frontlineRecordKey(run)];assert.equal(record.score,1234);assert.equal(record.seconds,120);assert.equal(record.attempts,2);
 for(let day=1;day<=25;day++)r=R.recordFrontlineRun(r,{...run,daily:true,day:`2026-10-${String(day).padStart(2,'0')}`});assert.equal(Object.keys(r.runs).length,15);r=R.recordFrontlineRun(r,{...run,map:'citadel'});r=R.recordFrontlineRun(r,{...run,difficulty:'veteran'});assert.equal(Object.keys(r.runs).length,17);assert.deepEqual(R.recordFrontlineRun(r,{...run,score:NaN}),r);assert.deepEqual(R.cleanFrontlineRecords({version:1,runs:{bad:{...run,score:Infinity}}}),{version:1,runs:{}});
 const substation=R.recordFrontlineRun(null,{...run,map:'substation'});assert.equal(substation.runs[R.frontlineRecordKey({...run,map:'substation'})].score,1234);
 let pools=R.recordFrontlineRun(null,run);pools=R.recordFrontlineRun(pools,{...run,wave:true,score:5000});assert.equal(pools.runs[R.frontlineRecordKey(run)].score,1234);assert.equal(pools.runs[R.frontlineRecordKey({...run,wave:true})].score,5000);
});
test('All original five mission records are retained and unlock the sixth operation',()=>{
 let progress=cleanProgress(null);for(let i=0;i<5;i++)progress=recordMission(progress,'standard',i,1000+i,60+i);const restored=cleanProgress(JSON.parse(JSON.stringify(progress)));assert.equal(E.MISSIONS.length,8);assert.equal(unlockedMission(restored,'standard'),5);assert.equal(Object.keys(restored.completed.standard).length,5);assert.equal(restored.completed.standard.breach.score,1000);assert.equal(unlockedMission(restored,'recruit'),0);
});
test('Citadel renders its distinct fort, interiors and mountain backdrop with bounded static batches',async()=>{
 const THREE=await import('../dist/vendor/three.module.js'),{buildCitadel}=await import('../dist/citadel-view.js');
 const context=new Proxy({},{get:()=>()=>{}});globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>context})};
 const scene=new THREE.Scene(),materials={},geo=new THREE.BoxGeometry(1,1,1),mat=(name,color,metalness=.1,roughness=.7,emissive=null,intensity=1)=>materials[name]=new THREE.MeshStandardMaterial({color,metalness,roughness,...(emissive?{emissive,emissiveIntensity:intensity}:{})});
 const box=(x,y,z,w,h,d,m,parent=scene)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=o.receiveShadow=true;parent.add(o);return o;};
 const cylinder=(x,y,z,r,h,m,parent=scene,segments=12)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,segments),m);o.position.set(x,y,z);parent.add(o);return o;};
 const label=(text,x,y,z,w,h)=>{const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({transparent:true}));o.position.set(x,y,z);scene.add(o);return o;};
 const level=buildCitadel({THREE,scene,box,cylinder,label,mat,materials});assert.ok(level.sun.castShadow);assert.ok(scene.getObjectByName('citadel-garrison'));let draws=0,pineCount=0;scene.traverse(o=>{if(o.isMesh){draws++;assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));if(o.isInstancedMesh){pineCount=o.count;assert.ok(o.instanceMatrix.array.every(Number.isFinite));}}});assert.ok(draws<50,'Static draws: '+draws);assert.equal(pineCount,100);
});
