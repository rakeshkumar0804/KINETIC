const t=(kind,label,x,z,seconds=3,y=0)=>({kind,label,x,z,y,seconds,radius:kind==='hold'?5:2.5});
const m=(id,name,area,target,cap,spawn,focus,tasks,extraction)=>({id,name,area,target,cap,threat:5,spawn,focus,tasks,extraction,brief:'A new counterattack has reopened this sector. Complete the field tasks and reach extraction.',intel:'Full mixed squads. Use the alternate routes, supplies and high ground.'});
export const CAMPAIGN_EXPANSION={
 district:[
  m('second-shift','Second shift','Cargo overlook → Relay',20,8,{x:0,z:46,yaw:0},{x:0,z:-8},[t('intel','Recover the overlook dispatch',-44,39,3,2.2),t('sabotage','Disable the backup relay',0,-7)],{x:35,z:-10,y:2.8,label:'Service deck extraction'}),
  m('counterpush','Counterpush','Warehouse → Foundry',24,9,{x:41,z:-43,yaw:Math.PI},{x:-34,z:-10},[t('hold','Defend the foundry approach',-34,-10,16),t('intel','Recover the pump access codes',24,-16)],{x:0,z:46,label:'Deployment extraction'}),
  m('last-signal','Last signal','Entire district',30,10,{x:-40,z:6,yaw:0},{x:0,z:-24},[t('intel','Recover the depot archive',33,-38),t('sabotage','Cut the furnace backup feed',-28,-20),t('hold','Transmit the final signal',0,-42,18,3.6)],{x:0,z:46,label:'South extraction'})
 ],
 harbor:[
  m('black-tide','Black tide','West gate → Control',20,8,{x:-52,z:22,yaw:0},{x:20,z:-24},[t('hold','Defend the dock transmitter',20,-24,16,3.2),t('intel','Recover the harbour orders',50,-11)],{x:9,z:23,label:'Warehouse extraction'}),
  m('warehouse-siege','Warehouse siege','East pier → Cargo cut',24,9,{x:51,z:25,yaw:0},{x:9,z:23},[t('hold','Repel the warehouse assault',9,23,18),t('sabotage','Disable the cargo backup network',-43,-13)],{x:-52,z:24,label:'Gatehouse pickup'}),
  m('port-blackout','Port blackout','Entire port',30,10,{x:4,z:-25,yaw:-Math.PI/2},{x:20,z:0},[t('intel','Recover the control archive',50,-11),t('sabotage','Disable warehouse power',9,23),t('hold','Secure the dock clearance',20,-24,18,3.2)],{x:-52,z:24,label:'West gate extraction'})
 ],
 quarry:[
  m('crusher-lookout','Crusher lookout','New crusher deck → Cave',20,8,{x:40,z:22,yaw:0},{x:40,z:-20},[t('intel','Recover crusher lookout data',51,2,3,2.4),t('hold','Defend the cave archive',40,-35,16)],{x:26,z:27,label:'Stone arch pickup'}),
  m('mesa-assault','Mesa assault','High mesa → Cave station',24,9,{x:-49,z:45,yaw:0},{x:-38,z:-23},[t('sabotage','Cut the mesa backup signal',-38,-23,3,5.4),t('intel','Recover the cave access keys',41,-25)],{x:53,z:-43,label:'Drill camp extraction'}),
  m('dustfall','Dustfall','Entire canyon',30,10,{x:-7,z:-51,yaw:Math.PI},{x:26,z:20},[t('sabotage','Shut down the crusher',39,7),t('hold','Secure the canyon crossing',26,27,18),t('intel','Retrieve the mesa archive',-38,-23,3,5.4)],{x:-49,z:45,label:'Base camp extraction'})
 ]
};
