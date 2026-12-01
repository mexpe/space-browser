export type Polygon = number[][][];
export type Feature = {type:'Feature'; properties:{kind:'building'|'road'|'water';height:number;bridge:boolean}; geometry:{type:'Polygon';coordinates:Polygon}|{type:'MultiPolygon';coordinates:Polygon[]}};
export interface Geography {type:'FeatureCollection';metadata:{extent:number;counts:Record<string,number>};features:Feature[]}
export async function loadGeography():Promise<Geography> {
 const response=await fetch(`${import.meta.env.BASE_URL}data/jordaan.json`);
 if(!response.ok)throw new Error(`Local geography: ${response.status}`);
 return response.json();
}
