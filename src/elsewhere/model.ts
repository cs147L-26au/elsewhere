/** Demo data, copy and state transitions ported from your original prototype.
 * Friends and visit history are seeded fixtures. Venue records describe real campus destinations.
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
export type PlaceId = 'matcha' | 'gallery' | 'bookstore' | 'cattown' | 'golf';
type DemoPersonId = 'tom' | 'jake' | 'sarah' | 'lynn' | 'maya' | 'jess' | 'alex' | 'sophie';
type ContactPersonId = `contact:${string}`;
export type PersonId = DemoPersonId | ContactPersonId;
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
 name:string; mins:number; price:Price; tag:string; cat:Category; dur:string;
 address:string; coordinates:{latitude:number;longitude:number};
 photo:{url:string;filename:string;alt:string;author:string;license:string};
}
function photo(filename:string,path:string,alt:string,author:string,license:string):Place['photo']{
 const file=encodeURIComponent(filename);
 return {url:`https://upload.wikimedia.org/wikipedia/commons/thumb/${path}/${file}/960px-${file}`,filename,alt,author,license};
}
export const PLACES: Record<PlaceId, Place> = {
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
export const PLACE_IDS = Object.keys(PLACES) as PlaceId[];
export const TAGS: Record<PlaceId, string[]> = {matcha:['Cafés','Food'],gallery:['Art','Events'],bookstore:['Art'],cattown:['Outdoors','Wellness'],golf:['Outdoors','Art']};
export const WANTS: Partial<Record<PersonId, PlaceId[]>> = {jake:['golf','cattown'],lynn:['gallery','matcha'],tom:['bookstore','golf'],sarah:['matcha','cattown'],maya:['cattown','gallery'],jess:['matcha','bookstore'],alex:['golf'],sophie:['bookstore','gallery']};
export const COST: Record<Price, number> = {'$':8,'$$':15,'Free':0};
export const PEOPLE: Partial<Record<PersonId,{name:string;img:string}>> = {tom:{name:'Tom',img:'9a1b2b'},jake:{name:'Jake',img:'1cc666'},sarah:{name:'Sarah',img:'910a5e'},lynn:{name:'Lynn',img:'44f362'},maya:{name:'Maya',img:'c8b87f'},jess:{name:'Jess',img:'334bcc'},alex:{name:'Alex',img:'bb7ce7'},sophie:{name:'Sophie',img:'9d3b38'}};
export const INTERESTS = [['Cafés','coffee'],['Art','palette'],['Music','music'],['Outdoors','trees'],['Food','utensils-crossed'],['Events','calendar'],['Wellness','heart'],['Surprise me','sparkles']] as const;
export const FREQ = {daily:{label:'Daily',period:'today',per:'per day',title:'Today'},weekly:{label:'Weekly',period:'this week',per:'per week',title:'This Week'},monthly:{label:'Monthly',period:'this month',per:'per month',title:'This Month'}};
export const FREQUENCIES = Object.keys(FREQ) as Frequency[];
export const TAB_OF: Partial<Record<Screen, Tab>> = {noMatch:'discover',home:'home',discover:'discover',explore:'discover',confirmed:'discover',budget:'budget',editBudget:'budget',budgetDone:'budget',friends:'circles',circles:'circles',editCircle:'circles',circlesDone:'circles',hangout:'discover',availability:'discover',hangCircles:'discover',match:'discover',meetup:'discover',profile:'profile',editInterests:'profile'};
export interface Circle {id:CircleId;name:string;members:PersonId[];bg:string}
export interface Visit {p:PlaceId;d:string;w?:PersonId}
export interface Availability {date:string;time:string;minutes:number}
export interface Plan {amount?:number;p:PlaceId;when:string;cal:boolean;startAt:string;endAt:string;placeName:string;description:string;w?:PersonId}
export interface State {
 screen:Screen;hist:Screen[]; email:string;pw:string;showPw:boolean;loginErr:string;
 interests:string[];intErr:boolean;onboardFriends:PersonId[];friendQ:string;addMode:boolean;contactsSynced:boolean;contactPromptOpen:boolean;
 importedContacts:Partial<Record<PersonId,string>>;friends:PersonId[];circles:Circle[];place:PlaceId;mapQ:string;filter:{price:Price[];walk:number;maxPrice?:number};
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
budgetPrefs: { ...DEFAULT_BUDGET_PREFS }, // budget slider prefs
 screen:'login',hist:[],email:'',pw:'',showPw:false,loginErr:'',
 interests:[],intErr:false,onboardFriends:[],friendQ:'',addMode:false,contactsSynced:false,contactPromptOpen:false,
 importedContacts:{},
 friends:['tom','jake','sarah','lynn'],
 circles:[{id:'close',name:'Close Friends',members:['jake','lynn'],bg:'#ede0e8'},{id:'friends',name:'Friends',members:['tom','sarah'],bg:'#f2ecdf'},{id:'acq',name:'Acquaintances',members:[],bg:'#e7eddf'}],
 place:'golf',mapQ:'',filter:{price:[],walk:15},sheet:null,resetEmail:'',resetError:false,
 availability:defaultAvailability(),availabilityDraft:defaultAvailability(),availabilityFrom:'outing',availabilityError:'',visitSpend:'',
 mode:'friends',hangCircles:['close'],matchWith:null,matching:false,
 budget:{freq:'weekly',amt:{daily:10,weekly:50,monthly:200},spent:{daily:{food:5,act:0,other:0},weekly:{food:15,act:5,other:5},monthly:{food:60,act:25,other:15}}},
 draft:null,customOpen:false,customText:'',budErr:false,lastSave:null,
 editCircle:'close',circleDraft:[],circleQ:'',lastVisit:null,
 visits:[{p:'matcha',d:'Oct 3'},{p:'bookstore',d:'Oct 8'},{p:'matcha',d:'Oct 12',w:'jess'},{p:'gallery',d:'Oct 17'},{p:'bookstore',d:'Oct 21',w:'lynn'},{p:'matcha',d:'Oct 24'}],
 plans:[],notif:true,intDraft:[],mapView:'map',toast:'',toastSerial:0,
};}
export function person(s:State,id:PersonId){
 const demo=PEOPLE[id];
 return demo??{name:s.importedContacts?.[id]??'Unknown contact',img:undefined};
}
function discardUnaddedContacts(s:State){
 const added=new Set<string>(s.friends);
 s.importedContacts=Object.fromEntries(Object.entries(s.importedContacts??{}).filter(([id])=>added.has(id)));
}
export const money=(n:number)=>'$'+(Math.round(n*100)/100).toString();
export const circle=(s:State,id:CircleId)=>s.circles.find(c=>c.id===id)!;
export const circleOf=(s:State,k:PersonId)=>s.circles.find(c=>c.members.includes(k))?.name||'No circle assigned';
export const displayName=(s:State)=>{const n=s.email.split('@')[0].split(/[._\d+-]/)[0];return n?n[0].toUpperCase()+n.slice(1):'You'};
export function visitStats(s:State){const c:Partial<Record<PlaceId,number>>={};s.visits.forEach(v=>c[v.p]=(c[v.p]||0)+1);const ids=Object.keys(c) as PlaceId[];const top=[...ids].sort((a,b)=>(c[b]||0)-(c[a]||0))[0]||'matcha';return {c,places:ids.length,top,mins:s.visits.reduce((a,v)=>a+parseInt(PLACES[v.p].dur.replace(/\D/g,'')),0),withF:s.visits.filter(v=>v.w).length};}
export const why=(s:State,k:PlaceId)=>TAGS[k].filter(t=>s.interests.includes(t));
export function budgetCategoryForPlace(k:PlaceId):BudgetInterest {const p=PLACES[k],tags=TAGS[k];if(p.cat==='food')return 'food';if(tags.includes('Outdoors'))return 'outdoors';if(tags.includes('Art'))return 'arts';if(tags.includes('Wellness'))return 'wellness';return 'activities';}
export function placePriceTier(k:PlaceId):PlacePriceTier {return demoPriceToTier(PLACES[k].price);}
export function placeBudgetMatch(s:State,k:PlaceId):boolean|null {return priceFitsBudget(placePriceTier(k),s.budgetPrefs[budgetCategoryForPlace(k)]);}
export function ranked(s:State){const vc=visitStats(s).c,sur=s.interests.includes('Surprise me');const pool=PLACE_IDS.map(k=>({k,s:why(s,k).length*2+(sur&&!vc[k]?1:0)})).sort((a,b)=>b.s-a.s||PLACES[a.k].mins-PLACES[b.k].mins);const out:PlaceId[]=[],seen=new Set<string>();while(pool.length){let i=pool.findIndex(x=>x.s>0&&why(s,x.k).some(t=>!seen.has(t)));if(i<0)i=0;const [x]=pool.splice(i,1);why(s,x.k).forEach(t=>seen.add(t));out.push(x.k)}return out.map((k,index)=>({k,index,match:placeBudgetMatch(s,k)})).sort((a,b)=>{const priority=(match:boolean|null)=>match===true?0:match===null?1:2;return priority(a.match)-priority(b.match)||a.index-b.index;}).map(item=>item.k);}
export function reason(s:State,k:PlaceId){const w=why(s,k);return w.length?'Because you like '+w.join(' and '):s.interests.includes('Surprise me')&&!visitStats(s).c[k]?'Something new for you':'Popular nearby';}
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
  if(plan.amount!==undefined&&start>=from.getTime()&&start<until.getTime())sp[PLACES[plan.p].cat]+=plan.amount;
 }
 const spent=Math.round((sp.food+sp.act+sp.other)*100)/100;
 return {f,amt:b.amt[f],sp,spent,rem:Math.round((b.amt[f]-spent)*100)/100};
}
export function visiblePlaces(s:State){const q=s.mapQ.trim().toLowerCase(),f=s.filter,r=ranked(s);return PLACE_IDS.filter(k=>{const p=PLACES[k];return(!q||p.name.toLowerCase().includes(q))&&(!f.price.length||f.price.includes(p.price))&&(f.maxPrice===undefined||COST[p.price]<=f.maxPrice)&&(f.walk>=15||p.mins<=f.walk)&&placeBudgetMatch(s,k)!==false}).sort((a,b)=>r.indexOf(a)-r.indexOf(b));}
export function activeTab(s:State):Tab|undefined {if(s.screen==='explore'){const prev=s.hist[s.hist.length-1];if(prev&&TAB_OF[prev])return TAB_OF[prev];}return TAB_OF[s.screen];}
export type InputField='email'|'pw'|'friendQ'|'mapQ'|'circleQ'|'resetEmail'|'customText'|'visitSpend';
export type SimpleAction = 'back'|'home'|'togglePw'|'login'|'signup'|'forgot'|'sendReset'|'toFriends'|'toMap'|'editInterests'|'saveInterests'|'friendsAdd'|'filters'|'closeSheet'|'clearFilters'|'plan'|'hangContinue'|'findMatch'|'finishMatch'|'goSolo'|'otherCircle'|'notifyMe'|'confirmMeetup'|'budget'|'editBudget'|'custom'|'saveBudget'|'circles'|'friendsTab'|'saveCircle'|'logout'|'clearToast'|'requestContactSync'|'allowContactSync'|'cancelContactSync'|'editAvailability'|'saveAvailability';
export type Action = {type:SimpleAction}|{type:'selectPhoneContact';contact:PhoneContact}|{type:'availabilityInput';field:'date'|'time';value:string}|{type:'availabilityMinutes'|'maxPrice';value:number}|{type:'removeFriend';id:PersonId}|{type:'budgetTier';category:BudgetInterest;value:BudgetTier}|{type:'input';field:InputField;value:string}|{type:'go';screen:Screen}|{type:'tab';screen:Tab}|{type:'place';id:PlaceId}|{type:'interest'|'draftInterest';value:string}|{type:'onboardFriend'|'circleMember';id:PersonId}|{type:'finishOnboard';skip?:boolean}|{type:'mode';value:'solo'|'friends'}|{type:'hangCircle'|'editCircle';id:CircleId}|{type:'frequency';value:Frequency}|{type:'preset'|'step'|'walk';value:number}|{type:'calendarAdded';value:number}|{type:'price';value:Price}|{type:'mapView';value:'map'|'list'}|{type:'toggle';field:'notif'}|{type:'toast';message:string};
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
 const p=PLACES[s.place];
 const error=windowError(s,s.availability,parseInt(p.dur.replace(/\D/g,'')));
 const window=availabilityWindow(s.availability);
 if(error||!window){if(s.screen!=='availability')beginAvailability(s,'outing');s.availabilityError=error;return;}
 const {start,end}=window,amount=parseMoney(s.visitSpend)??COST[p.price];
 const plan:Plan={p:s.place,when:windowLabel(start,end),cal:false,startAt:start.toISOString(),endAt:end.toISOString(),placeName:p.name,description:p.tag,amount,...(friend?{w:friend}:{})};
 s.plans.unshift(plan);
 s.lastVisit=p.name+' · '+plan.when;
 enter(s,friend?'meetup':'confirmed',s.screen==='availability');
}
export function reduce(state:State,a:Action):State {
 const s:State=JSON.parse(JSON.stringify(state));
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
 case 'onboardFriend':s.onboardFriends=flip(s.onboardFriends,a.id);break;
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
 case 'requestContactSync':s.contactPromptOpen = true;break;
 case 'allowContactSync':s.contactPromptOpen = false;s.contactsSynced = true;notify(s, 'Four sample friends available.');break;
 case 'cancelContactSync':s.contactPromptOpen = false;break;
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
 case 'clearFilters':s.filter={price:[],walk:15};s.mapQ='';break;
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
  s.availabilityError=windowError(s,s.availabilityDraft,profile?30:parseInt(PLACES[s.place].dur.replace(/\D/g,'')));
  if(!profile&&s.visitSpend.trim()&&parseMoney(s.visitSpend)===null)s.availabilityError||='Enter a planned amount of $0 or more.';
  if(s.availabilityError)break;
  s.availability={...s.availabilityDraft};
  if(profile){s.screen=s.hist.pop()||'profile';notify(s,'Availability saved.');}
  else if(s.mode==='solo')confirm(s);
  else enter(s,'hangCircles');
  break;
 }
 case 'maxPrice':s.filter.maxPrice=a.value>=50?undefined:a.value;s.filter.price=[];break;
 case 'hangCircle':s.hangCircles=flip(s.hangCircles,a.id);break;
 case 'findMatch':if(s.screen!=='hangCircles'||!s.hangCircles.length)break;s.matchWith=null;s.matching=true;enter(s,'match');break;
 case 'finishMatch':if(s.screen!=='match'||!s.matching)break;s.matching=false;s.matchWith=s.hangCircles.flatMap(id=>circle(s,id).members).find(k=>WANTS[k]?.includes(s.place))||null;if(!s.matchWith)enter(s,'noMatch',true);break;
 case 'goSolo':if(s.screen==='noMatch'||s.screen==='hangout')confirm(s);break;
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
 case 'circleMember':s.circleDraft=flip(s.circleDraft,a.id);break;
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
 case 'logout':return fresh();
 case 'toast':notify(s,a.message);break;
 case 'clearToast':s.toast='';break;
 }
 return s;
}
