import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step} from '../dist/engine.js';

test('fixed-step firing follows the supplied TPP target instead of body yaw',()=>{
 const game=createGame({practice:true,seed:0x1234,weapon:'rifle'});
 step(game,{shoot:true,aimDirection:{yaw:-Math.PI/2,pitch:0}},1/60);
 const shot=game.events.findLast(e=>e.type==='shot');assert(shot,'expected a shot event');
 const point=shot.points[0],origin=shot.origin,dx=point.x-origin.x,dz=point.z-origin.z;
 assert(dx>0.5,'targeted shot should travel along positive X');
 assert(Math.abs(dz)<Math.max(1,dx*.08),'shot should not continue along the old forward (-Z) direction');
});
