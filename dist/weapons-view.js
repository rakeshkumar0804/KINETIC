import {batchMeshSiblings} from './render-budget.js?v=31.6';
// Detailed weapon models share sight and reload anchors with the simulation view.
export function buildWeaponModels({THREE,camera,muzzleMat,displayOnly=false}){
 const models=new Map(),geometries=new Map();
 const sharedLight=new THREE.PointLight('#ffd297',0,4,2);sharedLight.name='weapon-muzzle-light';camera.add(sharedLight);
 const material=(color,metalness,roughness)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
 const steel=material('#51585a',.40,.40),edge=material('#889093',.55,.32),black=material('#20282c',.24,.58),polymer=material('#292e2b',.06,.88),rubber=material('#101615',.02,.96),tan=material('#796f53',.27,.58),wood=material('#343d39',.12,.8),glove=material('#4c5145',.02,.95),sleeve=material('#1e2422',.02,.95);
 const finishCanvas=document.createElement('canvas');finishCanvas.width=finishCanvas.height=256;const finishCtx=finishCanvas.getContext('2d');finishCtx.fillStyle='#d5d5d5';finishCtx.fillRect(0,0,256,256);
 let finishSeed=27;for(let i=0;i<2600;i++){finishSeed=(finishSeed*16807)%2147483647;const x=finishSeed%256;finishSeed=(finishSeed*16807)%2147483647;finishCtx.fillStyle=i%3?'#ffffff14':'#24242422';finishCtx.fillRect(x,finishSeed%256,i%37===0?8:1,1);}
 const finishMap=new THREE.CanvasTexture(finishCanvas);finishMap.colorSpace=THREE.SRGBColorSpace;finishMap.wrapS=finishMap.wrapT=THREE.RepeatWrapping;finishMap.repeat.set(8,8);finishMap.anisotropy=4;for(const m of [steel,black,polymer,tan,wood])m.map=finishMap;
 const glass=new THREE.MeshPhysicalMaterial({color:'#5e9fa5',metalness:.22,roughness:.12,transparent:true,opacity:.30,depthWrite:false});
 function mesh(geometry,mat,parent,x=0,y=0,z=0){const m=new THREE.Mesh(geometry,mat);m.position.set(x,y,z);parent.add(m);return m;}
 function bevel(w,h,d,r=.009){
  r=Math.min(r,w*.2,h*.2,d*.2);const key=[w,h,d,r].join('/');if(geometries.has(key))return geometries.get(key);
  const s=new THREE.Shape(),x=-w/2+r,y=-h/2+r,a=w-2*r,b=h-2*r;s.moveTo(x,y);s.lineTo(x+a,y);s.lineTo(x+a,y+b);s.lineTo(x,y+b);s.closePath();
  const g=new THREE.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:r>0,bevelSize:r,bevelThickness:r,bevelSegments:2,steps:1,curveSegments:1});g.translate(0,0,-d/2+r);geometries.set(key,g);return g;
 }
 const part=(p,x,y,z,w,h,d,m=steel,r=.008)=>mesh(bevel(w,h,d,r),m,p,x,y,z);
 function barrel(p,x,y,z,r,length,m=steel,rt=r,segments=20){const g=new THREE.CylinderGeometry(rt,r,length,segments,1);g.rotateX(Math.PI/2);return mesh(g,m,p,x,y,z);}
 function ring(p,x,y,z,r,t,m=black){return mesh(new THREE.TorusGeometry(r,t,8,28),m,p,x,y,z);}
 // Side profiles give the stock and magazine a silhouette beyond rectangular boxes.
 function profile(points,width,mat,parent,x,y,z){const s=new THREE.Shape();points.forEach(([a,b],i)=>i?s.lineTo(a,b):s.moveTo(a,b));s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:width,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.004,bevelThickness:.004});g.rotateY(Math.PI/2);g.translate(-width/2,0,0);return mesh(g,mat,parent,x,y,z);}
 function rail(p,z0,z1,y=.102){part(p,0,y-.013,(z0+z1)/2,.075,.026,Math.abs(z1-z0),black,.003);for(let z=z0;z>z1;z-=.034)part(p,0,y+.006,z,.094,.017,.017,steel,.002);}
 function arm(p,a,b,r,mat){const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b),delta=to.clone().sub(from),o=mesh(new THREE.CylinderGeometry(r*.87,r,delta.length(),12),mat,p,...from.clone().add(to).multiplyScalar(.5).toArray());o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());return o;}
 function hand(p,x,y,z,rotation=0){const g=new THREE.Group();g.position.set(x,y,z);g.rotation.z=rotation;p.add(g);part(g,0,0,0,.09,.105,.13,glove,.025);for(let i=0;i<4;i++){part(g,-.028+i*.019,-.025,-.055,.019,.07,.055,glove,.007).rotation.x=.3;part(g,-.028+i*.019,.022,-.045,.016,.013,.035,polymer,.004);}part(g,-.052,.004,0,.032,.062,.075,glove,.012).rotation.z=-.35;return g;}
 function lettering(p,text,x,y,z){const c=document.createElement('canvas');c.width=256;c.height=64;const ctx=c.getContext('2d');ctx.fillStyle='#c4c6b9';ctx.font='18px monospace';ctx.fillText(text,5,25);ctx.font='10px monospace';ctx.fillText('SECTOR 09 / FIELD ISSUE',5,47);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const m=mesh(new THREE.PlaneGeometry(.20,.05),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}),p,x,y,z);m.rotation.y=Math.sign(x)*Math.PI/2;}
 function reflex(root){
  part(root,0,.115,-.18,.09,.028,.13,black,.005);const rim=ring(root,0,.19,-.19,.064,.009,black);rim.scale.x=.8;
  const lens=mesh(new THREE.CircleGeometry(.057,28),glass,root,0,.19,-.194);lens.scale.x=.8;
  barrel(root,.062,.15,-.18,.021,.07,black);part(root,-.055,.145,-.18,.018,.04,.08,black,.004);
  mesh(new THREE.SphereGeometry(.003,8,6),new THREE.MeshBasicMaterial({color:'#ff9d6a',depthTest:false}),root,0,.19,-.181);
 }
 for(const id of ['rifle','smg','shotgun','marksman','lmg','sidearm']){
  const smg=id==='smg',shotgun=id==='shotgun',dmr=id==='marksman',lmg=id==='lmg',sidearm=id==='sidearm',root=new THREE.Group();root.name=`weapon-${id}`;root.scale.setScalar(sidearm?.42:smg?.50:lmg?.78:dmr?.70:shotgun?.68:.66);root.visible=false;camera.add(root);
  const accent=material(smg?'#2e7f86':lmg?'#8a7a3a':sidearm?'#3fae8c':'#6f7d5a',.3,.6),finish=dmr?tan:smg?material('#2e4a4d',.35,.55):sidearm?black:lmg?material('#5a6148',.3,.65):material('#4d5f53',.42,.5),end=sidearm?-.68:smg?-.83:shotgun?-1.28:dmr?-1.38:lmg?-1.34:-1.13;
  // Beveled receiver, lower assembly and adjustable shoulder stock.
  part(root,0,.015,-.13,lmg?.145:.116,sidearm?.11:lmg?.19:dmr?.13:.15,sidearm?.34:smg?.36:.50,finish,.014);part(root,0,-.08,-.09,.105,.085,sidearm?.26:.36,black,.01);if(!sidearm)barrel(root,0,.026,.25,.037,.30,black);
  if(smg){for(const y of[.045,-.045])part(root,0,y,.30,.035,.028,.42,black,.006);part(root,0,0,.50,.045,.16,.03,rubber,.006);}
  else if(!sidearm){profile([[-.18,.055],[-.32,.06],[-.46,.03],[-.48,-.15],[-.42,-.18],[-.30,-.10],[-.21,-.10]],lmg?.12:.085,shotgun?wood:polymer,root,0,.015,0);
  part(root,0,-.045,.48,lmg?.13:.09,lmg?.20:.16,.035,rubber,.008);part(root,0,.067,.35,.10,.045,.24,dmr?tan:polymer,.008);
  for(let j=0;j<5;j++)part(root,0,-.11+j*.028,.502,.08,.006,.003,black,.001);}
  const grip=part(root,0,-.205,.035,.085,.22,.103,polymer,.016);grip.rotation.x=-.24;
  for(let j=0;j<7;j++)part(root,.043,-.14-j*.019,.033,.004,.005,.084,rubber,.001).rotation.x=-.24;
  const guard=ring(root,0,-.122,.02,.065,.007,black);guard.rotation.y=Math.PI/2;guard.scale.set(1,.7,1);part(root,0,-.13,-.016,.012,.055,.018,edge,.004).rotation.x=.35;
  // Recessed ejection port, moving bolt, charging handle, pins and selector.
  part(root,.061,.027,-.095,.005,.044,.16,rubber,.003);const bolt=part(root,.065,.027,-.10,.004,.027,.115,edge,.002);
  part(root,.075,-.003,-.24,.025,.022,.04,finish,.005);part(root,.068,.045,.075,.055,.025,.035,black,.004);
  for(const z of [-.22,.04])barrel(root,.061,-.056,z,.009,.005,edge).rotation.y=Math.PI/2;
  part(root,.062,-.086,.022,.014,.012,.052,edge,.003).rotation.x=-.5;
  lettering(root,sidearm?'P-9 / SUPP':smg?'V-9 / 9MM':shotgun?'B-8 / 12GA':dmr?'M-14 / 7.62':lmg?'M-60 / 7.62':'K-30 / 5.56',.064,-.025,.045);
  // The camera-facing side carries a machined plate, receiver seams and controls.
  part(root,-.061,.022,-.12,.007,.086,.29,finish,.006);
  part(root,-.066,.052,-.12,.004,.008,.27,edge,.002);
  for(const z of [-.235,-.015]){const pin=barrel(root,-.068,.025,z,.007,.008,black);pin.rotation.y=Math.PI/2;}
  part(root,-.064,-.063,.055,.014,.037,.063,black,.004);part(root,-.074,-.063,.055,.006,.009,.043,edge,.002).rotation.x=-.55;
  part(root,-.064,-.057,-.18,.009,.022,.052,edge,.003);part(root,-.065,-.09,-.12,.009,.018,.09,black,.003);
  lettering(root,sidearm?'P-9 / SUPP':smg?'V-9 / 9MM':shotgun?'B-8 / 12GA':dmr?'M-14 / 7.62':lmg?'M-60 / 7.62':'K-30 / 5.56',-.067,.008,-.12);
  rail(root,sidearm?.02:smg?.06:.09,sidearm?-.26:smg?-.56:-.69);
  // Octagonal handguards, recessed ventilation slots and separate barrel assembly.
  const handguard=new THREE.Group();root.add(handguard);const front=sidearm?-.32:smg?-.44:shotgun?-.65:lmg?-.66:-.58;
  if(shotgun){barrel(root,0,.016,-.70,.034,1.02,steel);barrel(root,0,-.066,-.69,.029,.91,black);part(handguard,0,-.04,front,.127,.12,.31,wood,.025);for(let j=0;j<8;j++)part(handguard,0,-.04,front+.13-j*.038,.137,.13,.009,black,.003);}
  else if(sidearm){barrel(root,0,.016,-.52,.034,.34,rubber);ring(root,0,.016,-.35,.036,.004,edge);}
  else{barrel(root,0,.007,front,lmg?.088:smg?.060:.073,smg?.26:lmg?.52:.44,finish,lmg?.088:smg?.060:.073,8);for(let j=0;j<(smg?4:7);j++)for(const sign of [-1,1]){part(root,sign*.069,.015,front+.16-j*.049,.006,.025,.033,rubber,.004);part(root,sign*.052,-.041,front+.16-j*.049,.006,.018,.028,rubber,.003).rotation.z=sign*.55;}for(const z of [front-.20,front+.18])ring(root,0,.007,z,.074,.004,edge);}
  const barrelStart=sidearm?-.36:smg?-.62:shotgun?-.83:-.82;
  barrel(root,0,.018,(barrelStart+end)/2,dmr?.023:.020,Math.abs(end-barrelStart),steel);barrel(root,0,.018,end+.09,.031,.065,black);barrel(root,0,.018,end,.034,.105,steel);
  for(let j=0;j<3;j++)for(const x of [-.033,.033])part(root,x,.018,end+.035-j*.026,.005,.028,.012,rubber,.002);
  ring(root,0,.018,end-.055,.027,.005,edge);mesh(new THREE.CircleGeometry(.022,20),rubber,root,0,.018,end-.057).rotation.y=Math.PI;
  if(!shotgun){part(root,0,.06,barrelStart-.025,.055,.06,.065,black,.006);barrel(root,0,.065,(front+barrelStart)/2,.007,Math.abs(front-barrelStart),edge);}
  // Silhouette identity: each weapon reads differently at a glance.
  if(smg){barrel(root,0,.018,end+.02,.045,.30,black);ring(root,0,.018,end-.12,.046,.006,accent);const fg=part(root,0,-.16,-.52,.07,.20,.08,accent,.012);fg.rotation.x=.18;part(root,0,.10,-.30,.05,.035,.30,accent,.008);}
  if(lmg){for(const sign of[-1,1]){const leg=part(root,sign*.09,-.20,-.78,.035,.42,.05,black,.008);leg.rotation.z=sign*.42;leg.rotation.x=-.25;}part(root,0,.17,-.18,.045,.05,.42,black,.01);part(root,0,.115,-.36,.04,.07,.05,black,.008);part(root,0,.115,0,.04,.07,.05,black,.008);barrel(root,0,.018,end+.03,.042,.22,steel);}
  if(id==='rifle'){part(root,0,-.13,-.58,.06,.14,.07,accent,.01).rotation.x=.3;part(root,.0,.105,-.62,.05,.03,.16,accent,.006);}
  if(sidearm){part(root,0,.095,.02,.07,.035,.05,black,.006);part(root,0,.10,-.30,.018,.05,.02,accent,.004);}
  // Entire magazine moves during reload, including the extension and baseplate.
  const magazine=new THREE.Group();magazine.position.set(0,-.19,-.14);root.add(magazine);const standardMag=new THREE.Group(),extendedMag=new THREE.Group();magazine.add(standardMag,extendedMag);
  function makeMagazine(parent,extended){const length=smg?(extended?.37:.29):dmr?(extended?.27:.17):lmg?(extended?.28:.23):(extended?.36:.26),depth=smg?.105:dmr?.165:lmg?.21:.145;
   profile([[depth/2,.11],[-depth/2,.11],[-depth/2-.012,-length*.55],[-depth/2-.055,-length+.08],[depth/2-.025,-length+.08],[depth/2+.012,-length*.55]],lmg?.19:.076,lmg?accent:smg?black:dmr?steel:polymer,parent,0,0,0);
   for(let j=0;j<4;j++)for(const x of [-.041,.041])part(parent,x,-.025-j*length*.19,-.012-j*.008,.004,.01,depth*.72,edge,.002);
   part(parent,0,-length+.075,.025,.087,.024,depth*.95,black,.005).rotation.x=-.13;
   if(extended)part(parent,0,-length+.06,.027,.09,.025,depth,tan,.004).rotation.x=-.13;
  }
  if(!shotgun){makeMagazine(standardMag,false);makeMagazine(extendedMag,true);}else magazine.visible=false;
  const tubeExtension=new THREE.Group();root.add(tubeExtension);if(shotgun){barrel(tubeExtension,0,-.066,-1.19,.03,.22,steel);ring(tubeExtension,0,-.066,-1.30,.028,.004,edge);}
  if(dmr){
   for(const z of [-.34,-.09]){part(root,0,.132,z,.10,.065,.07,black,.005);ring(root,0,.19,z,.052,.012,steel);}
   barrel(root,0,.19,-.22,.048,.48,black);barrel(root,0,.19,-.47,.072,.12,steel,.05);barrel(root,0,.19,.055,.063,.13,black);ring(root,0,.19,.12,.060,.010,rubber);ring(root,0,.19,-.535,.068,.007,edge);
   const lensMat=glass.clone();lensMat.opacity=.68;mesh(new THREE.CircleGeometry(.049,28),lensMat,root,0,.19,.122);
   barrel(root,0,.26,-.23,.029,.055,black).rotation.x=Math.PI/2;barrel(root,.064,.19,-.23,.027,.047,black).rotation.y=Math.PI/2;
   for(let i=0;i<8;i++){const a=i*Math.PI/4;part(root,Math.cos(a)*.03,.28,Math.sin(a)*.03-.23,.006,.015,.006,edge,.001);}
  }else if(shotgun){const rear=ring(root,0,.19,.065,.035,.008,black);part(root,0,.16,end+.12,.04,.06,.04,black,.004);mesh(new THREE.SphereGeometry(.009,8,6),new THREE.MeshBasicMaterial({color:'#c8ee9c'}),root,0,.195,end+.12);part(root,-.078,-.01,-.13,.033,.12,.29,black,.008);const shellFinish=material('#a64a36',.12,.7);for(let i=0;i<5;i++){const shell=barrel(root,-.10,-.01,-.24+i*.052,.018,.095,shellFinish);shell.rotation.x=-Math.PI/2;const cap=barrel(root,-.10,-.064,-.24+i*.052,.019,.014,tan);cap.rotation.x=-Math.PI/2;}}else if(sidearm){/* iron sights added with identity parts */}else reflex(root);
  // The support hand leaves the fore-end to change magazines or insert shells.
  const triggerHand=hand(root,.036,-.22,.055,-.10),supportHand=hand(handguard,-.052,-.10,front+.02,.55),triggerArm=arm(root,[.06,-.28,.11],[.12,-.48,.49],.048,sleeve),supportArm=arm(root,[-.095,-.14,front+.08],[-.25,-.39,-.01],.044,sleeve),wrist=part(root,.06,-.29,.12,.10,.04,.08,black,.008);wrist.rotation.x=.25;
  if(displayOnly||sidearm)for(const o of [supportHand,supportArm])o.visible=false;
  if(displayOnly)for(const o of [triggerHand,triggerArm,wrist])o.visible=false;
  const reloadHand=new THREE.Group();root.add(reloadHand);hand(reloadHand,0,0,0,.4);const heldShell=barrel(reloadHand,.018,.04,-.055,.018,.065,tan);heldShell.visible=false;
  const reloadArm=arm(root,[-.12,-.3,-.15],[-.25,-.50,.16],.044,sleeve),handStart=new THREE.Vector3(),elbow=new THREE.Vector3(-.25,-.52,.16),armDelta=new THREE.Vector3(),armUp=new THREE.Vector3(0,1,0);reloadHand.visible=reloadArm.visible=false;
  const eject=new THREE.Group();eject.position.set(.085,.04,-.1);root.add(eject);
  const muzzle=new THREE.Group();muzzle.position.set(0,.018,end-.08);root.add(muzzle);muzzle.visible=false;const flash=mesh(new THREE.ConeGeometry(shotgun?.13:.075,shotgun?.37:.24,7),muzzleMat,muzzle,0,0,-.1);flash.rotation.x=-Math.PI/2;
  const light=sharedLight;
  models.set(id,{root,magazine,muzzle,flash,light,handguard,bolt,eject,
   setExtended(value){standardMag.visible=!value;extendedMag.visible=value;tubeExtension.visible=shotgun&&value;},
   animateBolt(amount){bolt.position.z=-.10+amount*.065;},
   animateReload(p,w,t){
    const loading=p.reload>0;supportHand.visible=supportArm.visible=!loading&&!sidearm;reloadHand.visible=reloadArm.visible=loading;magazine.position.set(0,-.19,-.14);magazine.rotation.set(0,0,0);heldShell.visible=false;
    if(!loading)return;
    if(shotgun){const cycle=p.reloadShells>0?Math.max(0,Math.min(1,1-p.shellTimer/w.shellTime)):1,reach=Math.sin(cycle*Math.PI);reloadHand.position.set(-.11+reach*.09,-.34+reach*.17,-.10-reach*.055);reloadHand.rotation.set(-.3,0,.35);heldShell.visible=p.reloadShells>0&&cycle>.06&&cycle<.9;}
    else{const drop=t>.13&&t<.66?Math.sin((t-.13)/.53*Math.PI):0;magazine.position.y=-.19-drop*.36;magazine.rotation.x=-drop*.18;reloadHand.position.set(-.035,magazine.position.y-.14,-.11);reloadHand.rotation.set(0,0,.35);if(t>.78){const reach=Math.sin((t-.78)/.22*Math.PI);reloadHand.position.set(-.10,.03-reach*.03,.03);bolt.position.z=-.10+reach*.06;}}
    handStart.copy(reloadHand.position);armDelta.copy(elbow).sub(handStart);reloadArm.position.copy(handStart).add(elbow).multiplyScalar(.5);reloadArm.scale.y=armDelta.length()/Math.hypot(.13,.20,.31);reloadArm.quaternion.setFromUnitVectors(armUp,armDelta.normalize());
   }
  });
  const moving=new Set([bolt,supportArm,reloadArm,heldShell]);
  const parents=[];root.traverse(o=>{if(o.children.length)parents.push(o);});
  for(const parent of parents.reverse())batchMeshSiblings(THREE,parent,moving);
 }
 return models;
}
