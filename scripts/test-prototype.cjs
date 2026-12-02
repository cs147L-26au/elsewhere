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
function finding(id='golf',circle='close'){return steps(M.fresh(),{type:'home'},{type:'place',id},{type:'plan'},{type:'hangContinue'},{type:'saveAvailability'},...(circle==='close'?[]:[{type:'hangCircle',id:'close'},{type:'hangCircle',id:circle}]),{type:'findMatch'});}
test('original demo fixtures and defaults',()=>{const s=M.fresh();assert.equal(M.PLACE_IDS.length,5);assert.equal(Object.keys(M.PEOPLE).length,8);assert.equal(s.screen,'login');assert.equal(s.budget.freq,'weekly');assert.equal(M.visitStats(s).places,3);assert.equal(s.visits.length,6);assert.deepEqual(M.circle(s,'close').members,['jake','lynn']);});
test('separate fresh sessions and immutable reducer',()=>{const a=M.fresh(),copy=JSON.stringify(a),b=M.reduce(a,{type:'interest',value:'Art'});assert.equal(JSON.stringify(a),copy);assert.deepEqual(b.interests,['Art']);assert.deepEqual(M.fresh().interests,[]);});
test('login validation and cleared password',()=>{let s=M.reduce(M.fresh(),{type:'login'});assert.equal(s.screen,'login');assert.ok(s.loginErr);s=steps(s,{type:'input',field:'email',value:'romina@example.com'},{type:'login'});assert.equal(s.loginErr,'Enter your password.');s=steps(s,{type:'input',field:'pw',value:'demo-only'},{type:'login'});assert.equal(s.screen,'interests');assert.equal(s.pw,'');assert.equal(M.displayName(s),'Romina');});
test('password visibility is local state',()=>{let s=M.reduce(M.fresh(),{type:'togglePw'});assert.equal(s.showPw,true);s=M.reduce(s,{type:'togglePw'});assert.equal(s.showPw,false);});
test('reset sheet never pretends to send an email',()=>{let s=steps(M.fresh(),{type:'forgot'},{type:'sendReset'});assert.equal(s.sheet,'forgot');assert.equal(s.resetError,true);s=steps(s,{type:'input',field:'resetEmail',value:'test@example.com'},{type:'sendReset'});assert.equal(s.sheet,null);assert.match(s.toast,/no reset email is sent/);});
test('signup, interests validation, friends and home',()=>{let s=steps(M.fresh(),{type:'signup'},{type:'toFriends'});assert.equal(s.intErr,true);s=steps(s,{type:'interest',value:'Art'},{type:'toFriends'},{type:'onboardFriend',id:'maya'},{type:'finishOnboard'});assert.equal(s.screen,'home');assert.ok(s.friends.includes('maya'));assert.deepEqual(s.interests,['Art']);});
test('skipping friend onboarding does not add pending selections',()=>{let s=steps(M.fresh(),{type:'signup'},{type:'interest',value:'Food'},{type:'toFriends'},{type:'onboardFriend',id:'jess'},{type:'finishOnboard',skip:true});assert.equal(s.screen,'home');assert.ok(!s.friends.includes('jess'));});
test('adding an existing friend does not create duplicates',()=>{let s=steps(M.fresh(),{type:'friendsAdd'},{type:'onboardFriend',id:'tom'},{type:'finishOnboard'});assert.equal(s.screen,'friends');assert.equal(s.friends.filter(x=>x==='tom').length,1);});
test('interest editing uses a draft and supports cancel',()=>{let s=steps(M.fresh(),{type:'interest',value:'Art'},{type:'tab',screen:'profile'},{type:'editInterests'},{type:'draftInterest',value:'Food'},{type:'back'});assert.deepEqual(s.interests,['Art']);s=steps(s,{type:'editInterests'},{type:'draftInterest',value:'Food'},{type:'saveInterests'});assert.deepEqual(s.interests,['Art','Food']);assert.equal(s.screen,'profile');});
test('cannot save an empty interest selection',()=>{let s=steps(M.fresh(),{type:'interest',value:'Art'},{type:'editInterests'},{type:'draftInterest',value:'Art'},{type:'saveInterests'});assert.equal(s.intErr,true);assert.deepEqual(s.interests,['Art']);});
test('recommendations use the original interest tags',()=>{let s=steps(M.fresh(),{type:'interest',value:'Food'});assert.equal(M.ranked(s)[0],'matcha');assert.equal(M.reason(s,'matcha'),'Because you like Food');assert.deepEqual(new Set(M.ranked(s)),new Set(M.PLACE_IDS));});
test('search, price and walking filters compose and reset',()=>{let s=steps(M.fresh(),{type:'price',value:'Free'});assert.deepEqual(M.visiblePlaces(s),['gallery','golf','cattown']);s=M.reduce(s,{type:'walk',value:10});assert.deepEqual(M.visiblePlaces(s),[]);s=steps(s,{type:'clearFilters'},{type:'input',field:'mapQ',value:'book'});assert.deepEqual(M.visiblePlaces(s),['bookstore']);s=M.reduce(s,{type:'clearFilters'});assert.equal(M.visiblePlaces(s).length,5);});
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
 assert.equal(s.screen,'confirmed');assert.equal(s.visits.length,6);
 assert.equal(s.plans.length,1);assert.equal(plan.p,'matcha');assert.equal(plan.amount,8);
 assert.equal(Date.parse(plan.endAt)-Date.parse(plan.startAt),60*60*1000);
 assert.equal(s.budget.spent.weekly.food,15);
});
test('repeated solo confirmation does not double count',()=>{const s=solo(),next=steps(s,{type:'hangContinue'},{type:'goSolo'},{type:'confirmMeetup'});assert.equal(next.visits.length,s.visits.length);assert.equal(next.plans.length,1);});
test('a free plan adds no spending',()=>{let s=solo('gallery');assert.equal(M.budgetCalc(s).spent,25);assert.equal(s.visits.length,6);});
test('friend matching is limited to the selected circle',()=>{let s=M.reduce(finding(),{type:'finishMatch'});assert.equal(s.screen,'match');assert.equal(s.matchWith,'jake');assert.equal(s.matching,false);s=M.reduce(s,{type:'confirmMeetup'});assert.equal(s.screen,'meetup');assert.equal(s.plans[0].w,'jake');assert.equal(s.visits.length,6);});
test('friend confirmation is protected from duplicate taps',()=>{let s=steps(finding(),{type:'finishMatch'},{type:'confirmMeetup'},{type:'confirmMeetup'});assert.equal(s.plans.length,1);assert.equal(s.visits.length,6);});
test('no match and empty circle follow original fallback',()=>{let s=steps(finding('bookstore'),{type:'finishMatch'});assert.equal(s.screen,'noMatch');assert.equal(s.matchWith,null);s=M.reduce(s,{type:'goSolo'});assert.equal(s.screen,'confirmed');assert.equal(s.plans.length,1);s=M.reduce(finding('golf','acq'),{type:'finishMatch'});assert.equal(s.screen,'noMatch');});
test('cancelled matching ignores its delayed callback',()=>{let s=steps(finding(),{type:'back'});assert.equal(s.screen,'hangCircles');assert.equal(s.matching,false);s=M.reduce(s,{type:'finishMatch'});assert.equal(s.screen,'hangCircles');assert.equal(s.matchWith,null);});
test('choose another circle after no match',()=>{let s=steps(finding('bookstore'),{type:'finishMatch'},{type:'otherCircle'},{type:'hangCircle',id:'friends'},{type:'findMatch'},{type:'finishMatch'});assert.equal(s.matchWith,'tom');});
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
test('circle edit save keeps membership exclusive',()=>{let s=steps(M.fresh(),{type:'editCircle',id:'close'},{type:'circleMember',id:'tom'},{type:'saveCircle'});assert.equal(s.screen,'circlesDone');assert.ok(M.circle(s,'close').members.includes('tom'));assert.ok(!M.circle(s,'friends').members.includes('tom'));assert.equal(M.circleOf(s,'tom'),'Close Friends');});
test('circle editing supports cancel',()=>{let s=steps(M.fresh(),{type:'circles'},{type:'editCircle',id:'close'},{type:'circleMember',id:'tom'},{type:'back'});assert.deepEqual(M.circle(s,'close').members,['jake','lynn']);assert.ok(M.circle(s,'friends').members.includes('tom'));});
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
 let s=steps(M.fresh(),{type:'editCircle',id:'close'},{type:'circleMember',id:'tom'});
 const preview=M.previewCircles(s);
 assert.deepEqual(preview[0].members,['jake','lynn','tom']);assert.deepEqual(preview[1].members,['sarah']);
 s=steps(s,{type:'saveCircle'});assert.deepEqual(s.circles,preview);
 s=steps(s,{type:'removeFriend',id:'tom'});assert.equal(s.friends.includes('tom'),false);assert.ok(s.circles.every(c=>!c.members.includes('tom')));
});
test('dollar price cap keeps free outings and clears cleanly',()=>{
 let s=steps(M.fresh(),{type:'maxPrice',value:0});
 assert.deepEqual(M.visiblePlaces(s),['gallery','golf','cattown']);
 s=steps(s,{type:'clearFilters'});assert.equal(s.filter.maxPrice,undefined);
});
test('profile map toggle and settings are local',()=>{let s=steps(M.fresh(),{type:'mapView',value:'list'},{type:'toggle',field:'notif'});assert.equal(s.mapView,'list');assert.equal(s.notif,false);assert.match(s.toast,/Prototype/);});
test('logout resets mock session without leaving credentials',()=>{let s=steps(solo(),{type:'input',field:'pw',value:'unused'},{type:'logout'});assert.deepEqual(s,M.fresh());});
test('balanced headings preserve text before measurements exist',()=>{assert.equal(B.balancedLines('One two three',[],330),'One two three');});
test('balanced headings minimize width without adding lines',()=>{const text='Good to see you again.',parts=B.candidates(text);const widths=parts.items.map(x=>x.text.length*10);const out=B.balancedLines(text,widths,150);assert.equal(out.split('\n').length,2);assert.equal(out.replace(/\n/g,' '),text);assert.ok(out.split('\n').every(x=>x.length*10<=150));assert.equal(B.balancedLines(text,widths,400),text);});
test('all native modules parse and every bundled photo resolves',()=>{const source=path.join(ROOT,'src','elsewhere');for(const name of fs.readdirSync(source).filter(x=>/\.tsx?$/.test(x))){const result=ts.transpileModule(fs.readFileSync(path.join(source,name),'utf8'),{fileName:name,reportDiagnostics:true,compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React}});assert.equal((result.diagnostics||[]).filter(x=>x.category===ts.DiagnosticCategory.Error).length,0,name);}const a=fs.readFileSync(path.join(source,'assets.ts'),'utf8');for(const match of a.matchAll(/require\(['"]([^'"]+)['"]\)/g))assert.ok(fs.existsSync(path.resolve(source,match[1])),match[1]);});
test('budget preferences filter Discover without changing calendar plans',()=>{const base=solo();const s=M.reduce(base,{type:'budgetTier',category:'arts',value:1});assert.ok(!M.visiblePlaces(s).includes('bookstore'));assert.ok(M.visiblePlaces(s).includes('gallery'));assert.deepEqual(s.plans,base.plans);assert.equal(base.budgetPrefs.arts,2);assert.ok(M.visiblePlaces(M.reduce(s,{type:'budgetTier',category:'arts',value:2})).includes('bookstore'));});
test('contact permission cancel, allow, add and logout',()=>{let s=steps(M.fresh(),{type:'friendsAdd'},{type:'requestContactSync'},{type:'cancelContactSync'});assert.equal(s.contactsSynced,false);assert.equal(s.contactPromptOpen,false);s=steps(s,{type:'requestContactSync'},{type:'allowContactSync'},{type:'onboardFriend',id:'maya'},{type:'finishOnboard'});assert.equal(s.contactsSynced,true);assert.equal(s.screen,'friends');assert.equal(s.friends.filter(x=>x==='maya').length,1);assert.equal(M.reduce(s,{type:'logout'}).contactsSynced,false);});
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
test('the demo matcher never treats an imported contact as interested',()=>{
 const id='contact:test-id';
 const pick={type:'selectPhoneContact',contact:{id:'test-id',name:'Jake'}};
 let s=steps(M.fresh(),{type:'friendsAdd'},pick,{type:'finishOnboard'},
  {type:'editCircle',id:'acq'},{type:'circleMember',id},{type:'saveCircle'},
  {type:'place',id:'golf'},{type:'plan'},{type:'hangContinue'},{type:'saveAvailability'},
  {type:'hangCircle',id:'close'},{type:'hangCircle',id:'acq'},{type:'findMatch'},{type:'finishMatch'});
 assert.equal(s.screen,'noMatch');
 assert.equal(s.matchWith,null);
 s=M.reduce(s,{type:'logout'});
 assert.deepEqual(s.importedContacts,{});
});
console.log(`\n${passed} tests passed. These checks do not replace native/device testing.`);
