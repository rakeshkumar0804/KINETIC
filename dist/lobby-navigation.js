// Story chapters live on District 09, Dry Dock, Redstone and Citadel; Substation has no chapter, so story from there starts Chapter 01.
const STORY_MAPS=['district','harbor','quarry','citadel'];
export function mapDestination(mapId,mode='frontline',daily=false,omitMode=false){
 const selected=['story','campaign','frontline'].includes(mode)?mode:'frontline';
 const query=new URLSearchParams({map:selected==='story'&&!STORY_MAPS.includes(mapId)?'district':mapId});
 if(!omitMode)query.set('mode',selected);
 if(daily&&selected==='frontline')query.set('challenge','daily');
 return '?'+query.toString();
}

const TRAINING_MAPS=['district','harbor','quarry','citadel','substation'];
export function trainingDestination(kind='range',returnMap='district'){
 const target=kind==='combat'?'combat':'training',back=TRAINING_MAPS.includes(returnMap)?returnMap:'district';
 return `?map=${target}&return=${encodeURIComponent(back)}`;
}
