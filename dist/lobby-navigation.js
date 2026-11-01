// Other map choices must always lead to a playable mode; story currently uses District 09.
export function mapDestination(mapId,mode='frontline',daily=false){
 const selected=mode==='story'&&mapId!=='district'?'frontline':['story','campaign','frontline'].includes(mode)?mode:'frontline';
 const query=new URLSearchParams({map:mapId,mode:selected});
 if(daily&&selected==='frontline')query.set('challenge','daily');
 return '?'+query.toString();
}

const TRAINING_MAPS=['district','harbor','quarry','citadel'];
export function trainingDestination(kind='range',returnMap='district'){
 const target=kind==='combat'?'combat':'training',back=TRAINING_MAPS.includes(returnMap)?returnMap:'district';
 return `?map=${target}&return=${encodeURIComponent(back)}`;
}
