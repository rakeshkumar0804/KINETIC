// A readable combat landmark, built around the same solid bounds as the simulation.
import {COVER as G_COVER} from './world.js?v=31.6';
export function buildFoundry({THREE,scene,box,cylinder,ring,label,mat,materials,hazardMat,cover=G_COVER}){
 const furnace=cover.find(c=>c.kind==='furnace'),{x,z,w,d,h}=furnace;
 mat('firebrick','#80624d',.04,.96);mat('furnaceSteel','#353c3e',.3,.65);mat('furnaceGlow','#ff9c43',.05,.7,'#ff741e',3.2);mat('servicePaint','#3f777c',.12,.8);
 box(x,h/2,z,w,h,d,materials.firebrick);
 // Armoured corners and recessed furnace doors stay inside the collision footprint.
 for(const xx of [x-w/2+.13,x+w/2-.13])box(xx,h/2,z,.26,h,d,materials.furnaceSteel);
 for(const y of [.16,2.8,3.1])box(x,y,z,w,.15,d+.02,materials.furnaceSteel);
 for(const zz of [z-d/2-.012,z+d/2+.012]){
  box(x,1.35,zz,2.8,1.9,.055,materials.furnaceSteel);
  for(let i=0;i<5;i++)box(x-1.06+i*.53,1.35,zz+Math.sign(zz-z)*.03,.32,1.25,.02,materials.furnaceGlow);
  for(const y of [.78,1.35,1.92])box(x,y,zz+Math.sign(zz-z)*.05,2.9,.08,.05,materials.dark);
  for(const xx of [x-1.6,x+1.6]){box(xx,1.6,zz,.11,1.65,.12,materials.edge);for(const y of [.55,2.5])box(xx,y,zz,.15,.15,.08,materials.edge);}
 }
 box(x,3.3,z,5.2,.18,4.3,materials.dark);
 for(const xx of [x-1.3,x+1.3]){const duct=cylinder(xx,4.1,z,.43,1.5,materials.furnaceSteel);for(const y of [3.5,4.55])ring(xx,y,z,.45,.055,materials.edge).rotation.x=Math.PI/2;}
 box(x,4.9,z,4.4,.3,1.5,materials.furnaceSteel);cylinder(x,5.7,z,.65,1.4,materials.furnaceSteel);
 const warm=new THREE.PointLight('#ff7d30',30,13,2);warm.position.set(x,3.5,z+2.8);scene.add(warm);
 const cold=new THREE.PointLight('#8fdbe2',16,10,2);cold.position.set(-40.1,5.4,-28);scene.add(cold);
 // Broken skylight: the open centre admits light; beams stay above fighting height.
 for(const xx of [-42.7,-25.3])box(xx,6.1,-23,.22,.3,21,materials.edge);
 for(const zz of [-31,-25,-19,-13]){box(-34,6.25,zz,18,.28,.22,materials.furnaceSteel);for(const xx of [-40,-28])box(xx,6.03,zz,2.1,.11,.45,materials.light);}
 box(-33,5.7,-28.5,8,.25,.7,materials.orange);box(-33,5.3,-28.5,1.5,.65,1.2,materials.yellow);cylinder(-33,4.3,-28.5,.035,1.4,materials.dark);ring(-33,3.55,-28.5,.27,.055,materials.edge);
 // A service balcony overlooks both lanes; its concrete base and ramp are solid.
 box(-40.2,2.415,-28.7,3.5,.025,7.3,materials.furnaceSteel);
 for(let zz=-32;zz<-25;zz+=.38)box(-40.2,2.438,zz,3.35,.016,.025,materials.edge);
 box(-40.2,5.65,-30,3.1,.1,.45,materials.light);
 label('SERVICE / SUPPLIES',-40.2,4.55,-32.05,3.2,.5,'#d6f1e7','#244e53',66);
 label('RAMP',-40.2,.04,-16,3,.55,'#e1c397',null,96).rotation.x=-Math.PI/2;
 label('FURNACE 03',x,2.75,z+2.05,2.6,.35,'#f5cda2','#353735',80);
 label('NORTH EXIT',-34,4.8,-33.17,4.7,.6,'#d6ebe8','#31575b',83);
 label('FOUNDRY / REAR ACCESS',-34,4.8,-33.87,5.8,.65,'#e6d6bd','#404342',76).rotation.y=Math.PI;
 // Floor bays mark useful lanes and keep the furnace footprint legible.
 for(const xx of [-37.7,-29.5])box(xx,.035,-24,.10,.018,16,materials.yellow);
 for(let zz=-30;zz<-17;zz+=1.6){box(-36.5,.04,zz,.55,.015,.15,materials.yellow);box(-28.3,.04,zz,.55,.015,.15,materials.yellow);}
 for(const zz of [-26,-20.8])box(x,.045,zz,5.6,.018,.35,hazardMat);
 label('HOT ZONE',x,.06,-20.4,3.4,.5,'#dfb782',null,96).rotation.x=-Math.PI/2;
 // Wall-mounted cabinets, pipe runs and cable trays add scale around the routes.
 for(const zz of [-16,-29]){
  box(-42.64,1.6,zz,.14,1.5,1.1,materials.servicePaint);box(-42.55,1.6,zz,.05,.85,.7,materials.dark);
  const conduit=cylinder(-42.5,4.7,zz,.10,2.8,materials.orange);conduit.rotation.x=Math.PI/2;
 }
 for(const y of [4.6,5]){const pipe=cylinder(-25.55,y,-24,.12,15,materials.edge);pipe.rotation.x=Math.PI/2;}
 const valve=ring(-25.72,4.6,-23.4,.3,.04,materials.orange);valve.rotation.y=Math.PI/2;
 for(const zz of [-19,-28])box(-25.8,4.6,zz,.6,.07,.16,materials.dark);
 // Welded plating on low cover maintains the exact movement/ballistic bounds.
 box(-27.4,.85,-16.98,2.35,.25,.025,hazardMat);box(-28,.9,-28.23,2.65,.25,.02,materials.servicePaint);
}
