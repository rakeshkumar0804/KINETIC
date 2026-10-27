import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import * as THREE from '../dist/vendor/three.module.js';
import {createGame,step,shoot,switchWeapon,lineOfSight,eye,traceShot,direction} from '../dist/engine.js';
import {rockOutline,polygonPlanes,rayPrism,overlapsSolid} from '../dist/rock-shape.js';
import {coverVolumes} from '../dist/terrain.js';
import {buildRockMesh} from '../dist/rock-view.js';
import {handlingFor} from '../dist/combat-feel.js';
import {makeGunshot,acousticSpace} from '../dist/audio.js';
const advance=(g,s,input={})=>{for(let t=0;t<s-1e-7;t+=1/120)step(g,input,1/120);};
function encounter(){const g=createGame({seed:12});g.practice=true;g.phase='active';g.events=[];Object.assign(g.player,{x:40,z:45});g.enemies=g.enemies.slice(0,1);Object.assign(g.enemies[0],{x:40,z:30,y:0,hp:100,maxHp:100,role:'rifleman',cooldown:20,alert:0});return g;}

test('Faceted rocks leave clipped corners open and block rays/circles at their visible faces',()=>{
 const c={x:0,z:0,w:10,d:10,h:8,kind:'rock'},polygon=rockOutline(c),b={x0:-5,x1:5,z0:-5,z1:5,y0:0,y1:8,planes:polygonPlanes(polygon)};
 assert.ok(polygon.length>=8);assert.ok(polygon.every(p=>Math.abs(p.x)<=5&&Math.abs(p.z)<=5));
 assert.equal(overlapsSolid(b,4.9,4.9),false);assert.equal(overlapsSolid(b,0,0),true);
 assert.equal(rayPrism({x:4.9,y:10,z:4.9},{x:0,y:-1,z:0},b),Infinity);
 const distance=rayPrism({x:8,y:1,z:0},{x:-1,y:0,z:0},b),face=8-distance;
 assert.ok(face<5&&face>4.5);assert.equal(overlapsSolid(b,face+.33,0,.32),false);assert.equal(overlapsSolid(b,face+.2,0,.32),true);
 const volumes=coverVolumes(c),mesh=buildRockMesh(THREE,volumes,new THREE.MeshStandardMaterial());
 const positions=mesh.geometry.attributes.position,normals=mesh.geometry.attributes.normal;
 for(let i=0;i<positions.count;i++){assert.ok(Number.isFinite(positions.getX(i)));assert.ok(Math.abs(Math.hypot(normals.getX(i),normals.getY(i),normals.getZ(i))-1)<1e-5);}
 assert.ok(mesh.geometry.boundingSphere.radius>5);mesh.geometry.dispose();mesh.material.dispose();
});
test('Redstone movement stops at the faceted collision face and impacts report its outward normal',()=>{
 const code=`globalThis.location={search:'?map=quarry'};const E=await import('./dist/engine.js');const assert=(await import('node:assert/strict')).default;const p={x:-21,y:1.6,z:37};const hit=E.worldImpact(p,{x:-1,y:0,z:0},15);assert.ok(hit&&hit.distance>5&&hit.distance<6);assert.ok(hit.normal.x>.8);const g=E.createGame({practice:true});Object.assign(g.player,{x:p.x,y:0,z:p.z,yaw:Math.PI/2});for(let i=0;i<240;i++)E.step(g,{forward:1},1/120);assert.ok(g.player.x>hit.point.x+.31&&g.player.x<hit.point.x+.5);assert.equal(g.player.y,0);`;
 const result=spawnSync(process.execPath,['--input-type=module','-e',code],{cwd:new URL('../',import.meta.url),encoding:'utf8'});assert.equal(result.status,0,result.stdout+result.stderr);
});
test('Automatic recoil is bounded, moves the firing direction and settles without changing mouse aim',()=>{
 const g=createGame({practice:true,weapon:'smg',extendedMags:true});Object.assign(g.player,{x:40,z:45,yaw:0,pitch:0});advance(g,1.2,{shoot:true,ads:true});
 assert.ok(g.stats.shots>12);assert.equal(g.player.pitch,0);assert.equal(g.player.yaw,0);assert.ok(g.player.recoilPitch>.02&&g.player.recoilPitch<=.11);assert.ok(g.player.bloom>0&&g.player.bloom<=1);
 const straight=traceShot(g,eye(g.player),direction(0,0)),raised=traceShot(g,eye(g.player),direction(g.player.recoilYaw,g.player.recoilPitch));assert.ok(raised.point.y>straight.point.y);
 advance(g,1);assert.ok(g.player.recoilPitch<.0001);assert.equal(g.player.bloom,0);shoot(g);assert.ok(g.player.recoilPitch>0);switchWeapon(g,'rifle');assert.equal(g.player.recoilPitch,0);
});
test('Sprint recovery gates firing and gives the SMG faster handling than the marksman rifle',()=>{
 for(const weapon of ['smg','marksman']){const g=createGame({practice:true,weapon});Object.assign(g.player,{x:40,z:45});advance(g,.2,{forward:1,sprint:true});assert.equal(shoot(g),null);advance(g,handlingFor(weapon).sprintOut-.02);assert.equal(shoot(g),null);advance(g,.04);assert.ok(shoot(g));}
 assert.ok(handlingFor('smg').adsSpeed>handlingFor('marksman').adsSpeed);assert.ok(handlingFor('smg').sprintOut<handlingFor('marksman').sprintOut);
});
test('A held marksman trigger fires once after sprint recovery, and releasing cancels the pending shot',()=>{
 const g=createGame({practice:true,weapon:'marksman'});Object.assign(g.player,{x:40,z:45});advance(g,.2,{forward:1,sprint:true});advance(g,.1,{shoot:true});assert.equal(g.stats.shots,0);advance(g,.5,{shoot:true});assert.equal(g.stats.shots,1);advance(g,1,{shoot:true});assert.equal(g.stats.shots,1);
 advance(g,.2,{forward:1,sprint:true});advance(g,.05,{shoot:true});advance(g,.5);assert.equal(g.stats.shots,1);assert.equal(g.triggerQueued,false);
});
test('Enemies react after seeing a frag, leave the danger area and resume combat after its fuse',()=>{
 const g=encounter(),e=g.enemies[0],origin={x:40,y:.15,z:28};g.grenades.push({...origin,id:700,vx:0,vy:0,vz:0,fuse:2.4,bounceAt:0});
 advance(g,.12);assert.ok(e.threat);assert.notEqual(e.state,'evading');advance(g,.3);assert.equal(e.state,'evading');assert.equal(e.burst,0);assert.equal(e.aim,0);
 advance(g,1.7);assert.ok(Math.hypot(e.x-origin.x,e.z-origin.z)>7);advance(g,.9);assert.ok(e.hp>0);assert.equal(e.threat,null);assert.notEqual(e.state,'evading');
});
test('A grenade behind solid cover does not give enemies knowledge through walls',()=>{
 const g=encounter(),e=g.enemies[0];Object.assign(e,{x:-16,z:24});const b={id:701,x:-16,y:.15,z:31,vx:0,vy:0,vz:0,fuse:2.4,bounceAt:0};g.grenades.push(b);
 assert.equal(lineOfSight({...e,y:1.45},{...b,y:.27}),false);advance(g,.2);assert.equal(e.threat,undefined);assert.notEqual(e.state,'evading');
});
test('Wounded enemies cancel an incoming burst to retreat, with a finite retreat and cooldown',()=>{
 const g=encounter(),e=g.enemies[0];Object.assign(g.player,{x:0,z:22});Object.assign(e,{x:-10,z:22,hp:40,alert:1,aim:.7,burst:3,shotTimer:0,cooldown:0});
 step(g,{},.01);assert.equal(e.state,'retreating');assert.equal(e.aim,0);assert.equal(e.burst,0);assert.ok(!g.events.some(v=>v.type==='enemyShot'));const deadline=e.defendUntil,cooldown=e.retreatReadyAt;
 advance(g,3.6);assert.ok(g.time>deadline);assert.ok(g.time<cooldown);assert.notEqual(e.state,'retreating');assert.equal(e.retreatReadyAt,cooldown);
});
test('A rusher advances under an aiming squadmate while keeping the existing firing cap',()=>{
 const g=encounter(),e=g.enemies[0];e.role='rusher';const ally={...e,id:31,role:'rifleman',x:43,path:[],aim:.2,alert:1,cooldown:0};g.enemies.push(ally);step(g,{},.01);assert.equal(e.state,'pushing');assert.equal(e.burst,0);assert.ok(Math.hypot(e.vx,e.vz)>4.9);
});
test('All gun voices are distinct, finite and normalized; covered spaces use different reflections',()=>{
 const energy=a=>a.reduce((n,v,i)=>n+v*v*i,0)/a.reduce((n,v)=>n+v*v,0),clips={};
 for(const weapon of ['rifle','smg','shotgun','marksman']){const a=makeGunshot(24000,17,weapon),room=makeGunshot(24000,17,weapon,'room');clips[weapon]=a;let peak=0,change=0;for(let i=0;i<a.length;i++){assert.ok(Number.isFinite(a[i])&&Number.isFinite(room[i]));peak=Math.max(peak,Math.abs(a[i]),Math.abs(room[i]));change+=Math.abs(a[i]-room[i]);}assert.ok(peak<=.89&&peak>.8);assert.ok(change>10);}
 assert.ok(energy(clips.shotgun)>energy(clips.smg)*1.3);assert.notDeepEqual(clips.rifle,clips.marksman);
 const roofs=[{x:10,z:17,w:29,d:21,y:6.65}];assert.equal(acousticSpace({x:10,y:1.6,z:17},roofs),'room');assert.equal(acousticSpace({x:10,y:8,z:17},roofs),'open');assert.equal(acousticSpace({x:40,y:1.6,z:17},roofs),'open');
});
