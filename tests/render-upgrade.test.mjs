import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../dist/vendor/three.module.js';
import {AdaptiveResolution,ShadowBudget,batchMeshSiblings,buildLocalLighting} from '../dist/render-budget.js';
import {buildWeaponModels} from '../dist/weapons-view.js';
import {buildBallistics} from '../dist/ballistics-view.js';
import {buildLevel} from '../dist/level.js';
import {createGame,step,shoot,eye,findPath,nearbySupply} from '../dist/engine.js';

// Geometry/resource checks use an inert 2D texture source, not a WebGL renderer.
const context=new Proxy({createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}}),measureText:t=>({width:t.length*7})},{get:(o,k)=>o[k]||(()=>{})});
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>context})};
const advance=(g,s,input={})=>{for(let t=0;t<s-1e-7;t+=1/120)step(g,input,1/120);};

test('Adaptive resolution reacts to sustained load, recovers slowly, and ignores pauses or isolated stalls',()=>{
 const r=new AdaptiveResolution();for(let i=0;i<240;i++)r.sample(16.67);assert.equal(r.scale,1);
 r.sample(2400);r.sample(40,false);assert.equal(r.scale,1);
 for(let i=0;i<150;i++)r.sample(30);assert.ok(r.scale<1&&r.scale>.66);
 for(let i=0;i<1500;i++)r.sample(30);assert.equal(r.scale,.66);
 for(let i=0;i<200;i++)r.sample(12);assert.equal(r.scale,.66,'short easy views do not cause resolution oscillation');
 for(let i=0;i<600;i++)r.sample(12);assert.ok(r.scale>.66&&r.scale<1);
 r.reset();assert.equal(r.scale,1);
});
test('Cached shadows refresh at a bounded rate, stop while paused and invalidate immediately',()=>{
 const budget=new ShadowBudget();let updates=0;for(let i=0;i<120;i++)updates+=Number(budget.update(i*1000/120,10,true));assert.ok(updates>=9&&updates<=10);
 assert.equal(budget.update(3000,10,false),false);budget.invalidate();assert.equal(budget.update(3001,10,false),true);assert.equal(budget.update(3002,10,false),false);assert.equal(budget.update(4000,0,true),false);
});
test('Mesh batching preserves geometry, UVs and animated children',()=>{
 const parent=new THREE.Group(),material=new THREE.MeshStandardMaterial(),geometry=new THREE.BoxGeometry(1,1,1);
 for(let i=0;i<6;i++){const o=new THREE.Mesh(geometry,material);o.position.set(i*.5,i*.1,-i);o.rotation.y=i*.2;parent.add(o);}
 const moving=parent.children[0],before=new THREE.Box3().setFromObject(parent);const removed=batchMeshSiblings(THREE,parent,new Set([moving]));
 assert.equal(removed,4);assert.equal(moving.parent,parent);const after=new THREE.Box3().setFromObject(parent);assert.ok(before.min.distanceTo(after.min)<1e-6&&before.max.distanceTo(after.max)<1e-6);
 const merged=parent.children.find(o=>o!==moving);assert.equal(merged.geometry.attributes.position.count,5*36);assert.equal(merged.geometry.attributes.uv.count,5*36);
});
test('All detailed first-person weapons stay below 25 normal mesh draws and keep reload/bolt parts attached',()=>{
 const camera=new THREE.PerspectiveCamera(),models=buildWeaponModels({THREE,camera,muzzleMat:new THREE.MeshBasicMaterial({transparent:true})});let shared=null;
 const expected={rifle:8772,smg:8068,shotgun:7756,marksman:10708,lmg:8772,sidearm:6056};
 for(const[id,m]of models){m.setExtended(true);m.root.visible=true;let count=0,triangles=0;m.root.traverseVisible(o=>{if(o.isMesh){count++;triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;}});
  assert.ok(count<=25,id+': '+count);assert.equal(triangles,expected[id],'batching retains the original model surface');
  m.animateBolt(1);assert.ok(m.bolt.parent);assert.ok(m.bolt.position.z>-.1);m.animateReload({reload:1,reloadShells:2,shellTimer:.2},{shellTime:.45},.4);assert.ok(m.magazine.parent&&m.handguard.parent);
  shared??=m.light;assert.equal(m.light,shared);m.root.visible=false;
 }
 let lights=0;camera.traverse(o=>{if(o.isPointLight)lights++;});assert.equal(lights,1);
});
test('Gunfire pools remain fixed during sustained buckshot, impacts, casings and cleanup',()=>{
 const scene=new THREE.Scene(),view=buildBallistics({THREE,scene,floorHeight:()=>0}),origin=new THREE.Vector3(1,1,1),orientation=new THREE.Quaternion();
 const resources=()=>{const result=[];scene.traverse(o=>{if(o.isMesh||o.isLine)result.push([o.uuid,o.geometry.uuid,o.material.uuid]);});return result;};const initial=resources();assert.equal(initial.length,6);
 for(let shot=0;shot<240;shot++){for(let pellet=0;pellet<8;pellet++){view.tracer(origin,{x:pellet,y:1,z:-10});view.impact({distance:10,point:{x:pellet,y:1,z:-10},normal:{x:0,y:0,z:1},material:pellet%2?'metal':'concrete'},true);}view.burst(origin,'#ffd09b',12);view.eject(origin,orientation,shot%3?'rifle':'shotgun');view.update(.02);}
 assert.deepEqual(resources(),initial);scene.traverse(o=>{if(o.isInstancedMesh)assert.ok(o.instanceMatrix.array.every(Number.isFinite));});
 view.clear();assert.deepEqual(resources(),initial);view.dispose();assert.equal(scene.children.length,0);
});
test('Map construction cannot absorb pooled combat geometry and uses only two stable local lights',()=>{
 const scene=new THREE.Scene(),view=buildBallistics({THREE,scene,floorHeight:()=>0}),pool=scene.getObjectByName('combat-effects'),children=[...pool.children],materials={},rotors=[];
 const mat=(name,color)=>materials[name]=new THREE.MeshStandardMaterial({color});for(const name of ['steel','dark','edge','wall','floor','light','lime','orange','red','teal','pale','black'])mat(name,'#889999');
 const geometry=new THREE.BoxGeometry(1,1,1);
 const box=(x,y,z,w,h,d,m=materials.steel,parent=scene)=>{const o=new THREE.Mesh(geometry,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=o.receiveShadow=true;parent.add(o);return o;};
 const cylinder=(x,y,z,r,h,m=materials.steel,parent=scene,segments=20)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,segments),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o;};
 const ring=(x,y,z,r,t,m,parent=scene)=>{const o=new THREE.Mesh(new THREE.TorusGeometry(r,t,8,40),m);o.position.set(x,y,z);parent.add(o);return o;};
 const label=(text,x,y,z,w=4,h=.65)=>{const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({transparent:true}));o.position.set(x,y,z);scene.add(o);return o;};
 buildLevel({THREE,scene,box,cylinder,ring,label,mat,materials,rotors,hazardMat:new THREE.MeshStandardMaterial()});assert.deepEqual(pool.children,children);assert.ok(children.every(c=>c.parent===pool));
 const authored=[];scene.traverse(o=>{if(o.isPointLight)authored.push(o);});assert.ok(authored.length>2);const lighting=buildLocalLighting(THREE,scene,authored);assert.equal(lighting.lightCount,2);
 const lights=[];scene.traverse(o=>{if(o.isPointLight)lights.push(o);});
 for(const p of [new THREE.Vector3(0,1,40),new THREE.Vector3(-34,2,-23),new THREE.Vector3(40,3,-35)])lighting.update(p,.2,Math.random()+10);
 assert.ok(lights.every(l=>l.parent===scene&&Number.isFinite(l.intensity)));assert.equal(lights.length,2);view.dispose();
});
test('The cargo overlook has two climbable approaches and an accessible cache',()=>{
 for(const start of [{x:-43,z:52,yaw:0},{x:-25,z:39,yaw:Math.PI/2}]){const g=createGame({practice:true});Object.assign(g.player,start,{y:0});advance(g,2.1,{forward:1});assert.ok(g.player.y>=2.19);advance(g,2.4,{forward:-1});assert.ok(g.player.y<.03);}
 const g=createGame({practice:true}),route=findPath(g.player,{x:-44,z:39});let i=0;
 for(let n=0;n<60*90&&i<route.length;n++){const p=route[i],dx=p.x-g.player.x,dz=p.z-g.player.z;if(Math.hypot(dx,dz)<.15){i++;continue;}g.player.yaw=Math.atan2(-dx,-dz);step(g,{forward:1},1/60);}
 assert.equal(i,route.length);assert.equal(nearbySupply(g)?.id,'overlook');assert.ok(Math.abs(g.player.y-2.2)<.03);
});
test('Upgraded weapons keep their distinct body-hit requirements and marksman armour advantage',()=>{
 function damage(weapon,role='rifleman'){const g=createGame({practice:true,weapon});Object.assign(g.player,{x:40,z:45});g.enemies=[{id:1,x:40,y:0,z:35,yaw:0,eye:1.62,hp:1000,maxHp:1000,role,state:'patrol'}];const o=eye(g.player);g.player.pitch=Math.atan2(1-o.y,10);shoot(g,{perfect:true});return 1000-g.enemies[0].hp;}
 assert.equal(damage('rifle'),36);assert.equal(Math.ceil(100/damage('rifle')),3);assert.equal(damage('smg'),26);assert.equal(Math.ceil(100/damage('smg')),4);
 assert.equal(damage('shotgun'),160);assert.equal(damage('marksman'),78);assert.ok(damage('marksman','heavy')>84&&damage('marksman','heavy')<85);
});
