// Enemy identities, weapons and readable firing rhythms. Health tuning stays in
// the simulation; a different gun never bypasses the shared attacker limit.
export const ENEMY_PROFILES=Object.freeze({
 rifleman:Object.freeze({name:'VANGUARD',weapon:'rifle',gun:'K-30',damage:4,burst:4,interval:.12,windup:.55,recovery:.85,magazine:24,reload:2.25,accuracy:.85,falloff:18,range:58,preferred:14,muzzle:.76,jacket:'#9b5140',trousers:'#41494b',armour:'#303c40',accent:'#d5a16f'}),
 rusher:Object.freeze({name:'FLANKER',weapon:'smg',gun:'V-9',damage:3,burst:6,interval:.085,windup:.45,recovery:.7,magazine:24,reload:1.85,accuracy:1.3,falloff:12,range:46,preferred:9,muzzle:.66,jacket:'#3c797b',trousers:'#303e47',armour:'#27383c',accent:'#e5b284'}),
 marksman:Object.freeze({name:'OVERWATCH',weapon:'marksman',gun:'M-14',damage:10,burst:1,interval:.7,windup:.9,recovery:1.45,magazine:6,reload:2.55,accuracy:.4,falloff:45,range:76,preferred:29,muzzle:1.02,jacket:'#727978',trousers:'#414b52',armour:'#303e48',accent:'#bcb393'}),
 heavy:Object.freeze({name:'BULWARK',weapon:'lmg',gun:'M-60',damage:5,burst:6,interval:.14,windup:.68,recovery:1,magazine:30,reload:3.0,accuracy:1.05,falloff:24,range:60,preferred:19,muzzle:.9,jacket:'#67715b',trousers:'#454a3c',armour:'#353d35',accent:'#d8a66e'}),
 grenadier:Object.freeze({name:'SAPPER',weapon:'rifle',gun:'K-30',damage:4,burst:3,interval:.13,windup:.62,recovery:.95,magazine:20,reload:2.4,accuracy:.95,falloff:18,range:54,preferred:17,muzzle:.76,jacket:'#7c5c3e',trousers:'#3a403d',armour:'#2e3430',accent:'#e8965a',grenadeCooldown:12}),
 breacher:Object.freeze({name:'BREACHER',weapon:'shotgun',gun:'B-8',damage:4,burst:2,interval:.48,windup:.52,recovery:.95,magazine:6,reload:2.6,accuracy:1.35,falloff:11,range:32,preferred:7,muzzle:.74,jacket:'#6f3838',trousers:'#3a3b3f',armour:'#2b292d',accent:'#e88c5d'}),
 juggernaut:Object.freeze({name:'JUGGERNAUT',weapon:'lmg',gun:'M-60',damage:7,burst:8,interval:.12,windup:.72,recovery:.9,magazine:48,reload:3.1,accuracy:.95,falloff:28,range:64,preferred:16,muzzle:.96,jacket:'#2f2933',trousers:'#232026',armour:'#1c1920',accent:'#f0b85a'})
});
export const enemyProfile=role=>ENEMY_PROFILES[role]||ENEMY_PROFILES.rifleman;
