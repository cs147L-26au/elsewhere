#!/usr/bin/env node
'use strict';
/** Pure-model checks; no device, network or credentials required. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ts=require('typescript');
const ROOT=path.resolve(__dirname,'..');
function readModule(name){
 const file=path.join(ROOT,'src','elsewhere',name+'.ts');
 const compiled=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,reportDiagnostics:true,compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,strict:true}});
 const errors=(compiled.diagnostics||[]).filter(d=>d.category===ts.DiagnosticCategory.Error);
 assert.equal(errors.length,0,`Syntax errors in ${name}`);
 const m={exports:{}};new Function('require','module','exports',compiled.outputText)(id=>id.startsWith('./')?readModule(id.slice(2)):require(id),m,m.exports);return m.exports;
}
const M=readModule('model'),B=readModule('balanced');
let passed=0;
function test(name,fn){fn();passed++;console.log('PASS '+name);}
function steps(s,...actions){return actions.reduce(M.reduce,s);}
function solo(id='matcha'){return steps(M.fresh(),{type:'home'},{type:'place',id},{type:'plan'},{type:'mode',value:'solo'},{type:'hangContinue'},{type:'saveAvailability'});}
function addFriend(s,id,name){
 return steps(s,{type:'friendsAdd'},{type:'selectPhoneContact',contact:{id,name}},{type:'finishOnboard'});
}
test('fresh profiles start with no fabricated people, visits, or matches',()=>{
 const s=M.fresh();
 assert.equal(M.PLACE_IDS.length,5);
 assert.equal(s.screen,'login');
 assert.deepEqual(s.friends,[]);
 assert.deepEqual(s.visits,[]);
 assert.ok(s.circles.every(circle=>circle.members.length===0));
 assert.equal(s.matchWith,null);
});
test('separate fresh sessions and immutable reducer',()=>{const a=M.fresh(),copy=JSON.stringify(a),b=M.reduce(a,{type:'interest',value:'Art'});assert.equal(JSON.stringify(a),copy);assert.deepEqual(b.interests,['Art']);assert.deepEqual(M.fresh().interests,[]);});
test('login validation and cleared password',()=>{let s=M.reduce(M.fresh(),{type:'login'});assert.equal(s.screen,'login');assert.ok(s.loginErr);s=steps(s,{type:'input',field:'email',value:'romina@example.com'},{type:'login'});assert.equal(s.loginErr,'Enter your password.');s=steps(s,{type:'input',field:'pw',value:'demo-only'},{type:'login'});assert.equal(s.screen,'interests');assert.equal(s.pw,'');assert.equal(M.displayName(s),'Romina');});
test('password visibility is local state',()=>{let s=M.reduce(M.fresh(),{type:'togglePw'});assert.equal(s.showPw,true);s=M.reduce(s,{type:'togglePw'});assert.equal(s.showPw,false);});
test('reset sheet never pretends to send an email',()=>{let s=steps(M.fresh(),{type:'forgot'},{type:'sendReset'});assert.equal(s.sheet,'forgot');assert.equal(s.resetError,true);s=steps(s,{type:'input',field:'resetEmail',value:'test@example.com'},{type:'sendReset'});assert.equal(s.sheet,null);assert.match(s.toast,/no reset email is sent/);});
test('onboarding saves selected interests and a chosen friend',()=>{
 let s=steps(M.fresh(),{type:'signup'},{type:'toFriends'});assert.equal(s.intErr,true);
 s=steps(s,{type:'interest',value:'Art'},{type:'toFriends'},
  {type:'selectPhoneContact',contact:{id:'maya',name:'Maya'}},{type:'finishOnboard'});
 assert.equal(s.screen,'home');assert.ok(s.friends.includes('contact:maya'));assert.deepEqual(s.interests,['Art']);
});
test('skipping onboarding discards pending friend selections',()=>{
 const s=steps(M.fresh(),{type:'signup'},{type:'interest',value:'Food'},{type:'toFriends'},
  {type:'selectPhoneContact',contact:{id:'jess',name:'Jess'}},{type:'finishOnboard',skip:true});
 assert.equal(s.screen,'home');assert.deepEqual(s.friends,[]);assert.deepEqual(s.importedContacts,{});
});
test('adding an existing friend does not create duplicates',()=>{
 const s=addFriend(addFriend(M.fresh(),'tom','Tom'),'tom','Tom');
 assert.equal(s.screen,'friends');assert.deepEqual(s.friends,['contact:tom']);
});
test('interest editing uses a draft and supports cancel',()=>{let s=steps(M.fresh(),{type:'interest',value:'Art'},{type:'tab',screen:'profile'},{type:'editInterests'},{type:'draftInterest',value:'Food'},{type:'back'});assert.deepEqual(s.interests,['Art']);s=steps(s,{type:'editInterests'},{type:'draftInterest',value:'Food'},{type:'saveInterests'});assert.deepEqual(s.interests,['Art','Food']);assert.equal(s.screen,'profile');});
test('cannot save an empty interest selection',()=>{let s=steps(M.fresh(),{type:'interest',value:'Art'},{type:'editInterests'},{type:'draftInterest',value:'Art'},{type:'saveInterests'});assert.equal(s.intErr,true);assert.deepEqual(s.interests,['Art']);});
test('recommendations use the original interest tags',()=>{let s=steps(M.fresh(),{type:'interest',value:'Food'});assert.equal(M.ranked(s)[0],'matcha');assert.equal(M.reason(s,'matcha'),'Because you like Food');assert.deepEqual(new Set(M.ranked(s)),new Set(M.PLACE_IDS));});
test('search, price and walking filters compose and reset',()=>{let s=steps(M.fresh(),{type:'price',value:'Free'});assert.deepEqual(new Set(M.visiblePlaces(s)),new Set(['gallery','golf','cattown']));s=M.reduce(s,{type:'walk',value:10});assert.deepEqual(M.visiblePlaces(s),[]);s=steps(s,{type:'clearFilters'},{type:'input',field:'mapQ',value:'book'});assert.deepEqual(M.visiblePlaces(s),['bookstore']);s=M.reduce(s,{type:'clearFilters'});assert.equal(s.filter.walk,60);assert.equal(M.visiblePlaces(s).length,5);});
test('walking filter caps results at 60 minutes and makes shorter limits meaningful',()=>{
 let s=M.fresh();
 s.nearbyIds=['osm:sixty','osm:over-sixty'];
 const place=(name,mins)=>({name,mins,price:'Free',tag:'Park',cat:'act',dur:'About 30 min',address:'',coordinates:{latitude:0,longitude:0}});
 s.venues={'osm:sixty':place('Sixty-minute park',60),'osm:over-sixty':place('Over-sixty-minute park',61)};
 assert.deepEqual(M.visiblePlaces(s),['osm:sixty']);
 s=M.reduce(s,{type:'walk',value:30});
 assert.deepEqual(M.visiblePlaces(s),[]);
});
test('accessibility filter includes only places marked accessible and resets with other filters',()=>{
 let s=M.fresh();
 assert.equal(s.filter.accessibleOnly,false);
 s.nearbyIds=['osm:accessible','osm:limited'];
 const place=(name,access)=>({name,mins:5,price:'Free',tag:'Cafe',cat:'food',dur:'About 30 min',address:'',coordinates:{latitude:0,longitude:0},access});
 s.venues={'osm:accessible':place('Accessible cafe','yes'),'osm:limited':place('Limited-access cafe','limited')};
 s=steps(s,{type:'accessibility',value:true});
 assert.deepEqual(new Set(M.visiblePlaces(s,true)),new Set(['bookstore','osm:accessible']));
 s=M.reduce(s,{type:'maxPrice',value:0});
 assert.deepEqual(M.visiblePlaces(s,true),['osm:accessible']);
 s=steps(s,{type:'input',field:'mapQ',value:'accessible'},{type:'clearFilters'});
 assert.equal(s.filter.accessibleOnly,false);
 assert.equal(s.filter.maxPrice,undefined);
 assert.equal(s.mapQ,'');
});
test('calendar exports carry the confirmed slot and actual venue address',()=>{
 const {googleCalendarUrl,calendarFile}=readModule('calendarExport');
 const plan={...solo().plans[0],startAt:'2026-12-02T18:30:00.000Z',endAt:'2026-12-02T19:30:00.000Z',description:'Coffee, tea; or\na snack'};
 const address=M.PLACES[plan.p].address;
 const url=new URL(googleCalendarUrl(plan));
 assert.equal(url.origin,'https://calendar.google.com');
 assert.equal(url.searchParams.get('dates'),'20261202T183000Z/20261202T193000Z');
 assert.equal(url.searchParams.get('location'),address);
 const ics=calendarFile(plan,new Date('2026-12-01T00:00:00Z'));
 assert.ok(ics.includes('DTSTART:20261202T183000Z\r\n'));
 assert.ok(ics.includes('DTEND:20261202T193000Z\r\n'));
 assert.ok(ics.includes('DESCRIPTION:Coffee\\, tea\\; or\\na snack\r\n'));
 assert.ok(ics.includes('LOCATION:'+address.replaceAll(',','\\,')+'\r\n'));
});
test('filter sheet closes before navigating back',()=>{let s=steps(M.fresh(),{type:'home'},{type:'toMap'},{type:'filters'},{type:'back'});assert.equal(s.sheet,null);assert.equal(s.screen,'discover');});
test('detail tab context is retained',()=>{let s=steps(M.fresh(),{type:'home'},{type:'place',id:'gallery'});assert.equal(M.activeTab(s),'home');s=steps(s,{type:'tab',screen:'discover'},{type:'place',id:'matcha'});assert.equal(M.activeTab(s),'discover');});
test('solo confirmation saves the selected slot and planned cost',()=>{
 const s=solo(),plan=s.plans[0];
 assert.equal(s.screen,'confirmed');assert.equal(s.visits.length,0);
 assert.equal(s.plans.length,1);assert.equal(plan.p,'matcha');assert.equal(plan.amount,8);
 assert.equal(Date.parse(plan.endAt)-Date.parse(plan.startAt),60*60*1000);
 assert.equal(s.budget.spent.weekly.food,15);
});
test('repeated solo confirmation does not double count',()=>{const s=solo(),next=steps(s,{type:'hangContinue'},{type:'goSolo'},{type:'confirmMeetup'});assert.equal(next.visits.length,s.visits.length);assert.equal(next.plans.length,1);});
test('a free plan adds no spending',()=>{let s=solo('gallery');assert.equal(M.budgetCalc(s).spent,25);assert.equal(s.visits.length,0);});
test('unconfigured matching never returns a match and still allows a solo plan',()=>{
 let s=steps(M.fresh(),{type:'place',id:'golf'},{type:'plan'},{type:'hangContinue'},{type:'saveAvailability'},
  {type:'findMatch'},{type:'finishMatch'},{type:'confirmMeetup'});
 assert.equal(s.screen,'hangCircles');
 assert.match(s.toast,/unavailable/);
 assert.equal(s.matchWith,null);
 assert.equal(s.plans.length,0);
 s=M.reduce(s,{type:'goSolo'});
 assert.equal(s.screen,'confirmed');
 assert.equal(s.plans.length,1);
});
test('default remaining amount is period-specific',()=>{let s=M.fresh();assert.equal(M.budgetCalc(s).rem,25);s=M.reduce(s,{type:'frequency',value:'daily'});assert.equal(M.budgetCalc(s).rem,5);s=M.reduce(s,{type:'frequency',value:'monthly'});assert.equal(M.budgetCalc(s).rem,100);});
test('budget edits preserve independent periods',()=>{let s=steps(M.fresh(),{type:'budget'},{type:'editBudget'},{type:'preset',value:75},{type:'saveBudget'});assert.equal(s.screen,'budgetDone');assert.equal(s.budget.amt.weekly,75);assert.equal(s.budget.amt.daily,10);assert.equal(s.budget.amt.monthly,200);assert.equal(s.lastSave,50);});
test('budget edit cancel does not overwrite saved budget',()=>{let s=steps(M.fresh(),{type:'budget'},{type:'editBudget'},{type:'preset',value:75},{type:'back'});assert.equal(s.budget.amt.weekly,50);assert.equal(s.screen,'budget');});
test('dollar limits accept zero, decimals and reject invalid input',()=>{
 let s=steps(M.fresh(),{type:'editBudget'},{type:'custom'},{type:'input',field:'customText',value:'-4'},{type:'saveBudget'});
 assert.equal(s.budErr,true);
 s=steps(s,{type:'input',field:'customText',value:'22.50'},{type:'saveBudget'});assert.equal(s.budget.amt.weekly,22.5);
 s=steps(s,{type:'editBudget'},{type:'frequency',value:'daily'});assert.equal(s.draft,10);assert.equal(s.customText,'10');
 s=steps(s,{type:'preset',value:0},{type:'saveBudget'});assert.equal(s.budget.amt.daily,0);
});
function circleFixture(){
 const s=addFriend(addFriend(M.fresh(),'tom','Tom'),'sarah','Sarah');
 return steps(s,{type:'editCircle',id:'friends'},{type:'circleMember',id:'contact:tom'},
  {type:'circleMember',id:'contact:sarah'},{type:'saveCircle'});
}
test('circle edit save keeps membership exclusive',()=>{
 const s=steps(circleFixture(),{type:'editCircle',id:'close'},{type:'circleMember',id:'contact:tom'},{type:'saveCircle'});
 assert.equal(s.screen,'circlesDone');assert.equal(M.circleOf(s,'contact:tom'),'Close Friends');
 assert.deepEqual(M.circle(s,'friends').members,['contact:sarah']);
});
test('circle editing supports cancel',()=>{
 const s=steps(circleFixture(),{type:'circles'},{type:'editCircle',id:'close'},
  {type:'circleMember',id:'contact:tom'},{type:'back'});
 assert.deepEqual(M.circle(s,'close').members,[]);assert.ok(M.circle(s,'friends').members.includes('contact:tom'));
});
test('manual availability saves without calendar sign-in',()=>{
 let s=steps(M.fresh(),{type:'tab',screen:'profile'},{type:'editAvailability'},{type:'availabilityInput',field:'date',value:'2020-02-30'},{type:'saveAvailability'});
 assert.equal(s.screen,'availability');assert.match(s.availabilityError,/future/);
 s=steps(s,{type:'back'},{type:'editAvailability'},{type:'availabilityMinutes',value:90},{type:'saveAvailability'});
 assert.equal(s.screen,'profile');assert.equal(s.availability.minutes,90);
});
test('planned spending allows zero and prevents overlapping outings',()=>{
 let s=steps(M.fresh(),{type:'place',id:'matcha'},{type:'plan'},{type:'mode',value:'solo'},{type:'hangContinue'},{type:'input',field:'visitSpend',value:'0'},{type:'saveAvailability'});
 assert.equal(s.plans[0].amount,0);
 s=steps(s,{type:'plan'},{type:'mode',value:'solo'},{type:'hangContinue'},{type:'saveAvailability'});
 assert.equal(s.plans.length,1);assert.match(s.availabilityError,/overlaps/);
});
test('circle preview and saved rosters agree, and removal clears memberships',()=>{
 let s=steps(circleFixture(),{type:'editCircle',id:'close'},{type:'circleMember',id:'contact:tom'});
 const preview=M.previewCircles(s);
 assert.deepEqual(preview[0].members,['contact:tom']);assert.deepEqual(preview[1].members,['contact:sarah']);
 s=steps(s,{type:'saveCircle'});assert.deepEqual(s.circles,preview);
 s=steps(s,{type:'removeFriend',id:'contact:tom'});assert.equal(s.friends.includes('contact:tom'),false);assert.ok(s.circles.every(c=>!c.members.includes('contact:tom')));
});
test('dollar price cap keeps free outings and clears cleanly',()=>{
 let s=steps(M.fresh(),{type:'maxPrice',value:0});
 assert.deepEqual(new Set(M.visiblePlaces(s)),new Set(['gallery','golf','cattown']));
 s=steps(s,{type:'clearFilters'});assert.equal(s.filter.maxPrice,undefined);
});
test('profile map toggle and settings are local',()=>{let s=steps(M.fresh(),{type:'mapView',value:'list'},{type:'toggle',field:'notif'});assert.equal(s.mapView,'list');assert.equal(s.notif,false);assert.match(s.toast,/Prototype/);});
test('logout resets mock session without leaving credentials',()=>{let s=steps(solo(),{type:'input',field:'pw',value:'unused'},{type:'logout'});assert.deepEqual(s,M.fresh());});
test('balanced headings preserve text before measurements exist',()=>{assert.equal(B.balancedLines('One two three',[],330),'One two three');});
test('balanced headings minimize width without adding lines',()=>{const text='Good to see you again.',parts=B.candidates(text);const widths=parts.items.map(x=>x.text.length*10);const out=B.balancedLines(text,widths,150);assert.equal(out.split('\n').length,2);assert.equal(out.replace(/\n/g,' '),text);assert.ok(out.split('\n').every(x=>x.length*10<=150));assert.equal(B.balancedLines(text,widths,400),text);});
test('all native modules parse and every bundled photo resolves',()=>{const source=path.join(ROOT,'src','elsewhere');for(const name of fs.readdirSync(source).filter(x=>/\.tsx?$/.test(x))){const result=ts.transpileModule(fs.readFileSync(path.join(source,name),'utf8'),{fileName:name,reportDiagnostics:true,compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React}});assert.equal((result.diagnostics||[]).filter(x=>x.category===ts.DiagnosticCategory.Error).length,0,name);}const a=fs.readFileSync(path.join(source,'assets.ts'),'utf8');for(const match of a.matchAll(/require\(['"]([^'"]+)['"]\)/g))assert.ok(fs.existsSync(path.resolve(source,match[1])),match[1]);});
test('budget preferences filter Discover without changing calendar plans',()=>{const base=solo();const s=M.reduce(base,{type:'budgetTier',category:'arts',value:1});assert.ok(!M.visiblePlaces(s).includes('bookstore'));assert.ok(M.visiblePlaces(s).includes('gallery'));assert.deepEqual(s.plans,base.plans);assert.equal(base.budgetPrefs.arts,2);assert.ok(M.visiblePlaces(M.reduce(s,{type:'budgetTier',category:'arts',value:2})).includes('bookstore'));});
test('phone contacts are selected once, can join a circle, and are removed locally',()=>{
 const id='contact:test-id';
 const pick={type:'selectPhoneContact',contact:{id:'test-id',name:'  Test Contact  '}};
 let s=steps(M.fresh(),{type:'friendsAdd'},pick,pick);
 assert.deepEqual(s.onboardFriends,[id]);
 assert.equal(M.person(s,id).name,'Test Contact');
 s=steps(s,{type:'finishOnboard'},{type:'editCircle',id:'close'},{type:'circleMember',id},{type:'saveCircle'});
 assert.ok(s.friends.includes(id));
 assert.equal(M.circleOf(s,id),'Close Friends');
 s=steps(s,{type:'removeFriend',id});
 assert.ok(!s.friends.includes(id));
 assert.ok(s.circles.every(circle=>!circle.members.includes(id)));
 assert.deepEqual(s.importedContacts,{});
});
test('a cancelled phone contact import leaves no name in session state',()=>{
 const pick={type:'selectPhoneContact',contact:{id:'test-id',name:'Test Contact'}};
 assert.deepEqual(steps(M.fresh(),pick).importedContacts,{});
 let s=steps(M.fresh(),{type:'friendsAdd'},pick,{type:'back'});
 assert.deepEqual(s.onboardFriends,[]);
 assert.deepEqual(s.importedContacts,{});
 s=steps(s,{type:'friendsAdd'},pick,{type:'finishOnboard',skip:true});
 assert.deepEqual(s.importedContacts,{});
});
test('local profile persists interests, circles, preferences and availability without credentials',()=>{
 const {localProfile,parseLocalProfile}=readModule('storage');
 const state=steps(circleFixture(),{type:'interest',value:'Art'},{type:'budgetTier',category:'arts',value:4},
  {type:'tab',screen:'profile'},{type:'editAvailability'},{type:'availabilityMinutes',value:90},{type:'saveAvailability'},
  {type:'input',field:'pw',value:'unpersisted'});
 const saved=JSON.stringify(localProfile(state));
 assert.ok(!saved.includes('unpersisted'));
 const profile=parseLocalProfile(saved);
 assert.equal(profile.availability.minutes,90);
 assert.equal(profile.budgetPrefs.arts,4);
 assert.deepEqual(profile.interests,['Art']);
 assert.deepEqual(profile.circles,state.circles);
});
const N=readModule('nearby');
const mapElements=[
 {type:'node',id:1,lat:37.4247,lon:-122.1693,tags:{name:'Cafe',amenity:'cafe',opening_hours:'Mo-Fr 08:00-18:00','addr:housenumber':'459','addr:street':'Lagunita Dr'}},
 {type:'way',id:2,center:{lat:37.425,lon:-122.17},tags:{name:'Garden',leisure:'garden',fee:'no'}},
 {type:'relation',id:3,center:{lat:37.427,lon:-122.17},tags:{name:'Museum',tourism:'museum'}},
 {type:'node',id:4,lat:37.4248,lon:-122.1693,tags:{name:'Cafe',amenity:'cafe'}},
];
test('Overpass yields real venue IDs and centers, hours and addresses, with deduplication',()=>{
 const venues=N.parseVenues(mapElements,N.STANFORD);
 assert.deepEqual(venues.map(([id])=>id),['osm:node:1','osm:way:2','osm:relation:3']);
 assert.equal(venues[0][1].address,'459 Lagunita Dr');
 assert.equal(venues[0][1].hours,'Mo-Fr 08:00-18:00');
 assert.deepEqual(venues[1][1].coordinates,{latitude:37.425,longitude:-122.17});
 assert.equal(venues[0][1].price,null);
});
test('Stanford Discover shows photographed venues alongside live results',()=>{
 const s=M.fresh();
 const liveId='osm:node:100',duplicateId='osm:node:101';
 s.venues[liveId]={...M.PLACES.golf,name:'Meyer Green',mins:1,photo:undefined};
 s.venues[duplicateId]={...M.PLACES.bookstore,photo:undefined};
 s.nearbyIds=[liveId,duplicateId];
 const discover=M.visiblePlaces(s,true);
 assert.ok(discover.slice(0,3).every(id=>M.placeById(s,id).photo));
 assert.ok(discover.includes(liveId));
 assert.ok(!discover.includes(duplicateId));
 assert.deepEqual(M.visiblePlaces({...s,mapQ:'Meyer'},true),[liveId]);
 assert.equal(M.placeById(s,liveId).photo,undefined);
 s.venues[liveId].coordinates={latitude:37.425614,longitude:-122.167564};
 assert.equal(M.placeById(s,liveId).photo.filename,'Stanford_outdoor_concert.jpg');
 assert.ok(!M.visiblePlaces(s).includes('bookstore'));
});
test('forecast changes ranking while budget and search filters still apply',()=>{
 const venues=N.parseVenues(mapElements,N.STANFORD);
 const s={...M.fresh(),venues:Object.fromEntries(venues),nearbyIds:venues.map(([id])=>id)};
 const weather={current:{time:100,temperature_2m:68,precipitation:0,weather_code:0,is_day:1},
  hourly:{time:[3600],precipitation_probability:[0],weather_code:[0]}};
 s.weather=N.assessWeather(weather);
 assert.equal(s.weather.condition,'Sunny');
 assert.equal(N.assessWeather({...weather,current:{...weather.current,is_day:0}}).condition,'Clear');
 assert.equal(N.assessWeather({...weather,current:{...weather.current,weather_code:2}}).condition,'Partly cloudy');
 assert.equal(M.ranked(s)[0],'osm:way:2');
 weather.hourly.precipitation_probability[0]=80;
 s.weather=N.assessWeather(weather);
 assert.equal(M.ranked(s)[0],'osm:node:1');
 assert.deepEqual(M.visiblePlaces(M.reduce(s,{type:'maxPrice',value:0})),['osm:way:2']);
 assert.deepEqual(M.visiblePlaces(M.reduce(s,{type:'input',field:'mapQ',value:'museum'})),['osm:relation:3']);
 const confirmed=steps(s,{type:'place',id:'osm:node:1'},{type:'plan'},{type:'mode',value:'solo'},
  {type:'hangContinue'},{type:'saveAvailability'});
 const plan=confirmed.plans[0];
 assert.equal(plan.location,'459 Lagunita Dr');
 assert.equal(plan.amount,undefined);
 assert.equal(new URL(readModule('calendarExport').googleCalendarUrl(plan)).searchParams.get('location'),plan.location);
});
async function testCache(){
 const original=globalThis.fetch;
 try{
  let calls=0;
  globalThis.fetch=async()=>{calls++;return {ok:true,json:async()=>({elements:mapElements})};};
  const storage={read:async()=>null,write:async()=>{}};
  const result=await N.nearbyVenues(N.STANFORD,storage);
  assert.equal(result.value.length,3);
  assert.equal((await N.nearbyVenues(N.STANFORD,storage)).stale,false);
  assert.equal(calls,1);
  const garden={...mapElements[1],tags:{...mapElements[1].tags,wikidata:'Q42'}};
  const cafe={...mapElements[0],tags:{...mapElements[0].tags,wikimedia_commons:'File:Example_cafe.jpg'}};
  const linked=N.parseVenues([garden,cafe],N.STANFORD);
  const callsByHost=[];
  globalThis.fetch=async(url)=>{
   const endpoint=new URL(url);
   callsByHost.push(endpoint.hostname);
   if(endpoint.hostname==='www.wikidata.org'){
    assert.equal(endpoint.searchParams.get('ids'),'Q42');
    return {ok:true,json:async()=>({entities:{Q42:{claims:{P18:[{mainsnak:{datavalue:{value:'Example garden.jpg'}}}]}}}})};
   }
   assert.match(endpoint.searchParams.get('titles'),/Example garden/);
   return {ok:true,json:async()=>({query:{pages:[
    {title:'File:Example cafe.jpg',imageinfo:[{thumburl:'https://thumb.wikimedia.org/cafe.jpg',thumbmime:'image/jpeg',extmetadata:{Artist:{value:'<a>Author</a>'},LicenseShortName:{value:'CC BY 4.0'}}}]},
    {title:'File:Example garden.jpg',imageinfo:[{thumburl:'https://upload.wikimedia.org/garden.jpg',thumbmime:'image/jpeg',extmetadata:{Artist:{value:'Author'},LicenseShortName:{value:'Unknown'}}}]},
   ]}})};
  };
  const photos=await N.nearbyPhotos(linked,storage);
  assert.equal(photos['osm:node:1'].author,'Author');
  assert.equal(photos['osm:node:1'].licenseLabel,'CC BY 4.0');
  assert.equal(photos['osm:way:2'],undefined);
  assert.deepEqual(await N.nearbyPhotos(linked,storage),photos);
  assert.deepEqual(callsByHost,['www.wikidata.org','commons.wikimedia.org']);
  passed++;console.log('PASS venue photos resolve linked files and entities, validate licenses, and reuse results');
  globalThis.fetch=async()=>{throw new Error('offline');};
  const saved={read:async()=>JSON.stringify({at:0,value:result.value}),write:async()=>{}};
  assert.equal((await N.nearbyVenues({latitude:37.43,longitude:-122.17},saved)).stale,true);
  passed++;console.log('PASS venue caching reuses fresh data and retains stale results offline');
 }finally{globalThis.fetch=original;}
}
testCache().then(()=>console.log(`\n${passed} tests passed. These checks do not replace native/device testing.`))
 .catch(error=>{console.error(error);process.exitCode=1;});
