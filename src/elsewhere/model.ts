/** Demo data, copy and state transitions ported from your original prototype.
 * The bundled Stanford venues are available when the live catalog cannot load.
 * Keeping the model separate makes the original three tasks independently testable.
 */
import {
    DEFAULT_BUDGET_PREFS,
    demoPriceToTier,
    priceFitsBudget,
    type BudgetInterest,
    type BudgetPreferences,
    type BudgetTier,
    type PlacePriceTier,
  } from './pricing';
type StanfordPlaceId = 'matcha' | 'gallery' | 'bookstore' | 'cattown' | 'golf';
export type PlaceId = StanfordPlaceId | `osm:${string}`;
import type {Weather} from './nearby';
type ContactPersonId = `contact:${string}`;
export type PersonId = ContactPersonId;
export interface PhoneContact {id:string;name:string}
export type Frequency = 'daily' | 'weekly' | 'monthly';
export type Category = 'food' | 'act' | 'other';
export type Price = 'Free' | '$' | '$$';
export type Screen = 'login' | 'interests' | 'onFriends' | 'home' | 'discover' | 'explore' |
 'hangout' | 'availability' | 'hangCircles' | 'match' | 'noMatch' | 'meetup' | 'confirmed' | 'budget' |
 'editBudget' | 'budgetDone' | 'friends' | 'circles' | 'editCircle' | 'circlesDone' |
 'profile' | 'editInterests';
export type CircleId = 'close' | 'friends' | 'acq';
export type Tab = 'home' | 'discover' | 'circles' | 'budget' | 'profile';
export interface Place {
 name:string; mins:number; price:Price|null; tag:string; cat:Category; dur:string;
 address:string; coordinates:{latitude:number;longitude:number};
 environment?:'indoor'|'outdoor'|'unknown'; interests?:string[]; hours?:string; access?:string;
 photo?:{url:string;filename:string;alt:string;author:string;license:string;licenseLabel?:string};
}
function photo(filename:string,path:string,alt:string,author:string,license:string):NonNullable<Place['photo']>{
 const file=encodeURIComponent(filename);
 return {url:`https://upload.wikimedia.org/wikipedia/commons/thumb/${path}/${file}/960px-${file}`,filename,alt,author,license};
}
export const PLACES: Record<StanfordPlaceId, Place> = {
 matcha:{name:'CoHo Coffee House',mins:4,price:'$',tag:'Grab a coffee at Tresidder Memorial Union.',cat:'food',dur:'About 30 min',
  address:'459 Lagunita Dr, Stanford, CA',coordinates:{latitude:37.424328,longitude:-122.170494},
  photo:photo('Tresidder_Memorial_Union_outside.jpg','3/3a','Tresidder Memorial Union exterior','Suiren2022','4.0')},
 gallery:{name:'Cantor Arts Center',mins:12,price:'Free',tag:'Explore the art galleries with free admission.',cat:'act',dur:'About 40 min',
  address:'328 Lomita Dr, Stanford, CA',coordinates:{latitude:37.4328,longitude:-122.1705},
  photo:photo('Cantor_Arts_Center_exterior_wing_1.JPG','4/46','Cantor Arts Center exterior','BrokenSphere','3.0')},
 bookstore:{name:'Stanford Bookstore',mins:2,price:'$$',tag:'Browse the shelves. Purchases are optional.',cat:'other',dur:'About 30 min',
  address:'519 Lasuen Mall, Stanford, CA',coordinates:{latitude:37.424942,longitude:-122.168983},
  photo:photo('Stanford_Bookstore.jpg','2/2d','Inside the Stanford Bookstore','Suiren2022','4.0')},
 cattown:{name:'Arizona Garden',mins:17,price:'Free',tag:'Explore Stanford’s historic cactus garden.',cat:'act',dur:'About 30 min',
  address:'Quarry Rd near Stanford Mausoleum, Stanford, CA',coordinates:{latitude:37.435919,longitude:-122.171119},
  photo:photo('Arizona_Cactus_Garden_036.JPG','c/c3','Cacti in Stanford’s Arizona Garden','BrokenSphere','3.0')},
 golf:{name:'Rodin Sculpture Garden',mins:12,price:'Free',tag:'See outdoor sculptures next to the Cantor Arts Center.',cat:'act',dur:'About 30 min',
  address:'328 Lomita Dr, Stanford, CA',coordinates:{latitude:37.432257,longitude:-122.170920},
  photo:photo('The_Three_Shades_sculpture_by_Rodin;_front_side.JPG','4/47','Rodin’s The Three Shades at Stanford','Emw','3.0')},
};
export const PLACE_IDS = Object.keys(PLACES) as StanfordPlaceId[];
const TAGS: Record<StanfordPlaceId, string[]> = {matcha:['Cafés','Food'],gallery:['Art','Events'],bookstore:['Art'],cattown:['Outdoors','Wellness'],golf:['Outdoors','Art']};
export const COST: Record<Price, number> = {'$':8,'$$':15,'Free':0};
export const INTERESTS = [['Cafés','coffee'],['Art','palette'],['Music','music'],['Outdoors','trees'],['Food','utensils-crossed'],['Events','calendar'],['Wellness','heart'],['Surprise me','sparkles']] as const;
export const FREQ = {daily:{label:'Daily',period:'today',per:'per day',title:'Today'},weekly:{label:'Weekly',period:'this week',per:'per week',title:'This Week'},monthly:{label:'Monthly',period:'this month',per:'per month',title:'This Month'}};
export const FREQUENCIES = Object.keys(FREQ) as Frequency[];
export const TAB_OF: Partial<Record<Screen, Tab>> = {noMatch:'discover',home:'home',discover:'discover',explore:'discover',confirmed:'discover',budget:'budget',editBudget:'budget',budgetDone:'budget',friends:'circles',circles:'circles',editCircle:'circles',circlesDone:'circles',hangout:'discover',availability:'discover',hangCircles:'discover',match:'discover',meetup:'discover',profile:'profile',editInterests:'profile'};
export interface Circle {id:CircleId;name:string;members:PersonId[];bg:string}
export interface Visit {p:PlaceId;d:string;w?:PersonId}
export interface Availability {date:string;time:string;minutes:number}
export interface Plan {amount?:number;p:PlaceId;when:string;cal:boolean;startAt:string;endAt:string;placeName:string;description:string;location?:string;category?:Category;w?:PersonId}
export function planLocation(plan:Plan){
 return plan.location??PLACES[plan.p as StanfordPlaceId]?.address??'';
}
export interface State {
 venues:Partial<Record<PlaceId,Place>>; nearbyIds:PlaceId[]|null; weather:Weather|null;
 screen:Screen;hist:Screen[]; email:string;pw:string;showPw:boolean;loginErr:string;
 interests:string[];intErr:boolean;onboardFriends:PersonId[];friendQ:string;addMode:boolean;
 importedContacts:Partial<Record<PersonId,string>>;friends:PersonId[];circles:Circle[];place:PlaceId;mapQ:string;filter:{price:Price[];walk:number;maxPrice?:number;accessibleOnly:boolean};
 availability:Availability;availabilityDraft:Availability;availabilityFrom:'profile'|'outing';availabilityError:string;visitSpend:string;
 sheet:null|'filters'|'forgot';resetEmail:string;resetError:boolean;
 mode:'friends'|'solo';hangCircles:CircleId[];matchWith:PersonId|null;matching:boolean;
 budget:{freq:Frequency;amt:Record<Frequency,number>;spent:Record<Frequency,Record<Category,number>>};
 budgetPrefs: BudgetPreferences;
 draft:number|null;customOpen:boolean;customText:string;budErr:boolean;lastSave:number|null;
 editCircle:CircleId;circleDraft:PersonId[];circleQ:string;
 lastVisit:string|null;visits:Visit[];plans:Plan[];notif:boolean;intDraft:string[];mapView:'map'|'list';
 toast:string;toastSerial:number;
}
export function fresh():State {return {
venues:{},nearbyIds:null,weather:null,
 budgetPrefs: { ...DEFAULT_BUDGET_PREFS },
 screen:'login',hist:[],email:'',pw:'',showPw:false,loginErr:'',
 interests:[],intErr:false,onboardFriends:[],friendQ:'',addMode:false,
 importedContacts:{},
 friends:[],
 circles:[{id:'close',name:'Close Friends',members:[],bg:'#ede0e8'},{id:'friends',name:'Friends',members:[],bg:'#f2ecdf'},{id:'acq',name:'Acquaintances',members:[],bg:'#e7eddf'}],
 place:'golf',mapQ:'',filter:{price:[],walk:15,accessibleOnly:false},sheet:null,resetEmail:'',resetError:false,
 availability:defaultAvailability(),availabilityDraft:defaultAvailability(),availabilityFrom:'outing',availabilityError:'',visitSpend:'',
 mode:'friends',hangCircles:['close'],matchWith:null,matching:false,
 budget:{freq:'weekly',amt:{daily:10,weekly:50,monthly:200},spent:{daily:{food:5,act:0,other:0},weekly:{food:15,act:5,other:5},monthly:{food:60,act:25,other:15}}},
 draft:null,customOpen:false,customText:'',budErr:false,lastSave:null,
 editCircle:'close',circleDraft:[],circleQ:'',lastVisit:null,
 visits:[],
 plans:[],notif:true,intDraft:[],mapView:'map',toast:'',toastSerial:0,
};}
export function person(s:State,id:PersonId){
 return {name:s.importedContacts[id]??'Unknown contact'};
}
function discardUnaddedContacts(s:State){
 const added=new Set<string>(s.friends);
 s.importedContacts=Object.fromEntries(Object.entries(s.importedContacts??{}).filter(([id])=>added.has(id)));
}
export const money=(n:number)=>'$'+(Math.round(n*100)/100).toString();
export const circle=(s:State,id:CircleId)=>s.circles.find(c=>c.id===id)!;
export const circleOf=(s:State,k:PersonId)=>s.circles.find(c=>c.members.includes(k))?.name||'No circle assigned';
export const displayName=(s:State)=>{const n=s.email.split('@')[0].split(/[._\d+-]/)[0];return n?n[0].toUpperCase()+n.slice(1):'You'};
const meyerGreenPhoto=photo('Stanford_outdoor_concert.jpg','c/ca','An outdoor concert at Meyer Green','Suiren2022','4.0');
export function placeById(s:State,id:PlaceId):Place {
 const place=s.venues[id]??PLACES[id as StanfordPlaceId];
 if(!place?.photo&&place?.name.toLowerCase()==='meyer green'
  &&Math.abs(place.coordinates.latitude-37.425614)<0.003
  &&Math.abs(place.coordinates.longitude+122.167564)<0.003){
  return {...place,photo:meyerGreenPhoto};
 }
 return place;
}
export function isPlaceAccessible(s:State,id:PlaceId){
 return id==='bookstore'||placeById(s,id).access==='yes';
}
function tagsFor(s:State,id:PlaceId){
 return placeById(s,id).interests??TAGS[id as StanfordPlaceId]??[];
}
function placeEnvironment(s:State,id:PlaceId){
 return placeById(s,id).environment??(id==='golf'||id==='cattown'?'outdoor':'indoor');
}
export const why=(s:State,id:PlaceId)=>tagsFor(s,id).filter(tag=>s.interests.includes(tag));
export function visitStats(s:State){
 const counts:Partial<Record<PlaceId,number>>={};
 for(const visit of s.visits)counts[visit.p]=(counts[visit.p]??0)+1;
 const ids=Object.keys(counts) as PlaceId[];
 const top=[...ids].sort((a,b)=>(counts[b]??0)-(counts[a]??0))[0];
 const mins=s.visits.reduce((sum,visit)=>sum+parseInt(placeById(s,visit.p).dur.replace(/\D/g,'')),0);
 return {c:counts,places:ids.length,top,mins,withF:s.visits.filter(visit=>visit.w).length};
}
export function budgetCategoryForPlace(k:PlaceId,s?:State):BudgetInterest {
 const p=s?placeById(s,k):PLACES[k as StanfordPlaceId];
 const tags=s?tagsFor(s,k):TAGS[k as StanfordPlaceId];
 if(p.cat==='food')return 'food';
 if(tags.includes('Outdoors'))return 'outdoors';
 if(tags.includes('Art'))return 'arts';
 if(tags.includes('Wellness'))return 'wellness';
 return 'activities';
}
export function placePriceTier(k:PlaceId,s?:State):PlacePriceTier {
 const price=(s?placeById(s,k):PLACES[k as StanfordPlaceId]).price;
 return price===null?null:demoPriceToTier(price);
}
export function placeBudgetMatch(s:State,k:PlaceId){
 return priceFitsBudget(placePriceTier(k,s),s.budgetPrefs[budgetCategoryForPlace(k,s)]);
}
function weatherPreference(s:State,id:PlaceId){
 const environment=placeEnvironment(s,id);
 if(s.weather?.rainNextHour)return environment==='indoor'?0:environment==='unknown'?1:2;
 if(s.weather?.goodForOutdoors)return environment==='outdoor'?0:1;
 return 0;
}
export function ranked(s:State,ids:readonly PlaceId[]=s.nearbyIds??PLACE_IDS){
 const visits=visitStats(s).c,surprise=s.interests.includes('Surprise me');
 const budgetPriority=(id:PlaceId)=>{const fits=placeBudgetMatch(s,id);return fits===false?1:0;};
 const score=(id:PlaceId)=>why(s,id).length*2+(surprise&&!visits[id]?1:0);
 return [...ids].sort((a,b)=>
  budgetPriority(a)-budgetPriority(b)||weatherPreference(s,a)-weatherPreference(s,b)
  ||score(b)-score(a)||placeById(s,a).mins-placeById(s,b).mins);
}
export function reason(s:State,id:PlaceId){
 if(s.weather?.rainNextHour&&placeEnvironment(s,id)==='indoor')return 'Indoors for the rain';
 if(s.weather?.goodForOutdoors&&placeEnvironment(s,id)==='outdoor')return 'Good weather for outdoors';
 const matching=why(s,id);
 return matching.length?'Because you like '+matching.join(' and ')
  :s.interests.includes('Surprise me')&&!visitStats(s).c[id]?'Something new for you':'Nearby';
}
export function budgetCalc(s:State){
 const b=s.budget,f=b.freq,sp={...b.spent[f]},from=new Date();
 from.setHours(0,0,0,0);
 if(f==='weekly')from.setDate(from.getDate()-(from.getDay()+6)%7);
 if(f==='monthly')from.setDate(1);
 const until=new Date(from);
 if(f==='monthly')until.setMonth(until.getMonth()+1);
 else until.setDate(until.getDate()+(f==='weekly'?7:1));
 for(const plan of s.plans){
  const start=Date.parse(plan.startAt);
  if(plan.amount!==undefined&&start>=from.getTime()&&start<until.getTime())sp[plan.category??placeById(s,plan.p).cat]+=plan.amount;
 }
 const spent=Math.round((sp.food+sp.act+sp.other)*100)/100;
 return {f,amt:b.amt[f],sp,spent,rem:Math.round((b.amt[f]-spent)*100)/100};
}
export function visiblePlaces(s:State,includeStanfordPhotos=false){
 const query=s.mapQ.trim().toLowerCase(),filter=s.filter;
 const stanfordNames=new Set(PLACE_IDS.map(id=>PLACES[id].name.toLowerCase()));
 const ids=includeStanfordPhotos&&s.nearbyIds
  ?[...PLACE_IDS,...s.nearbyIds.filter(id=>!stanfordNames.has(placeById(s,id).name.toLowerCase()))]
  :undefined;
 const places=ranked(s,ids).filter(id=>{
  const place=placeById(s,id),price=place.price;
  return (!query||[place.name,place.address,place.tag].some(value=>value.toLowerCase().includes(query)))
   &&(!filter.price.length||(price!==null&&filter.price.includes(price)))
   &&(filter.maxPrice===undefined||(price!==null&&COST[price]<=filter.maxPrice))
   &&(filter.walk>=15||place.mins<=filter.walk)
   &&(!filter.accessibleOnly||isPlaceAccessible(s,id))
   &&placeBudgetMatch(s,id)!==false;
 });
 if(includeStanfordPhotos&&!query&&!filter.price.length&&filter.maxPrice===undefined&&filter.walk>=15&&!filter.accessibleOnly){
  places.sort((a,b)=>Number(!!placeById(s,b).photo)-Number(!!placeById(s,a).photo));
 }
 return places;
}
export function activeTab(s:State):Tab|undefined {if(s.screen==='explore'){const prev=s.hist[s.hist.length-1];if(prev&&TAB_OF[prev])return TAB_OF[prev];}return TAB_OF[s.screen];}
export type InputField='email'|'pw'|'friendQ'|'mapQ'|'circleQ'|'resetEmail'|'customText'|'visitSpend';
export type SimpleAction = 'back'|'home'|'togglePw'|'login'|'signup'|'forgot'|'sendReset'|'toFriends'|'toMap'|'editInterests'|'saveInterests'|'friendsAdd'|'filters'|'closeSheet'|'clearFilters'|'plan'|'hangContinue'|'findMatch'|'finishMatch'|'goSolo'|'otherCircle'|'notifyMe'|'confirmMeetup'|'budget'|'editBudget'|'custom'|'saveBudget'|'circles'|'friendsTab'|'saveCircle'|'logout'|'clearToast'|'editAvailability'|'saveAvailability';
export type Action = {type:SimpleAction}|{type:'selectPhoneContact';contact:PhoneContact}|{type:'availabilityInput';field:'date'|'time';value:string}|{type:'availabilityMinutes'|'maxPrice';value:number}|{type:'removeFriend';id:PersonId}|{type:'budgetTier';category:BudgetInterest;value:BudgetTier}|{type:'input';field:InputField;value:string}|{type:'go';screen:Screen}|{type:'tab';screen:Tab}|{type:'place';id:PlaceId}|{type:'interest'|'draftInterest';value:string}|{type:'onboardFriend'|'circleMember';id:PersonId}|{type:'finishOnboard';skip?:boolean}|{type:'mode';value:'solo'|'friends'}|{type:'hangCircle'|'editCircle';id:CircleId}|{type:'frequency';value:Frequency}|{type:'preset'|'step'|'walk';value:number}|{type:'calendarAdded';value:number}|{type:'price';value:Price}|{type:'accessibility';value:boolean}|{type:'mapView';value:'map'|'list'}|{type:'toggle';field:'notif'}|{type:'toast';message:string};
const flip=<T,>(a:T[],v:T):T[]=>a.includes(v)?a.filter(x=>x!==v):[...a,v];
function enter(s:State,screen:Screen,replace=false){if(!replace&&s.screen!==screen)s.hist.push(s.screen);s.screen=screen;s.sheet=null;s.toast='';if(screen!=='match')s.matching=false;}
function root(s:State,screen:Screen){s.hist=[];enter(s,screen,true);}
function notify(s:State,text:string){s.toast=text;s.toastSerial++;}
function formatTime(date:Date){const hour=date.getHours()%12||12,minute=String(date.getMinutes()).padStart(2,'0');return `${hour}:${minute}${date.getHours()<12?'am':'pm'}`;}
function defaultAvailability():Availability {
 const date=new Date();
 date.setMinutes(Math.ceil((date.getMinutes()+1)/15)*15,0,0);
 const pad=(n:number)=>String(n).padStart(2,'0');
 return {date:`${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}`,time:`${pad(date.getHours())}:${pad(date.getMinutes())}`,minutes:60};
}
export function parseMoney(value:string):number|null {
 const text=value.trim();
 if(!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(text))return null;
 const cents=Math.round(Number(text)*100);
 return Number.isSafeInteger(cents)?cents/100:null;
}
function availabilityWindow(value:Availability){
 const {date,time,minutes}=value;
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^\d{2}:\d{2}$/.test(time))return null;
 const start=new Date(date+'T'+time+':00');
 const pad=(n:number)=>String(n).padStart(2,'0');
 const localDate=`${start.getFullYear()}-${pad(start.getMonth()+1)}-${pad(start.getDate())}`;
 const localTime=`${pad(start.getHours())}:${pad(start.getMinutes())}`;
 if(localDate!==date||localTime!==time||![30,45,60,90,120].includes(minutes))return null;
 return {start,end:new Date(start.getTime()+minutes*60000)};
}
function windowError(s:State,value:Availability,minimum:number):string{
 const window=availabilityWindow(value);
 if(!window||window.start.getTime()<=Date.now())return 'Enter a future date and time.';
 if(value.minutes<minimum)return `Allow at least ${minimum} minutes for the outing.`;
 if(s.plans.some(p=>window.start.getTime()<Date.parse(p.endAt)&&window.end.getTime()>Date.parse(p.startAt)))return 'That time overlaps another outing.';
 return '';
}
function windowLabel(start:Date,end:Date){
 const date=start.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});
 const endDay=start.toDateString()===end.toDateString()?'':end.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})+' ';
 return `${date} · ${formatTime(start)}–${endDay}${formatTime(end)}`;
}
export function availabilityLabel(value:Availability){
 const window=availabilityWindow(value);
 return window?windowLabel(window.start,window.end):'Set your free time';
}
export function previewCircles(s:State){
 return s.circles.map(c=>({...c,members:c.id===s.editCircle?[...s.circleDraft]:c.members.filter(k=>!s.circleDraft.includes(k))}));
}
function beginAvailability(s:State,from:'profile'|'outing'){
 s.availabilityFrom=from;
 const start=availabilityWindow(s.availability)?.start.getTime()??0;
 s.availabilityDraft={...(start>Date.now()?s.availability:defaultAvailability())};
 s.availabilityError='';
 enter(s,'availability');
}
function confirm(s:State,friend?:PersonId){
 const p=placeById(s,s.place);
 const error=windowError(s,s.availability,parseInt(p.dur.replace(/\D/g,'')));
 const window=availabilityWindow(s.availability);
 if(error||!window){if(s.screen!=='availability')beginAvailability(s,'outing');s.availabilityError=error;return;}
 const {start,end}=window,amount=parseMoney(s.visitSpend)??(p.price===null?undefined:COST[p.price]);
 const plan:Plan={p:s.place,when:windowLabel(start,end),cal:false,startAt:start.toISOString(),endAt:end.toISOString(),placeName:p.name,description:p.tag,location:p.address||`${p.coordinates.latitude}, ${p.coordinates.longitude}`,category:p.cat,amount,...(friend?{w:friend}:{})};
 s.plans.unshift(plan);
 s.lastVisit=p.name+' · '+plan.when;
 enter(s,friend?'meetup':'confirmed',s.screen==='availability');
}
export function reduce(state:State,a:Action):State {
 const {venues,nearbyIds,weather,...editable}=state;
 const s:State={...JSON.parse(JSON.stringify(editable)),venues,nearbyIds,weather};
 switch(a.type){
 case 'input':s[a.field]=a.value;if(a.field==='email'||a.field==='pw')s.loginErr='';if(a.field==='resetEmail')s.resetError=false;if(a.field==='customText'){s.draft=parseMoney(a.value);s.budErr=false;}if(a.field==='visitSpend')s.availabilityError='';break;
 case 'go':enter(s,a.screen);break;
 case 'tab':root(s,a.screen);break;
 case 'back':
  if(s.sheet){s.sheet=null;break;}
  if(s.screen==='onFriends'){
   discardUnaddedContacts(s);
   s.onboardFriends=s.onboardFriends.filter(id=>!id.startsWith('contact:'));
  }
  s.screen=s.hist.pop()||'home';s.sheet=null;s.matching=false;break;
 case 'home':root(s,'home');break;
 case 'togglePw':s.showPw=!s.showPw;break;
 case 'login':if(!/^\S+@\S+\.\S+$/.test(s.email.trim())){s.loginErr='Enter a valid email address.';break;}if(!s.pw){s.loginErr='Enter your password.';break;}s.email=s.email.trim();s.pw='';s.loginErr='';s.hist=[];enter(s,'interests');break;
 case 'signup':s.pw='';s.loginErr='';enter(s,'interests');break;
 case 'forgot':s.sheet='forgot';s.resetEmail=s.email;s.resetError=false;break;
 case 'sendReset':if(!/^\S+@\S+\.\S+$/.test(s.resetEmail.trim())){s.resetError=true;break;}s.email=s.resetEmail.trim();s.sheet=null;notify(s,'Prototype only · no reset email is sent.');break;
 case 'interest':s.interests=flip(s.interests,a.value);s.intErr=false;break;
 case 'draftInterest':s.intDraft=flip(s.intDraft,a.value);s.intErr=false;break;
 case 'toFriends':if(!s.interests.length){s.intErr=true;break;}s.intErr=false;s.addMode=false;enter(s,'onFriends');break;
 case 'onboardFriend':if(s.importedContacts[a.id]&&!s.friends.includes(a.id))s.onboardFriends=flip(s.onboardFriends,a.id);break;
 case 'selectPhoneContact':{
  if(s.screen!=='onFriends')break;
  const name=a.contact.name.trim();
  if(!a.contact.id||!name)break;
  const id:ContactPersonId=`contact:${a.contact.id}`;
  if(s.friends.includes(id)){notify(s,`${name} is already in your friends.`);break;}
  s.importedContacts={...s.importedContacts,[id]:name};
  s.onboardFriends=[...new Set([...s.onboardFriends,id])];
  s.friendQ='';
  break;
 }
 case 'finishOnboard':{const wasAdd=s.addMode;
  const count=s.onboardFriends.length;
  if(!a.skip)s.friends=[...new Set([...s.friends,...s.onboardFriends])];
  discardUnaddedContacts(s);
  s.onboardFriends=[];
  s.addMode=false;root(s,wasAdd?'friends':'home');
  if(!a.skip&&count)notify(s,`${count} friend${count>1?'s':''} added`);break;}
 case 'toMap':enter(s,'discover');break;
 case 'place':s.place=a.id;enter(s,'explore');break;
 case 'editInterests':s.intDraft=[...s.interests];s.intErr=false;enter(s,'editInterests');break;
 case 'saveInterests':if(!s.intDraft.length){s.intErr=true;break;}s.interests=[...s.intDraft];s.intErr=false;s.screen=s.hist.pop()||'profile';notify(s,'Interests updated');break;
 case 'friendsAdd':discardUnaddedContacts(s);s.onboardFriends=[];s.friendQ='';s.addMode=true;enter(s,'onFriends');break;
 case 'filters':s.sheet='filters';break;
 case 'closeSheet':s.sheet=null;break;
 case 'clearFilters':s.filter={price:[],walk:15,accessibleOnly:false};s.mapQ='';break;
 case 'price':s.filter.price=flip(s.filter.price,a.value);break;
 case 'walk':s.filter.walk=a.value;break;
 case 'plan':s.mode='friends';s.hangCircles=['close'];s.visitSpend='';enter(s,'hangout');break;
 case 'mode':s.mode=a.value;break;
 case 'hangContinue':if(s.screen==='hangout')beginAvailability(s,'outing');break;
 case 'editAvailability':beginAvailability(s,'profile');break;
 case 'availabilityInput':s.availabilityDraft[a.field]=a.value;s.availabilityError='';break;
 case 'availabilityMinutes':s.availabilityDraft.minutes=a.value;s.availabilityError='';break;
 case 'saveAvailability':{
  const profile=s.availabilityFrom==='profile';
  s.availabilityError=windowError(s,s.availabilityDraft,profile?30:parseInt(placeById(s,s.place).dur.replace(/\D/g,'')));
  if(!profile&&s.visitSpend.trim()&&parseMoney(s.visitSpend)===null)s.availabilityError||='Enter a planned amount of $0 or more.';
  if(s.availabilityError)break;
  s.availability={...s.availabilityDraft};
  if(profile){s.screen=s.hist.pop()||'profile';notify(s,'Availability saved.');}
  else if(s.mode==='solo')confirm(s);
  else enter(s,'hangCircles');
  break;
 }
 case 'maxPrice':s.filter.maxPrice=a.value>=50?undefined:a.value;s.filter.price=[];break;
 case 'accessibility':s.filter.accessibleOnly=a.value;break;
 case 'hangCircle':s.hangCircles=flip(s.hangCircles,a.id);break;
 case 'findMatch':if(s.screen==='hangCircles')notify(s,'Friend matching is currently unavailable.');break;
 case 'finishMatch':break;
 case 'goSolo':if(s.screen==='noMatch'||s.screen==='hangout'||s.screen==='hangCircles')confirm(s);break;
 case 'otherCircle':enter(s,'hangCircles',true);break;
 case 'notifyMe':notify(s,'Demo preference saved · no real notifications are sent.');break;
 case 'confirmMeetup':if(s.screen==='match'&&!s.matching&&s.matchWith)confirm(s,s.matchWith);break;
 case 'calendarAdded':if(s.plans[a.value]){s.plans[a.value].cal=true;notify(s,'Added to Google Calendar.');}break;
  case 'budgetTier':s.budgetPrefs[a.category]=a.value;break;
 case 'budget':root(s,'budget');break;
 case 'editBudget':s.draft=s.budget.amt[s.budget.freq];s.customOpen=false;s.customText=String(s.draft);s.budErr=false;enter(s,'editBudget');break;
 case 'frequency':s.budget.freq=a.value;if(s.screen==='editBudget'){s.draft=s.budget.amt[a.value];s.customOpen=false;s.customText=String(s.draft);s.budErr=false;}break;
 case 'preset':s.draft=a.value;s.customText=String(a.value);s.budErr=false;break;
 case 'step':s.draft=Math.max(5,Math.round(((s.draft??s.budget.amt[s.budget.freq])+a.value)/5)*5);s.customText=String(s.draft);s.budErr=false;break;
 case 'custom':s.customOpen=!s.customOpen;break;
 case 'saveBudget':if(s.draft===null||!Number.isFinite(s.draft)||s.draft<0){s.budErr=true;break;}s.lastSave=s.budget.amt[s.budget.freq];s.budget.amt[s.budget.freq]=s.draft;s.budErr=false;enter(s,'budgetDone',true);break;
 case 'circles':root(s,'circles');break;
 case 'friendsTab':root(s,'friends');break;
 case 'editCircle':s.editCircle=a.id;s.circleDraft=[...circle(s,a.id).members];s.circleQ='';enter(s,'editCircle');break;
 case 'circleMember':if(s.friends.includes(a.id))s.circleDraft=flip(s.circleDraft,a.id);break;
 case 'saveCircle':s.circles=previewCircles(s);s.circleDraft=[];s.circleQ='';enter(s,'circlesDone',true);break;
 case 'removeFriend':
  s.friends=s.friends.filter(k=>k!==a.id);
  s.circles.forEach(c=>{c.members=c.members.filter(k=>k!==a.id);});
  s.onboardFriends=s.onboardFriends.filter(k=>k!==a.id);
  notify(s,`Removed ${person(s,a.id).name}.`);
  if(s.importedContacts)delete s.importedContacts[a.id];
  break;
 case 'mapView':s.mapView=a.value;break;
 case 'toggle':s.notif=!s.notif;notify(s,'Prototype nudge preference updated.');break;
 case 'logout':return {...fresh(),venues,nearbyIds,weather};
 case 'toast':notify(s,a.message);break;
 case 'clearToast':s.toast='';break;
 }
 return s;
}
