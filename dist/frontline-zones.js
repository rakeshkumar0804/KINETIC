const z=(label,x,z,y=0,radius=5)=>({label,x,z,y,radius,kind:'hold',seconds:15,stage:'field'});
export const FRONTLINE_ZONES={
 district:[z('Relay junction',0,-1),z('Cargo approach',-18,20),z('Foundry hall',-34,-10),z('Pump yard',22,10),z('North dock',0,-42,3.6),z('Cargo overlook',-42,39,2.2,3)],
 harbor:[z('Container cut',-43,-13),z('Warehouse',9,23,0,4),z('Dry dock',20,-24,3.2),z('East pier',51,18),z('Control room',50,-11,0,3),z('West crossing',-23,24)],
 quarry:[z('Base camp',-49,45),z('Stone arch',26,27),z('Crusher yard',39,7),z('Cave station',40,-35,0,4),z('High mesa',-38,-23,5.4),z('Crusher lookout',51,2,2.4,3)],
 citadel:[z('Parade ground',0,20),z('Barracks',-40,22,0,4),z('Motor pool',43,18,0,4),z('Fort court',-9,-16,3,4),z('Upper fort',10,-29,3,4),z('Relay deck',44,-31,1.8,4)],
 substation:[z('South gate',0,38),z('West conduit',-36,0),z('Transformer deck',0,0,2.4,4.5),z('East turbine',36,0),z('North switchyard',0,-36),z('Deck south ramp',0,18)]
};
