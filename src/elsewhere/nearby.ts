import type {Place, PlaceId} from './model';

export type Coordinates = {latitude:number; longitude:number};
export const STANFORD:Coordinates = {latitude:37.4247,longitude:-122.1693};
type PhotoReference = {commons?:string;wikidata?:string};
export type VenueEntry = [PlaceId, Place, PhotoReference?];
export type Weather = {
 temperature:number;
 condition:string;
 rainNextHour:boolean;
 goodForOutdoors:boolean;
};
export interface LocalStorage {
 read(key:string):Promise<string|null>;
 write(key:string,value:string):Promise<void>;
}

type OsmElement = {
 type:'node'|'way'|'relation';
 id:number;
 lat?:number;
 lon?:number;
 center?:{lat:number;lon:number};
 tags?:Record<string,string>;
};
const providers = [
 'https://overpass-api.de/api/interpreter',
 'https://overpass.private.coffee/api/interpreter',
];
const groups = [
 {tag:'amenity',pattern:'cafe|restaurant|food_court|ice_cream',label:'Food & drink'},
 {tag:'tourism',pattern:'museum|gallery|zoo|aquarium|attraction',label:'Arts & culture'},
 {tag:'leisure',pattern:'park|garden|nature_reserve|miniature_golf|sports_centre',label:'Outdoors & activities'},
 {tag:'amenity',pattern:'arts_centre|theatre|cinema|library|community_centre',label:'Arts & culture'},
 {tag:'shop',pattern:'books',label:'Bookstore'},
];
const venueTtl = 6 * 60 * 60 * 1000;
const weatherTtl = 15 * 60 * 1000;

function walkingMinutes(from:Coordinates,to:Coordinates){
 const radians = Math.PI / 180;
 const lat = (to.latitude-from.latitude)*radians;
 const lon = (to.longitude-from.longitude)*radians;
 const h = Math.sin(lat/2)**2+Math.cos(from.latitude*radians)*Math.cos(to.latitude*radians)*Math.sin(lon/2)**2;
 const meters = 12742000*Math.asin(Math.min(1,Math.sqrt(h)));
 return Math.max(1,Math.ceil(meters*1.25/80));
}

function osmPlace(element:OsmElement,origin:Coordinates):VenueEntry|null{
 const tags = element.tags;
 const name = tags?.name?.trim();
 const latitude = element.lat ?? element.center?.lat;
 const longitude = element.lon ?? element.center?.lon;
 if(!tags||!name||typeof latitude!=='number'||typeof longitude!=='number'||!Number.isFinite(latitude)||!Number.isFinite(longitude))return null;
 if(Math.abs(latitude)>90||Math.abs(longitude)>180)return null;
 const coordinates = {latitude,longitude};
 const group = groups.find(group=>new RegExp('^(?:'+group.pattern+')$').test(tags[group.tag]??''));
 if(!group)return null;
 const food = group.label==='Food & drink';
 const outdoor = /^(park|garden|nature_reserve|miniature_golf)$/.test(tags.leisure??'');
 const bookstore = group.label==='Bookstore';
 const interests = food ? (tags.amenity==='cafe'?['Cafés','Food']:['Food'])
  : outdoor ? ['Outdoors','Wellness'] : bookstore ? ['Art'] : group.label==='Arts & culture'?['Art','Events']:['Wellness','Events'];
 const street = [tags['addr:housenumber'],tags['addr:street']||tags['addr:place']].filter(Boolean).join(' ');
 const address = tags['addr:full']||[street,tags['addr:city'],tags['addr:state']].filter(Boolean).join(', ');
 const label = food ? (tags.amenity==='cafe'?'Café':tags.amenity==='restaurant'?'Restaurant':group.label)
  : tags.tourism==='museum'?'Museum':tags.leisure==='park'?'Park':tags.leisure==='garden'?'Garden':group.label;
 return [`osm:${element.type}:${element.id}`,{
  name,coordinates,address,mins:walkingMinutes(origin,coordinates),
  price:!food&&tags.fee==='no'?'Free':null,tag:label,cat:food?'food':bookstore?'other':'act',
  dur:outdoor||food||bookstore?'About 30 min':'About 45 min',environment:outdoor?'outdoor':tags.leisure==='sports_centre'?'unknown':'indoor',
  interests,hours:tags.opening_hours,access:tags.wheelchair,
 }, {
  commons:/^File:[^|]+$/i.test(tags.wikimedia_commons??'')?tags.wikimedia_commons.slice(5):undefined,
  wikidata:/^Q[1-9][0-9]*$/.test(tags.wikidata??'')?tags.wikidata:undefined,
 }];
}

export function parseVenues(elements:OsmElement[],origin:Coordinates):VenueEntry[]{
 const entries = elements.map(item=>osmPlace(item,origin)).filter((entry):entry is VenueEntry=>entry!==null);
 entries.sort((a,b)=>a[1].mins-b[1].mins);
 const unique:VenueEntry[]=[];
 for(const entry of entries){
  const place=entry[1];
  if(unique.some(([,other])=>other.name.toLowerCase()===place.name.toLowerCase()&&walkingMinutes(other.coordinates,place.coordinates)<=2))continue;
  unique.push(entry);
 }
 return unique.slice(0,60);
}

async function requestJson(url:string,init?:RequestInit){
 const controller = new AbortController();
 const timeout = setTimeout(()=>controller.abort(),13000);
 try{
  const response = await fetch(url,{...init,signal:controller.signal});
  if(!response.ok)throw new Error(`HTTP ${response.status}`);
  return await response.json();
 }finally{
  clearTimeout(timeout);
 }
}

type Cached<T> = {value:T;at:number};
const memory = new Map<string,Cached<unknown>>();
const requests = new Map<string,Promise<unknown>>();

async function cached<T>(key:string,ttl:number,storage:LocalStorage|undefined,fetchValue:()=>Promise<T>,allowStale:boolean){
 let record = memory.get(key) as Cached<T>|undefined;
 if(!record&&storage){
  try{
   const saved = await storage.read(key);
   if(saved)record=JSON.parse(saved) as Cached<T>;
  }catch{/* cache is optional */}
 }
 if(record&&Date.now()-record.at<ttl){
  memory.set(key,record);
  return {value:record.value,stale:false};
 }
 try{
  let request = requests.get(key) as Promise<T>|undefined;
  if(!request){
   request=fetchValue().finally(()=>requests.delete(key));
   requests.set(key,request);
  }
  const value = await request;
  const fresh = {at:Date.now(),value};
  memory.set(key,fresh);
  if(storage)void storage.write(key,JSON.stringify(fresh)).catch(()=>{});
  return {value,stale:false};
 }catch(error){
  if(record&&allowStale)return {value:record.value,stale:true};
  throw error;
 }
}

export function nearbyVenues(origin:Coordinates,storage?:LocalStorage){
 const latitude=origin.latitude.toFixed(3),longitude=origin.longitude.toFixed(3);
 const query = '[out:json][timeout:10];('+groups.map(({tag,pattern})=>
  `nwr(around:2200,${latitude},${longitude})["${tag}"~"^(${pattern})$"]["name"];`).join('')+');out center;';
 return cached(`venues-v3-${latitude}-${longitude}`,venueTtl,storage,async()=>{
  let lastError:unknown;
  for(const endpoint of providers){
   try{
    const body = await requestJson(endpoint,{
     method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},
     body:'data='+encodeURIComponent(query),
    });
    if(!Array.isArray(body.elements)||body.remark)throw new Error('Incomplete venue response');
    return parseVenues(body.elements,{latitude:Number(latitude),longitude:Number(longitude)});
   }catch(error){lastError=error;}
  }
  throw lastError;
 },true);
}

type Photo = NonNullable<Place['photo']>;
type WikidataImages = {entities?:Record<string,{claims?:{P18?:Array<{
 rank?:string;mainsnak?:{datavalue?:{value?:unknown}};
}>}}>};
type CommonsImages = {query?:{pages?:Array<{title:string;imageinfo?:Array<{
 thumburl?:string;thumbmime?:string;extmetadata?:Record<string,{value:string}>;
}>}>}};
const photoKey=(filename:string)=>filename.replace(/_/g,' ').trim().toLowerCase();

export async function nearbyPhotos(venues:VenueEntry[],storage?:LocalStorage):Promise<Partial<Record<PlaceId,Photo>>>{
 const candidates=venues.filter(([,place,ref])=>!place.photo&&(ref?.commons||ref?.wikidata)).slice(0,20);
 if(!candidates.length)return {};
 const key=candidates.map(([id,,ref])=>JSON.stringify([id,ref])).join(',');
 const {value}=await cached('venue-photos-v1-'+key,24*60*60*1000,storage,async()=>{
  const ids=[...new Set(candidates.flatMap(([, ,ref])=>ref?.commons||!ref?.wikidata?[]:[ref.wikidata]))];
  const entities=ids.length?await requestJson('https://www.wikidata.org/w/api.php?'+new URLSearchParams({
   action:'wbgetentities',format:'json',origin:'*',props:'claims',ids:ids.join('|'),
  })).then((body:WikidataImages)=>body.entities??{}).catch(()=>({} as NonNullable<WikidataImages['entities']>)):{};
  const filenames=candidates.flatMap(([id,place,ref])=>{
   const claims=ref?.wikidata?entities[ref.wikidata]?.claims?.P18??[]:[];
   const claim=claims.find(item=>item.rank==='preferred')??claims.find(item=>item.rank!=='deprecated');
   const filename=ref?.commons??claim?.mainsnak?.datavalue?.value;
   return typeof filename==='string'&&filename.trim()&&!filename.includes('|')?[{id,place,filename}]:[];
  });
  if(!filenames.length)return {};
  const titles=[...new Set(filenames.map(({filename})=>'File:'+filename))];
  const data:CommonsImages=await requestJson('https://commons.wikimedia.org/w/api.php?'+new URLSearchParams({
   action:'query',format:'json',formatversion:'2',origin:'*',prop:'imageinfo',
   iiprop:'url|extmetadata|thumbmime',iiurlwidth:'500',
   iiextmetadatafilter:'Artist|LicenseShortName',titles:titles.join('|'),
  }));
  const pages=new Map((data.query?.pages??[]).map(page=>[photoKey(page.title.slice(5)),page]));
  return Object.fromEntries(filenames.flatMap(({id,place,filename})=>{
   const page=pages.get(photoKey(filename));
   const info=page?.imageinfo?.[0];
   const url=info?.thumburl;
   const author=info?.extmetadata?.Artist?.value.replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();
   const licenseLabel=info?.extmetadata?.LicenseShortName?.value;
   if(!page||!url||!/^https:\/\/(?:upload|thumb)\.wikimedia\.org\//.test(url)||!info?.thumbmime?.startsWith('image/')
    ||!author||!licenseLabel||!/^CC BY(?:-SA)? [1-4]\.0$/.test(licenseLabel))return [];
   return [[id,{url,filename:page.title.slice(5),alt:place.name,author,license:licenseLabel.split(' ').at(-1)!,licenseLabel}]];
  }));
 },true);
 return value;
}

type ForecastResponse = {
 current:{time:number;temperature_2m:number;precipitation:number;weather_code:number;is_day?:number};
 hourly:{time:number[];precipitation_probability:(number|null)[];weather_code:(number|null)[]};
};
const weatherConditions:Readonly<Partial<Record<number,string>>> = {
 1:'Mostly clear',2:'Partly cloudy',3:'Cloudy',
 45:'Foggy',48:'Foggy',
 51:'Drizzle',53:'Drizzle',55:'Drizzle',56:'Freezing drizzle',57:'Freezing drizzle',
 61:'Rain',63:'Rain',65:'Heavy rain',66:'Freezing rain',67:'Freezing rain',
 71:'Snow',73:'Snow',75:'Heavy snow',77:'Snow grains',
 80:'Rain showers',81:'Rain showers',82:'Heavy rain showers',
 85:'Snow showers',86:'Snow showers',
 95:'Thunderstorms',96:'Thunderstorms with hail',99:'Thunderstorms with hail',
};
const isWet = (code:number|null|undefined)=>typeof code==='number'&&code>=51;
export function assessWeather(data:ForecastResponse):Weather{
 const current=data.current;
 if(!Number.isFinite(current.temperature_2m)||!Number.isFinite(current.time)||!Number.isFinite(current.weather_code))throw new Error('Incomplete forecast');
 const rainNextHour = current.precipitation>0||isWet(current.weather_code)||data.hourly.time.some((hour,i)=>
  hour>=current.time&&hour<=current.time+3600&&((data.hourly.precipitation_probability[i]??0)>=55||isWet(data.hourly.weather_code[i])));
 return {
  temperature:Math.round(current.temperature_2m),
  condition:current.weather_code===0?(current.is_day===1?'Sunny':'Clear'):weatherConditions[current.weather_code]??'Conditions unavailable',
  rainNextHour,
  goodForOutdoors:!rainNextHour&&current.weather_code<45&&current.temperature_2m>=52&&current.temperature_2m<=86,
 };
}
export function localWeather(origin:Coordinates,storage?:LocalStorage){
 const latitude=origin.latitude.toFixed(2),longitude=origin.longitude.toFixed(2);
 const url = 'https://api.open-meteo.com/v1/forecast?'+new URLSearchParams({
  latitude,longitude,current:'temperature_2m,precipitation,weather_code,is_day',
  hourly:'precipitation_probability,weather_code',forecast_hours:'3',temperature_unit:'fahrenheit',timeformat:'unixtime',
 });
 return cached(`weather-v2-${latitude}-${longitude}`,weatherTtl,storage,async()=>assessWeather(await requestJson(url)),false);
}
