import React from 'react';
import {AccessibilityInfo, Alert, BackHandler, Keyboard, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, Share, StatusBar, View, type NativeEventSubscription, type ViewStyle} from 'react-native';
import {C} from './theme';
import {Icon,type IconName} from './icons';
import {Avatar,AvatarStack,Badge,Brand,BubbleIcon,Button,Card,Check,Chip,Col,ErrorMessage,Field,H2,Heading,Link,Picture,Ring,Round,Row,Segments,T,Tap,Toggle,TierSlider,DollarSlider,WalkingSlider} from './ui';
import {PRICE_DESCRIPTIONS,PRICE_LABELS,type BudgetInterest,type BudgetTier} from './pricing';
import {DetailMap,VisitMap} from './maps';
import {STANFORD,localWeather,nearbyVenues,type Coordinates,type LocalStorage} from './nearby';
import {localProfile,parseLocalProfile,type LocalProfile} from './storage';
import {googleCalendarUrl} from './calendarExport';
import {COST,PLACE_IDS,FREQ,FREQUENCIES,INTERESTS,placeById,isPlaceAccessible,activeTab,availabilityLabel,budgetCalc,circle,circleOf,displayName,fresh,money,person,previewCircles,ranked,reason,reduce,visiblePlaces,visitStats,why,type Action,type SimpleAction,type Frequency,type Plan,type PhoneContact,type Place,type PersonId,type PlaceId,type Screen,type State,type Tab} from './model';
import type {ElsewhereAuthUser} from './supabase';

import {addEventToGoogleCalendar,formatFreeSlot,getTodayFreeSlot,GoogleCalendarError} from './googleCalendar';

export interface ElsewhereProps {
 topInset?:number;
 bottomInset?:number;
 initialState?:State;
 storage?:LocalStorage;
 locate?:()=>Promise<Coordinates>;
 onPickPhoneContact?:()=>Promise<PhoneContact|null>;
 onExportCalendar?:(plan:Plan)=>void|Promise<void>;
 authUser?:ElsewhereAuthUser|null;
 authLoading?:boolean;
 authSetupError?:string;
 onSignIn?:(email:string,password:string)=>Promise<ElsewhereAuthUser>;
 onSignUp?:(firstName:string,lastName:string,email:string,password:string)=>Promise<{user:ElsewhereAuthUser|null;requiresEmailConfirmation:boolean}>;
 onResetPassword?:(email:string)=>Promise<void>;
 onSignOut?:()=>Promise<void>;
 googleToken?:string|null;
 googleAuthConfigured?:boolean;
 googleAuthError?:string;
 onConnectGoogle?:()=>void|Promise<void>;
 onDisconnectGoogle?:()=>void|Promise<void>;
}
interface ElsewhereViewState extends State {
 locationStatus:string;
 personalLocation:boolean;
 profileReady:boolean;
 storageError:boolean;
 keyboardVisible:boolean;
 pickingContact:boolean;
 contactPickerError:string;
 manualContactName:string;
 authMode:'signIn'|'signUp';
 firstName:string;
 lastName:string;
 confirmPassword:string;
 authBusy:boolean;
 authError:string;
 authNotice:string;
 resetRequestError:string;
 calendarStatus:string;
 calendarError:string;
 calendarLoading:boolean;
 addingCalendarPlan:boolean;
 calendarNeedsReconnect:boolean;
}
const initialCalendarState={
 calendarStatus:'',calendarError:'',calendarLoading:false,addingCalendarPlan:false,calendarNeedsReconnect:false,
};
const NAV: [Tab,IconName,string][]=[['home','house','Home'],['discover','compass','Discover'],['circles','users','Circles'],['budget','wallet','Budget'],['profile','user','Profile']];
const BODY:Partial<Record<Screen,{top:number;gap:number}>>={login:{top:16,gap:20},interests:{top:20,gap:20},onFriends:{top:8,gap:16},home:{top:16,gap:16},discover:{top:6,gap:12},explore:{top:12,gap:14},hangout:{top:8,gap:10},hangCircles:{top:12,gap:12},match:{top:16,gap:16},noMatch:{top:16,gap:16},meetup:{top:28,gap:18},confirmed:{top:16,gap:16},budget:{top:20,gap:16},editBudget:{top:10,gap:12},budgetDone:{top:16,gap:16},friends:{top:16,gap:16},circles:{top:16,gap:16},editCircle:{top:12,gap:12},circlesDone:{top:16,gap:16},profile:{top:12,gap:18},editInterests:{top:12,gap:20}};
const BUDGET_CATEGORIES:{key:BudgetInterest;title:string;sub:string;icon:IconName}[]=[
 {key:'food',title:'Food & Drinks',sub:'Meals, coffee & treats',icon:'utensils-crossed'},
 {key:'activities',title:'Activities',sub:'Entertainment & experiences',icon:'ticket'},
 {key:'outdoors',title:'Outdoors',sub:'Nature & adventures',icon:'trees'},
 {key:'arts',title:'Arts & Culture',sub:'Museums, exhibits & shows',icon:'palette'},
 {key:'wellness',title:'Wellness',sub:'Self-care & relaxation',icon:'heart'},
];
/** A native implementation of the 21 original demo screens. No HTML/WebView. */
export default class ElsewhereApp extends React.Component<ElsewhereProps,ElsewhereViewState>{
 state:ElsewhereViewState={...(this.props.initialState??fresh()),...initialCalendarState,locationStatus:'',personalLocation:false,profileReady:!this.props.storage,storageError:false,keyboardVisible:false,pickingContact:false,contactPickerError:'',manualContactName:'',authMode:'signIn',firstName:'',lastName:'',confirmPassword:'',authBusy:false,authError:'',authNotice:'',resetRequestError:''};
 private contactPickerRequest=0;
 private calendarSession=0;
 private availabilityRequest=0;
 private postingCalendarEvent=false;
 private backSubscription?:NativeEventSubscription;
 private keyboardSubscriptions:NativeEventSubscription[]=[];
 private location=STANFORD;
 private locationRequest=0;
 private refreshTimer?:ReturnType<typeof setInterval>;
 private profileSnapshot='';
 private savedProfile:LocalProfile|null=null;
 private profileStorageKey='profile-v1';
 private activeAuthUserId:string|null=null;
 private profileLoadedUserId:string|null=null;
 private profileQueue=Promise.resolve();
 private mounted=false;
 private toastTimer?:ReturnType<typeof setTimeout>;
 componentDidMount(){
  this.mounted=true;
  if(this.props.authUser)this.activateAuthUser(this.props.authUser);
  if(Platform.OS==='web'){
   window.addEventListener('keydown',this.handleEscape);
   document.addEventListener('focusin',this.handleWebFocus);
   document.addEventListener('focusout',this.handleWebFocus);
  }else{
   this.backSubscription=BackHandler.addEventListener('hardwareBackPress',()=>{if(this.state.sheet||this.state.hist.length||this.state.matching){this.send({type:'back'});return true;}return false;});
   this.keyboardSubscriptions=[
    Keyboard.addListener(Platform.OS==='ios'?'keyboardWillShow':'keyboardDidShow',()=>this.setState({keyboardVisible:true})),
    Keyboard.addListener('keyboardDidHide',()=>this.setState({keyboardVisible:false})),
   ];
   if(Keyboard.isVisible())this.setState({keyboardVisible:true});
  }
  if(this.props.googleToken)void this.refreshCalendar();
  if(this.state.screen==='home'||this.state.screen==='discover'){
   this.refreshNearby();
   this.refreshTimer=setInterval(this.refreshNearby,15*60*1000);
  }
 }
 componentWillUnmount(){
  this.mounted=false;
  this.locationRequest++;
  clearInterval(this.refreshTimer);
  if(Platform.OS==='web'){
   window.removeEventListener('keydown',this.handleEscape);
   document.removeEventListener('focusin',this.handleWebFocus);
   document.removeEventListener('focusout',this.handleWebFocus);
  }
  this.backSubscription?.remove();
  this.keyboardSubscriptions.forEach(subscription=>subscription.remove());
  clearTimeout(this.toastTimer);
  this.contactPickerRequest++;
  this.calendarSession++;
  this.availabilityRequest++;
 }
 handleEscape=(event:KeyboardEvent)=>{
  if(event.key==='Escape'&&(this.state.sheet||this.state.hist.length||this.state.matching))this.back();
 };
 handleWebFocus=(event:FocusEvent)=>{
  if(!window.matchMedia('(pointer: coarse)').matches)return;
  const next=event.type==='focusin'?event.target:event.relatedTarget;
  const keyboardVisible=next instanceof HTMLInputElement&&!['range','checkbox','radio','button','submit'].includes(next.type);
  if(keyboardVisible!==this.state.keyboardVisible)this.setState({keyboardVisible});
 };
 shareOuting=async(message:string)=>{
  try{
   if(Platform.OS!=='web')await Share.share({message});
   else if(navigator.share)await navigator.share({title:'Elsewhere',text:message});
   else{
    await navigator.clipboard.writeText(message);
    this.send({type:'toast',message:'Outing copied to clipboard.'});
   }
  }catch(error){
   if(!(error instanceof Error&&error.name==='AbortError'))this.send({type:'toast',message:'Could not share outing.'});
  }
 };
 removeFriend=(id:PersonId)=>{
  const title=`Remove ${person(this.state,id).name}?`;
  const message='They will also be removed from their circle.';
  const remove=()=>this.send({type:'removeFriend',id});
  if(Platform.OS==='web'){
   if(window.confirm(`${title}\n${message}`))remove();
   return;
  }
  Alert.alert(title,message,[{text:'Cancel',style:'cancel'},{text:'Remove',style:'destructive',onPress:remove}]);
 };
 pickContact=async()=>{
  if(!this.props.onPickPhoneContact||this.state.pickingContact)return;
  const request=++this.contactPickerRequest;
  this.setState({pickingContact:true,contactPickerError:''});
  try{
   const contact=await this.props.onPickPhoneContact();
   if(contact&&request===this.contactPickerRequest)this.send({type:'selectPhoneContact',contact});
  }catch(error){
   if(request===this.contactPickerRequest)this.setState({contactPickerError:error instanceof Error?error.message:'Could not open your contacts.'});
  }finally{
   if(request===this.contactPickerRequest)this.setState({pickingContact:false});
  }
 };
 private loadProfileForUser=async(userId:string,storageKey:string)=>{
  const storage=this.props.storage;
  if(!storage){
   if(this.activeAuthUserId===userId){
    this.profileLoadedUserId=userId;
    this.setState({profileReady:true,screen:'interests'});
   }
   return;
  }
  try{
   const value=await storage.read(storageKey);
   if(!this.mounted||this.activeAuthUserId!==userId)return;
   this.profileLoadedUserId=userId;
   const profile=value?parseLocalProfile(value):null;
   if(profile){
    this.savedProfile=profile;
    this.profileSnapshot=JSON.stringify(profile);
    this.setState({...profile,profileReady:true,screen:'home'});
   }else this.setState({profileReady:true,screen:'interests'});
  }catch{
   if(this.mounted&&this.activeAuthUserId===userId){
    this.profileLoadedUserId=userId;
    this.setState({profileReady:true,storageError:true,screen:'interests'});
   }
  }
 };
 private activateAuthUser=(user:ElsewhereAuthUser)=>{
  if(this.activeAuthUserId===user.id)return;
  this.activeAuthUserId=user.id;
  this.profileLoadedUserId=null;
  this.profileStorageKey=`profile-v1-${user.id}`;
  this.profileSnapshot='';
  this.savedProfile=null;
  this.profileQueue=Promise.resolve();
  this.setState({
   ...fresh(),
   ...initialCalendarState,
   screen:'interests',
   email:user.email??'',
   pw:'',
   profileReady:!this.props.storage,
   authMode:'signIn',
   firstName:user.firstName,
   lastName:user.lastName,
   confirmPassword:'',
   authBusy:false,
   authError:'',
   authNotice:'',
   resetRequestError:'',
  });
  void this.loadProfileForUser(user.id,this.profileStorageKey);
 };
 private deactivateAuthUser=()=>{
  if(!this.activeAuthUserId)return;
  this.activeAuthUserId=null;
  this.profileLoadedUserId=null;
  this.profileStorageKey='profile-v1';
  this.profileSnapshot='';
  this.savedProfile=null;
  this.setState({
   ...fresh(),
   ...initialCalendarState,
   screen:'login',
   profileReady:true,
   authMode:'signIn',
   firstName:'',
   lastName:'',
   confirmPassword:'',
   authBusy:false,
   authError:'',
   authNotice:'',
   resetRequestError:'',
  });
 };
 saveProfile=()=>{
  const storage=this.props.storage;
  if(!storage||!this.state.profileReady||!this.activeAuthUserId||this.profileLoadedUserId!==this.activeAuthUserId||['login','interests','onFriends'].includes(this.state.screen))return;
  const profile=localProfile(this.state);
  const snapshot=JSON.stringify(profile);
  if(snapshot===this.profileSnapshot)return;
  this.savedProfile=profile;
  this.profileSnapshot=snapshot;
  const storageKey=this.profileStorageKey;
  this.profileQueue=this.profileQueue.then(()=>storage.write(storageKey,snapshot)).catch(()=>{
   if(this.mounted)this.setState({storageError:true});
  });
 };
 refreshNearby=()=>{
  const origin=this.location;
  const request=++this.locationRequest;
  void nearbyVenues(origin,this.props.storage).then(({value,stale})=>{
   if(request!==this.locationRequest)return;
   this.setState(state=>({
    venues:{...state.venues,...Object.fromEntries(value)},
    nearbyIds:value.map(([id])=>id),
    locationStatus:stale?'Showing saved map results.':'',
   }));
  }).catch(()=>{
   if(request===this.locationRequest)this.setState({nearbyIds:null,locationStatus:'Live map results unavailable. Showing Stanford picks.'});
  });
  void localWeather(origin,this.props.storage).then(({value})=>{
   if(request===this.locationRequest)this.setState({weather:value});
  }).catch(()=>{
   if(request===this.locationRequest)this.setState({weather:null});
  });
 };
 useLocation=async()=>{
  if(!this.props.locate)return;
  this.setState({locationStatus:'Getting your location…'});
  try{
   const location=await this.props.locate();
   if(!this.mounted)return;
   this.location=location;
   this.setState({personalLocation:true,nearbyIds:null,weather:null,locationStatus:'Loading nearby places…'});
   this.refreshNearby();
  }catch{
   if(this.mounted)this.setState({locationStatus:'Location unavailable. Using Stanford.'});
  }
 };
 componentDidUpdate(previousProps:ElsewhereProps,previous:ElsewhereViewState){
  if(this.props.authUser?.id!==previousProps.authUser?.id){
   if(this.props.authUser)this.activateAuthUser(this.props.authUser);
   else this.deactivateAuthUser();
  }
  const browsing=this.state.screen==='home'||this.state.screen==='discover';
  const wasBrowsing=previous.screen==='home'||previous.screen==='discover';
  if(browsing&&!wasBrowsing){
   this.refreshNearby();
   this.refreshTimer=setInterval(this.refreshNearby,15*60*1000);
  }else if(!browsing&&wasBrowsing)clearInterval(this.refreshTimer);
  this.saveProfile();
  if(this.state.toastSerial!==previous.toastSerial){clearTimeout(this.toastTimer);if(this.state.toast){AccessibilityInfo.announceForAccessibility(this.state.toast);this.toastTimer=setTimeout(()=>this.send({type:'clearToast'}),2600);}}

  if(previous.screen==='onFriends'&&this.state.screen!=='onFriends'){
   this.contactPickerRequest++;
   if(this.state.pickingContact||this.state.contactPickerError||this.state.manualContactName)this.setState({pickingContact:false,contactPickerError:'',manualContactName:''});
  }
  if(this.props.googleToken!==previousProps.googleToken){
   this.calendarSession++;
   this.availabilityRequest++;
   this.postingCalendarEvent=false;
   this.setState(initialCalendarState);
   if(this.props.googleToken)void this.refreshCalendar();
  }
 }
 send=(a:Action)=>this.setState(s=>({...s,...reduce(s,a)}));
 action=(type:SimpleAction)=>()=>this.send({type});
 back=()=>this.send({type:'back'});
 home=()=>this.send({type:'home'});
 openPlace=(id:PlaceId)=>this.send({type:'place',id});
 backButton=()=> <Round icon="chevron-left" onPress={this.back} label="Back"/>;
 closeButton=()=> <Round icon="x" onPress={this.home} label="Close"/>;
 input=(field:Extract<Action,{type:'input'}>['field'])=>(value:string)=>this.send({type:'input',field,value});
 refreshCalendar=async()=>{
  const token=this.props.googleToken;
  if(!token)return;
  const request=++this.availabilityRequest;
  this.setState({calendarLoading:true,calendarError:''});
  try{
   const slot=await getTodayFreeSlot(token);
   if(request!==this.availabilityRequest)return;
   this.setState({calendarStatus:slot?formatFreeSlot(slot):'No one-hour opening on your primary calendar today (9 AM–9 PM).',calendarNeedsReconnect:false});
  }catch(error){
   if(request!==this.availabilityRequest)return;
   this.setState({
    calendarStatus:'',
    calendarError:error instanceof Error?error.message:'Could not check Google Calendar availability.',
    calendarNeedsReconnect:error instanceof GoogleCalendarError&&error.status===401,
   });
  }finally{
   if(request===this.availabilityRequest)this.setState({calendarLoading:false});
  }
 };
 addToCalendar=async(plan:Plan)=>{
  const token=this.props.googleToken;
  if(!token||plan.cal||this.postingCalendarEvent||this.state.calendarNeedsReconnect)return;
  const session=this.calendarSession;
  this.postingCalendarEvent=true;
  this.setState({addingCalendarPlan:true,calendarError:''});
  try{
   await addEventToGoogleCalendar(token,plan);
   if(session!==this.calendarSession)return;
   this.setState(state=>{
    const index=state.plans.findIndex(p=>p.p===plan.p&&p.startAt===plan.startAt);
    return {...state,...reduce(state,{type:'calendarAdded',value:index})};
   });
  }catch(error){
   if(session!==this.calendarSession)return;
   this.setState({
    calendarError:error instanceof Error?error.message:'Could not add the outing to Google Calendar.',
    calendarNeedsReconnect:error instanceof GoogleCalendarError&&error.status===401,
   });
  }finally{
   if(session===this.calendarSession){
    this.postingCalendarEvent=false;
    this.setState({addingCalendarPlan:false});
   }
  }
 };
 openGoogleEvent=async(plan:Plan)=>{
  try{
   await Linking.openURL(googleCalendarUrl(plan));
  }catch{
   this.send({type:'toast',message:'Could not open Google Calendar.'});
  }
 };
 exportCalendar=async(plan:Plan)=>{
  try{
   await this.props.onExportCalendar?.(plan);
  }catch(error){
   if(!(error instanceof Error&&error.name==='AbortError'))this.send({type:'toast',message:'Could not download the calendar event.'});
  }
 };
 calendarAction(plan:Plan|undefined){
  if(!plan)return null;
  const s=this.state;
  return <Col gap={6} style={{paddingVertical:4}}>
   {plan.cal?<T size={12} color={C.mute}>Added to Google Calendar</T>:<>
    <Button ghost icon="calendar-plus" onPress={()=>void this.openGoogleEvent(plan)}>Open in Google Calendar</Button>
    {this.props.googleToken&&!s.calendarNeedsReconnect
     ?s.addingCalendarPlan?<T size={12} color={C.mute} accessibilityLiveRegion="polite">Saving to your connected calendar…</T>
      :<Link onPress={()=>void this.addToCalendar(plan)}>Save to connected Google Calendar</Link>
     :null}
   </>}
   {this.props.onExportCalendar?<Button ghost onPress={()=>void this.exportCalendar(plan)}>Export for phone calendar</Button>:null}
  </Col>;
 }
 directions=(mode:'walking'|'transit'|'driving'='walking')=>{
  const place=placeById(this.state,this.state.place);
  const url=`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(place.address?place.name+', '+place.address:`${place.coordinates.latitude},${place.coordinates.longitude}`)}&travelmode=${mode}`;
  void Linking.openURL(url).catch(()=>this.send({type:'toast',message:'Could not open directions.'}));
 };
 accessText=(id:PlaceId)=>{
  const access=placeById(this.state,id).access;
  return id==='bookstore'?'Accessible entrance paths':access==='yes'?'Wheelchair accessible':
   access==='limited'?'Limited wheelchair access':access==='no'?'Listed as wheelchair inaccessible':'Wheelchair access unknown';
 };
 isAccessible=(id:PlaceId)=>isPlaceAccessible(this.state,id);
 /** Small gray wheelchair icon, shown only for accessible places. No text. */
 accessLabel=(id:PlaceId,size=12)=>this.isAccessible(id)?<Icon name="accessibility" size={size} color={C.mute}/>:null;
 placeCardLabel=(id:PlaceId)=>`View ${placeById(this.state,id).name}. ${this.accessText(id)}`;
 priceLabel=(id:PlaceId)=>{
  const price=placeById(this.state,id).price;
  return price===null?'Price unavailable':price==='Free'?'Free':`Est. ${money(COST[price])}`;
 };
 venueImage=(place:Place,height:number,width?:number,radius=12)=>place.photo
  ?<Picture id={place.photo.url} height={height} radius={radius} style={width?{width}:undefined} label={place.photo.alt}/>
  :<View style={{height,width:width??'100%',borderRadius:radius,backgroundColor:C.sage2,alignItems:'center',justifyContent:'center'}}><Icon name={place.cat==='food'?'coffee':place.environment==='outdoor'?'trees':'map-pin'} size={Math.min(28,height/2)} color={C.plum}/></View>;
 weatherLabel(){
  const weather=this.state.weather;
  return weather?<T size={12} line={18} color={C.mute}>{weather.temperature}°F · {weather.condition}</T>:null;
 }
 signIn=async()=>{
  if(this.state.authBusy)return;
  const email=this.state.email.trim();
  if(!/^\S+@\S+\.\S+$/.test(email)){this.setState({authError:'Enter a valid email address.',authNotice:''});return;}
  if(!this.state.pw){this.setState({authError:'Enter your password.',authNotice:''});return;}
  if(!this.props.onSignIn){this.setState({authError:'Sign-in is unavailable. Configure Supabase first.'});return;}
  this.setState({authBusy:true,authError:'',authNotice:''});
  try{
   const user=await this.props.onSignIn(email,this.state.pw);
   this.activateAuthUser(user);
  }catch(error){
   this.setState({authError:error instanceof Error?error.message:'Could not sign in.'});
  }finally{
   if(this.mounted)this.setState({authBusy:false});
  }
 };
 signUp=async()=>{
  if(this.state.authBusy)return;
  const firstName=this.state.firstName.trim(),lastName=this.state.lastName.trim(),email=this.state.email.trim(),password=this.state.pw;
  if(!firstName||!lastName){this.setState({authError:'Enter your first and last name.',authNotice:''});return;}
  if(!/^\S+@\S+\.\S+$/.test(email)){this.setState({authError:'Enter a valid email address.',authNotice:''});return;}
  if(!password){this.setState({authError:'Enter a password.',authNotice:''});return;}
  if(password!==this.state.confirmPassword){this.setState({authError:'The passwords do not match.',authNotice:''});return;}
  if(!this.props.onSignUp){this.setState({authError:'Account creation is unavailable. Configure Supabase first.'});return;}
  this.setState({authBusy:true,authError:'',authNotice:''});
  try{
   const result=await this.props.onSignUp(firstName,lastName,email,password);
   if(result.user)this.activateAuthUser(result.user);
   else if(result.requiresEmailConfirmation){
    this.setState({
     authMode:'signIn',
     firstName:'',
     lastName:'',
     pw:'',
     confirmPassword:'',
     authNotice:'Account created. Check your email to confirm your address, then sign in.',
    });
   }else throw new Error('Supabase did not return an account. Please try again.');
  }catch(error){
   this.setState({authError:error instanceof Error?error.message:'Could not create your account.'});
  }finally{
   if(this.mounted)this.setState({authBusy:false});
  }
 };
 sendPasswordReset=async()=>{
  const email=this.state.resetEmail.trim();
  if(!/^\S+@\S+\.\S+$/.test(email)){this.setState({resetError:true,resetRequestError:''});return;}
  if(!this.props.onResetPassword){this.setState({resetRequestError:'Password reset is unavailable. Configure Supabase first.'});return;}
  this.setState({resetRequestError:''});
  try{
   await this.props.onResetPassword(email);
   this.send({type:'closeSheet'});
   this.send({type:'toast',message:'If an account exists for that email, a password reset link has been sent.'});
  }catch(error){
   this.setState({resetRequestError:error instanceof Error?error.message:'Could not send the password reset email.'});
  }
 };
 signOut=async()=>{
  try{
   if(!this.props.onSignOut)throw new Error('Sign-out is unavailable.');
   await this.props.onSignOut();
   this.deactivateAuthUser();
  }catch(error){
   this.setState({authError:error instanceof Error?error.message:'Could not sign out.'});
  }
 };
 renderLogin(){const s=this.state,signUp=s.authMode==='signUp';return <>
  <Brand/>
  <Heading title={signUp?'Create your account':'Good to see you again.'} sub={signUp?'Save your profile and pick up where you left off.':'Make free time feel less routine.'} subSize={15} subLine={22}/>
  <Picture id="f8f428" height={144} radius={24} label="Friends out exploring"/>
  {this.props.authLoading?<T color={C.mute}>Checking your account…</T>:<>
  <Card style={{borderRadius:24,padding:16,gap:8,marginBottom:16}}>
   {signUp?<>
    <T size={12} line={17} weight="bold" color={C.mute}>First name</T>
    <Field value={s.firstName} onChangeText={value=>this.setState({firstName:value,authError:''})} placeholder="First name" autoCapitalize="words" autoCorrect={false} autoComplete="given-name" accessibilityLabel="First name" testID="first-name"/>
    <T size={12} line={17} weight="bold" color={C.mute} style={{marginTop:4}}>Last name</T>
    <Field value={s.lastName} onChangeText={value=>this.setState({lastName:value,authError:''})} placeholder="Last name" autoCapitalize="words" autoCorrect={false} autoComplete="family-name" accessibilityLabel="Last name" testID="last-name"/>
   </>:null}
   <T size={12} line={17} weight="bold" color={C.mute}>Email</T>
   <Field icon="mail" value={s.email} onChangeText={value=>this.setState({email:value,authError:'',authNotice:''})} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" accessibilityLabel="Email" testID="email"/>
   <T size={12} line={17} weight="bold" color={C.mute} style={{marginTop:4}}>Password</T>
   <Field icon="lock" value={s.pw} onChangeText={value=>this.setState({pw:value,authError:''})} placeholder="••••••••" secureTextEntry={!s.showPw} autoCapitalize="none" autoCorrect={false} autoComplete={signUp?'new-password':'current-password'} accessibilityLabel="Password" testID="password" onSubmitEditing={()=>void(signUp?this.signUp():this.signIn())} returnKeyType="go" right={<Tap label={s.showPw?'Hide password':'Show password'} onPress={this.action('togglePw')}><Icon name={s.showPw?'eye':'eye-off'} size={18} color={C.mute}/></Tap>}/>
   {signUp?<><T size={12} line={17} weight="bold" color={C.mute} style={{marginTop:4}}>Confirm password</T><Field icon="lock" value={s.confirmPassword} onChangeText={value=>this.setState({confirmPassword:value,authError:''})} placeholder="Re-enter your password" secureTextEntry={!s.showPw} autoCapitalize="none" autoCorrect={false} autoComplete="new-password" accessibilityLabel="Confirm password" testID="confirm-password"/></>:null}
   {s.authError?<ErrorMessage>{s.authError}</ErrorMessage>:null}
   {s.authNotice?<T size={13} line={18} color={C.plum} accessibilityLiveRegion="polite">{s.authNotice}</T>:null}
   {this.props.authSetupError?<T size={12} line={17} color={C.mute}>{this.props.authSetupError}</T>:null}
   {!signUp?<Link onPress={this.action('forgot')} style={{marginTop:2,alignSelf:'flex-start'}}>Forgot password?</Link>:null}
  </Card>
  {signUp
   ?<Col gap={12}><Button onPress={()=>void this.signUp()}>{s.authBusy?'Creating account…':'Create account'}</Button><Link onPress={()=>this.setState({authMode:'signIn',authError:'',authNotice:'',pw:'',confirmPassword:''})} style={{alignSelf:'center'}}>Already have an account? Sign in</Link></Col>
   :<Col gap={12}><Button onPress={()=>void this.signIn()}>{s.authBusy?'Signing in…':'Sign in'}</Button><Button ghost onPress={()=>this.setState({authMode:'signUp',authError:'',authNotice:'',pw:'',confirmPassword:''})}>Create an account</Button></Col>}
  </>}
 </>;}
 renderInterests(edit=false){const s=this.state,selected=edit?s.intDraft:s.interests;return <>
  <Brand right={this.backButton()}/>
  <Heading title={edit?'Edit interests':'What are you into?'} sub={edit?"Tell us what you'd love to try.":"Pick a few things you'd love to try."}/>
  <Col gap={10}>{[0,2,4,6].map(i=><Row key={i} gap={10}>{INTERESTS.slice(i,i+2).map(([name,icon])=>{const on=selected.includes(name);return <Tap key={name} role="checkbox" selected={on} onPress={()=>this.send({type:edit?'draftInterest':'interest',value:name})} style={{flex:1,height:56,borderRadius:16,borderWidth:1,borderColor:on?C.pink:C.line,backgroundColor:on?C.blush2:C.card,flexDirection:'row',alignItems:'center',gap:8,paddingHorizontal:12}}><Icon name={icon} size={16} color={on?C.plum:'#302c30'}/><T size={14} line={18} weight="bold" color={on?C.plum:'#302c30'}>{name}</T></Tap>})}</Row>)}</Col>
  {edit&&s.intErr?<ErrorMessage>Keep at least one interest.</ErrorMessage>:null}
  <View style={{flex:1}}/>
  {edit?<Button onPress={this.action('saveInterests')}>Save interests</Button>:<Col gap={12}>{s.intErr?<ErrorMessage>Pick at least one interest to continue.</ErrorMessage>:<T size={13} line={20} color={C.mute}>{s.interests.length?s.interests.length+' selected. ':''}You can change these later.</T>}<Button onPress={this.action('toFriends')}>Continue → Choose Friends</Button></Col>}
 </>;}
 renderOnFriends(){
  const s=this.state,q=s.friendQ.toLowerCase();
  const phoneContacts=Object.keys(s.importedContacts??{}) as PersonId[];
  const list=phoneContacts.filter(id=>person(s,id).name.toLowerCase().includes(q)&&!s.friends.includes(id));
  const showList=phoneContacts.some(id=>!s.friends.includes(id));
  const addByName=()=>{
   const name=s.manualContactName.trim();
   if(!name)return;
   this.send({type:'selectPhoneContact',contact:{id:'manual:'+name.toLowerCase(),name}});
   this.setState({manualContactName:''});
  };
  return <>
  <Brand right={this.backButton()}/>
  <Heading title="Better with friends." sub="Add people you'd be open to exploring with."/>
  <Card style={{gap:12,padding:14}}>
   <T size={16} weight="bold">Add a friend</T>
   <Row gap={8}>
    <Field style={{flex:1,minWidth:0}} value={s.manualContactName} onChangeText={manualContactName=>this.setState({manualContactName})} placeholder="Friend’s name" accessibilityLabel="Friend’s name" maxLength={100} returnKeyType="done" onSubmitEditing={addByName}/>
    <Button label="Add by name" style={{width:72,height:48}} onPress={addByName}>Add</Button>
   </Row>
   {this.props.onPickPhoneContact?<Col gap={4} style={{paddingTop:8,borderTopWidth:1,borderTopColor:C.line}}>
    <Button ghost style={{minHeight:44}} onPress={()=>void this.pickContact()}>{s.pickingContact?'Opening contacts…':'Choose a phone contact'}</Button>
    {s.contactPickerError?<ErrorMessage>{s.contactPickerError}</ErrorMessage>:null}
   </Col>:null}
  </Card>

  {showList?<Field search icon="search" iconSize={18} style={{height:48,borderRadius:16}} value={s.friendQ} onChangeText={this.input('friendQ')} placeholder="Search selected friends…" accessibilityLabel="Search friends" autoCorrect={false}/>:null}
  {showList?(<Col gap={12}>{list.length?list.map(k=>{const on=s.onboardFriends.includes(k);return <Tap key={k} role="checkbox" selected={on} label={`${person(s,k).name}, ${on?'selected':'not selected'}`} onPress={()=>this.send({type:'onboardFriend',id:k})} style={{height:76,borderRadius:20,borderWidth:1,borderColor:on?C.pink:C.line,backgroundColor:on?C.blush:C.card,paddingVertical:10,paddingHorizontal:12,flexDirection:'row',alignItems:'center',gap:12}}><Avatar id={k}/><Col gap={0} style={{flex:1}}><T size={16} line={21} weight="bold">{person(s,k).name}</T><T size={13} line={18} color={C.mute}>{on?'Selected':'Not selected'}</T></Col><Check on={on}/></Tap>}):<T color={C.mute}>{s.addMode&&!q?'Everyone listed is already in your friends.':`No one matches “${s.friendQ}”.`}</T>}</Col>):null}
 </>;}
 renderOnFriendsFooter(){const s=this.state;return <Col gap={12} style={{paddingTop:16,paddingHorizontal:20,paddingBottom:20+Math.max(0,(this.props.bottomInset??0)-17),borderTopWidth:1,borderTopColor:'#e7e0dd',backgroundColor:C.bg}}><Button ghost onPress={s.addMode?this.back:()=>this.send({type:'finishOnboard',skip:true})}>{s.addMode?'Cancel':'Skip for now'}</Button><Button onPress={()=>this.send({type:'finishOnboard'})}>{s.addMode?'Add to friends':'Finish → Home'}{s.onboardFriends.length?` (${s.onboardFriends.length})`:''}</Button></Col>;}
 renderHome(){const s=this.state,stats=visitStats(s);return <>
  <Brand/><Heading title="Have an hour free?" sub="A little opening. A new possibility."/>
  {this.weatherLabel()}
  <Button onPress={this.action('toMap')}>Explore Nearby</Button>
  <Button ghost icon="calendar" onPress={()=>this.send({type:'tab',screen:'profile'})}>Calendar &amp; availability</Button>
  <Card onPress={()=>this.send({type:'tab',screen:'profile'})} style={{backgroundColor:C.sage,borderColor:C.sage}}><Row><BubbleIcon icon="map" color={C.plum} bg={C.card}/><Col gap={0} style={{flex:1}}><T size={15} line={20} weight="bold">Your map: {stats.places} places, {s.visits.length} visits</T><T size={12} line={17} color={C.mute}>See everywhere you've gone this month</T></Col><View style={{transform:[{rotate:'180deg'}]}}><Icon name="chevron-left" size={16} color={C.mute}/></View></Row></Card>
  <Row style={{justifyContent:'space-between'}}><H2>Quick picks for you</H2><Link onPress={this.action('editInterests')}>Edit interests</Link></Row>
  <Col gap={10}>{ranked(s,s.personalLocation?undefined:PLACE_IDS).slice(0,3).map(k=>{const p=placeById(s,k);return <Card key={k} onPress={()=>this.openPlace(k)} label={this.placeCardLabel(k)}><Row>{this.venueImage(p,76,78)}<Col gap={6} style={{flex:1}}><T serif size={20} line={26}>{p.name}</T><Row gap={6} style={{flexWrap:'wrap'}}><T size={12} line={17} color={C.mute}>~{p.mins} min walk · {this.priceLabel(k)}{this.isAccessible(k)?' ·':''}</T>{this.accessLabel(k)}</Row><T size={11} line={14} weight="bold" color={C.plum}>{reason(s,k)}</T></Col></Row></Card>})}</Col>
 </>;}
 renderDiscover(){const s=this.state,vis=visiblePlaces(s,!s.personalLocation),nf=Number(s.filter.maxPrice!==undefined)+Number(s.filter.walk<60)+Number(s.filter.accessibleOnly),{c}=visitStats(s),gk=vis.find(k=>!c[k])||vis[0],g=gk?placeById(s,gk):null;return <>
  <Brand/>
  <Heading title="Discover" sub="Browse places nearby. Tap one to see details."/>
  <Row style={{justifyContent:'space-between'}}><T size={12} color={C.mute}>{s.personalLocation?'Near you':'Near Stanford'}</T>
   {this.props.locate?<Link onPress={()=>void this.useLocation()}>Use my location</Link>:null}
  </Row>
  {s.locationStatus?<T size={12} color={C.mute}>{s.locationStatus}</T>:null}
  {this.weatherLabel()}
  <Field search icon="search" value={s.mapQ} onChangeText={this.input('mapQ')} placeholder="Search for places…" accessibilityLabel="Search for places" autoCorrect={false}/>
  <Button icon="sliders-horizontal" onPress={this.action('filters')} style={{minHeight:50}} label={nf?`Filters, ${nf} active`:'Filters'}>{nf?`Filters (${nf})`:'Filters'}</Button>
  {!s.mapQ&&!nf&&gk&&g?<><T size={12} line={17} weight="bold" color={C.mute} style={{marginBottom:-4}}>Picked for you · {reason(s,gk).replace('Because you like','you like')}</T><Card onPress={()=>this.openPlace(gk)} label={this.placeCardLabel(gk)} style={{gap:6}}>{this.venueImage(g,100)}<Row style={{justifyContent:'space-between'}}><T serif size={23} line={30}>{g.name}</T>{!c[gk]?<Badge>New to you</Badge>:null}</Row><Row gap={6} style={{flexWrap:'wrap'}}><T color={C.mute}>{g.tag} ~{g.mins} min walk · {this.priceLabel(gk)}{this.isAccessible(gk)?' ·':''}</T>{this.accessLabel(gk,14)}</Row></Card></>:null}
  <H2 size={16}>Nearby</H2>
  <Link size={11} onPress={()=>void Linking.openURL('https://www.openstreetmap.org/copyright')}>© OpenStreetMap contributors</Link>
  {vis.length?<Col gap={10}>{Array.from({length:Math.ceil(vis.length/2)},(_,i)=><Row key={i} gap={10} style={{alignItems:'stretch'}}>{vis.slice(i*2,i*2+2).map(k=>{const p=placeById(s,k);return <Card key={k} onPress={()=>this.openPlace(k)} label={this.placeCardLabel(k)} style={{padding:10,borderRadius:16,flex:1,gap:6}}>{this.venueImage(p,72,undefined,10)}<T size={14} line={18}>{p.name}</T><Row gap={4} style={{flexWrap:'wrap'}}><Icon name="clock" size={12} color={C.mute}/><T size={11} line={14} color={C.mute}>~{p.mins} min walk · {this.priceLabel(k)}{this.isAccessible(k)?' ·':''}</T>{this.accessLabel(k)}</Row><T size={11} line={14} weight="bold" color={c[k]?C.nav:C.plum}>{c[k]?'Been '+c[k]+'×':'New to you'}</T></Card>})}{i===Math.floor(vis.length/2)&&vis.length%2?<View style={{flex:1}}/>:null}</Row>)}</Col>:<Card style={{padding:20,alignItems:'center',gap:4}}><T color={C.mute} style={{textAlign:'center'}}>Nothing nearby matches.</T><Link onPress={this.action('clearFilters')} size={14}>Clear search and filters</Link></Card>}
 </>;}
 renderExplore(){const s=this.state,p=placeById(s,s.place),n=visitStats(s).c[s.place]||0,w=why(s,s.place);return <>
  <Brand right={this.backButton()}/>{this.venueImage(p,170,undefined,20)}
  <Col gap={4}><T serif accessibilityRole="header" size={30} line={36}>{p.name}</T><T color={C.mute}>{p.tag}</T>
   {p.photo?<Link onPress={()=>void Linking.openURL('https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(p.photo!.filename))}>Photo by {p.photo.author} · CC BY-SA {p.photo.license}</Link>:null}</Col>
  <Row gap={8} style={{flexWrap:'wrap',alignItems:'center'}}><Chip icon="map-pin">~{p.mins} min walk</Chip><Chip icon="wallet">{this.priceLabel(s.place)}</Chip><Chip icon="clock">{p.dur} on site</Chip>{this.isAccessible(s.place)?<Chip icon="accessibility">Accessible</Chip>:null}</Row>
  {w.length?<Row style={{backgroundColor:C.blush,borderRadius:16,paddingVertical:10,paddingHorizontal:12}}><Icon name="sparkles" size={16} color={C.plum}/><T size={13} line={18} weight="bold" color={C.plum} style={{flex:1}}>Picked for you because you like {w.join(' and ')}</T></Row>:null}
  <Card style={{gap:8}}><T size={14} line={19} weight="bold">Where it is</T><DetailMap id={s.place} place={p}/><T size={13} line={18} color={C.mute}>{p.address||'Address unavailable'} · {n?`You've been here ${n} time${n>1?'s':''}`:"You haven't been here yet"}</T></Card>
  {p.hours?<Card style={{gap:4}}><T weight="bold">Listed opening hours</T><T color={C.mute}>{p.hours}</T></Card>:null}
  <Card style={{gap:8}}><T weight="bold">Travel options</T><Row gap={14} style={{flexWrap:'wrap'}}>
   <Link onPress={()=>this.directions('walking')}>Walk</Link>
   <Link onPress={()=>this.directions('transit')}>Transit</Link>
   <Link onPress={()=>this.directions('driving')}>Drive</Link>
  </Row></Card>
  <Button onPress={this.action('plan')}>Plan a Visit</Button>
 </>;}
 placeSummary(mode:'vibe'|'match'|'solo'|'unmatched'='match'){
  const s=this.state,p=placeById(s,s.place),confirmed=s.screen==='confirmed'||s.screen==='meetup';
  return <Card style={{gap:8}}>
   {this.venueImage(p,100)}
   <T serif size={23} line={30}>{p.name}</T>
   <Row gap={8} style={{flexWrap:'wrap'}}>
    <Chip icon="map-pin">~{p.mins} min walk</Chip>
    {mode==='vibe'||mode==='unmatched'?<Chip icon="wallet">{this.priceLabel(s.place)}</Chip>:<Chip icon="clock">{confirmed?s.plans[0]?.when??availabilityLabel(s.availability):availabilityLabel(s.availability)}</Chip>}
    {mode==='vibe'?<Chip icon="clock">{p.dur} on site</Chip>:null}
   </Row>
  </Card>;
 }
 renderAvailability(){
  const s=this.state,a=s.availabilityDraft,profile=s.availabilityFrom==='profile';
  return <>
   <Brand right={this.backButton()}/><Heading title="When are you free?" sub={profile?'Set the time window for your next outing.':`Choose a time for ${placeById(s,s.place).name}. Include travel time.`}/>
   <Card style={{gap:10}}>
    <T weight="bold">Date</T>
    <Field value={a.date} onChangeText={value=>this.send({type:'availabilityInput',field:'date',value})} placeholder="YYYY-MM-DD" accessibilityLabel="Date, year-month-day" autoCorrect={false}/>
    <T weight="bold">Start time</T>
    <Field value={a.time} onChangeText={value=>this.send({type:'availabilityInput',field:'time',value})} placeholder="HH:MM (24-hour)" accessibilityLabel="Start time, 24-hour time" autoCorrect={false}/>
    <T weight="bold">Time available</T>
    <Segments items={[30,45,60,90,120].map(value=>({value,label:`${value}m`}))} value={a.minutes} onChange={value=>this.send({type:'availabilityMinutes',value})}/>
    {!profile?<><T weight="bold">Planned spending (optional)</T><Field value={s.visitSpend} onChangeText={this.input('visitSpend')} keyboardType="decimal-pad" placeholder="0.00" accessibilityLabel="Planned spending in dollars"/></>:null}
    <T color={C.mute}>{availabilityLabel(a)}</T>
    {s.availabilityError?<ErrorMessage>{s.availabilityError}</ErrorMessage>:null}
   </Card>
   <Button onPress={this.action('saveAvailability')}>{profile?'Save availability':s.mode==='solo'?'Confirm solo visit':'Choose a circle'}</Button>
  </>;
 }
 renderHangout(){const s=this.state;return <>
  <Brand right={this.backButton()}/><Heading title="Who would you like to go with?" sub="A little adventure nearby."/>
  {this.placeSummary('vibe')}
  <Card style={{gap:8}}><Col gap={0}><T size={16} line={21} weight="bold">Choose a vibe</T><T size={13} line={18} color={C.mute}>Pick how you want to play this one.</T></Col>
   {(['solo','friends'] as const).map(mode=>{const on=s.mode===mode;return <Tap key={mode} selected={on} onPress={()=>this.send({type:'mode',value:mode})} style={{height:64,flexDirection:'row',alignItems:'center',gap:12,paddingVertical:10,paddingHorizontal:12,borderRadius:16,borderWidth:1,borderColor:on?C.pink:C.line,backgroundColor:on?C.blush:C.card}}><BubbleIcon icon={mode==='solo'?'user':'users'} size={40} iconSize={18} bg={on?C.pink:C.sand}/><Col gap={0} style={{flex:1}}><T size={15} line={20} weight="bold">{mode==='solo'?'Go solo':'Pick a circle'}</T><T size={12} line={16} color={C.mute}>{mode==='solo'?'Keep it low-key and flexible.':'Review your circles. Live matching is unavailable.'}</T></Col>{on?<Check on size={20}/>:null}</Tap>})}
  </Card><Button onPress={this.action('hangContinue')}>Continue</Button>
 </>;}
 renderHangCircles(){const s=this.state;return <>
  <Brand right={this.backButton()}/><Heading title="Who are you open to seeing?" sub="Review who is in your circles."/>
  <Card style={{gap:12}}>{s.circles.map(c=>{const on=s.hangCircles.includes(c.id),names=c.members.map(k=>person(s,k).name),subtitle=names.length>3?names[0]+' + '+(names.length-1)+' more':names.join(', ')||'No one yet';return <Tap key={c.id} role="checkbox" selected={on} label={c.name} onPress={()=>this.send({type:'hangCircle',id:c.id})} style={{height:67,borderRadius:16,borderWidth:1,borderColor:on?C.pink:C.line,backgroundColor:on?C.blush:C.card,paddingVertical:10,paddingHorizontal:12,flexDirection:'row',alignItems:'center',gap:12}}><View style={{width:74}}>{c.members.length?<AvatarStack members={c.members.slice(0,3)} size={30}/>:<BubbleIcon icon="users" size={30} iconSize={14} bg={c.bg}/>}</View><Col gap={0} style={{flex:1,minWidth:0}}><T size={16} line={21} weight="bold">{c.name}</T><T size={13} line={18} color={C.mute}>{subtitle}</T></Col><Check on={on}/></Tap>})}</Card>
  {this.privacyNote('Friend matching is unavailable. Your availability stays on this device.')}
  <Button onPress={()=>this.send({type:'goSolo'})}>Continue solo</Button>
 </>;}
 privacyNote(text:string){return <Row gap={10} style={{backgroundColor:C.sage,borderRadius:16,padding:12}}><Icon name="lock" size={16} color={C.nav}/><T size={13} line={18} color={C.nav} style={{flex:1}}>{text}</T></Row>;}
 renderMatch(){const s=this.state,p=placeById(s,s.place);if(s.matching||!s.matchWith)return <><Heading title="Checking selected circles…"/><T color={C.mute} style={{textAlign:'center'}}>Looking for someone who also wants to try {p.name}.</T><Row gap={6}>{[0,1,2].map(i=><View key={i} style={{width:8,height:8,borderRadius:4,backgroundColor:C.pink,opacity:1-i*.25}}/>)}</Row></>;
 const f=person(s,s.matchWith),circleName=circleOf(s,s.matchWith);return <>
  <Brand right={this.closeButton()}/><Heading title="It's a match!" size={32} sub={`You and ${f.name} both want to try ${p.name}.`}/>
  <Row gap={26}><Col gap={4} style={{alignItems:'center'}}><Avatar id="you" size={60}/><T size={12} line={16} weight="bold" color={C.ink2}>You</T></Col><View style={{marginTop:-18}}><Icon name="heart" size={20} color={C.plum}/></View><Col gap={4} style={{alignItems:'center'}}><Avatar id={s.matchWith} size={60}/><T size={12} line={16} weight="bold" color={C.ink2}>{f.name}</T></Col><Badge icon="users" style={{marginTop:-18,alignSelf:'center'}}>{circleName}</Badge></Row>
  {this.placeSummary()}<Col gap={4}><Button onPress={this.action('confirmMeetup')}>Confirm meetup</Button><Button ghost onPress={this.home}>Not now</Button></Col>
 </>;}
 renderNoMatch(){const s=this.state,p=placeById(s,s.place),selected=s.hangCircles.map(id=>circle(s,id));return <>
  <Brand right={this.closeButton()}/><Heading title="No one's free for this one" sub={selected.some(c=>c.members.length)?`No one in your selected circles wants to try ${p.name} right now.`:'There are no friends in the selected circles yet.'}/>
  {this.placeSummary('unmatched')}{this.privacyNote('No one was told you were interested.')}
  <Col gap={4}><Button onPress={this.action('goSolo')}>Go solo instead</Button><Button ghost onPress={this.action('otherCircle')}>Change selected circles</Button><Button ghost icon="heart" onPress={this.action('notifyMe')}>Tell me if someone's in</Button></Col>
 </>;}
 renderMeetup(){const s=this.state,k=s.matchWith;if(!k)return this.renderNoMatch();const f=person(s,k),p=placeById(s,s.place),circleName=circleOf(s,k);return <>
  <Brand right={this.closeButton()}/><Heading title="Meetup confirmed" sub={`A little serendipity. You’re meeting ${f.name} for ${p.name}.`}/>
  {this.placeSummary()}<Row style={{backgroundColor:C.sage,borderRadius:16,paddingVertical:10,paddingHorizontal:12}}><Avatar id={k}/><Col gap={4} style={{alignItems:'flex-start'}}><Badge icon="users">{circleName}</Badge><T size={16} line={21} weight="bold">With {f.name} · confirmed</T></Col></Row>
  <Col gap={4}><Button onPress={()=>this.directions()}>Open directions</Button>{this.calendarAction(s.plans[0])}{s.calendarError?<ErrorMessage>{s.calendarError}</ErrorMessage>:null}<Button ghost onPress={this.home}>Done</Button></Col>
 </>;}
 renderConfirmed(){
  const s=this.state,p=placeById(s,s.place),plan=s.plans[0];
  return <>
   <Brand right={this.backButton()}/><Heading title="You're all set!" sub={`Your solo visit to ${p.name} is confirmed.`}/>
   {this.placeSummary('solo')}{plan?.amount!==undefined?<T size={13} line={20} color={C.mute}>{money(plan.amount)} in planned spending for this visit.</T>:null}
   <Col gap={8}><Button ghost icon="map-pin" onPress={()=>this.directions()}>View walking directions</Button>
    {plan?<Button ghost icon="share-2" onPress={()=>void this.shareOuting(`${plan.placeName} · ${plan.when}`)}>Share outing</Button>:null}
    {this.calendarAction(plan)}
    {s.calendarError?<ErrorMessage>{s.calendarError}</ErrorMessage>:null}
    <Button onPress={this.home}>Done</Button>
   </Col>
  </>;
 }
 periodSelector(){const s=this.state;return <Segments<Frequency> items={FREQUENCIES.map(k=>({value:k,label:FREQ[k].label}))} value={s.budget.freq} onChange={value=>this.send({type:'frequency',value})}/>;}
 budgetCategories(){const {sp}=budgetCalc(this.state);return <Col gap={8} style={{marginTop:8}}>{([['Food & Drinks',sp.food],['Activities',sp.act],['Other',sp.other]] as const).map(([label,n])=><Row key={label} style={{justifyContent:'space-between'}}><T size={14} line={18} weight="bold">{label}</T><T size={14} line={18} weight="bold" color={C.mute} style={{fontVariant:['tabular-nums']}}>{money(n)}</T></Row>)}</Col>;}
 /** NEW budget screen: one $ / $$ / $$$ / $$$$ slider per category. */
 renderBudget(){const s=this.state;return <>
    <Brand/>
    <Heading title="Your Budget" sub="Set your comfort zone for the things you love. We'll help you find experiences that fit."/>
    <View style={{height:1,backgroundColor:C.line}}/>
    <Row style={{justifyContent:'space-between'}}><H2 size={16}>Spending Preferences</H2><T size={13} line={18} color={C.mute}>Per person</T></Row>
    <Col gap={12}>{BUDGET_CATEGORIES.map(({key,title,sub,icon})=>{const tier=s.budgetPrefs[key];return <Card key={key} style={{gap:12,padding:16}}>
     <Row><BubbleIcon icon={icon}/><Col gap={0} style={{flex:1}}><T size={16} line={21} weight="bold">{title}</T><T size={13} line={18} color={C.mute}>{sub}</T></Col><Badge style={{paddingHorizontal:12,paddingVertical:6}}>{PRICE_LABELS[tier-1]}</Badge></Row>
     <TierSlider value={tier} labels={PRICE_LABELS} label={`${title} spending`} onChange={v=>this.send({type:'budgetTier',category:key,value:v as BudgetTier})}/>
     <T size={13} line={18} color={C.mute}>{PRICE_DESCRIPTIONS[tier-1]}</T>
    </Card>})}</Col>
    <Row gap={10} style={{backgroundColor:C.sage,borderRadius:16,padding:12}}><Icon name="heart" size={16} color={C.nav}/><T size={13} line={18} color={C.nav} style={{flex:1}}>Your preferences help us recommend places that match your interests and spending comfort.</T></Row>
   </>;}
 /** OLD donut screen, renamed. Still used by 'budgetDone'. */
 renderBudgetOverview(done=false){const s=this.state,B=budgetCalc(s),f=FREQ[B.f];return <>
  <Brand right={done?this.closeButton():undefined}/>
  <Heading title={done?'Budget updated':'Budget overview'} sub={done?`Your ${f.label.toLowerCase()} budget is set to ${money(B.amt)}. ${B.rem>=0?`You still have ${money(B.rem)} left for ${f.period}.`:`You're ${money(-B.rem)} over for ${f.period}.`}`:`Track your ${f.label.toLowerCase()} spending with a clear view of what’s left.`}/>
  {!done?this.periodSelector():null}
  <Card style={{gap:8}}><Row><BubbleIcon icon={done?'check':'wallet'}/><Col gap={0}><T size={16} line={21} weight="bold">{done?'Budget saved':f.title}</T><T size={13} line={18} color={C.mute}>{done&&s.lastSave!==null&&s.lastSave!==B.amt?`Was ${money(s.lastSave)}, now `:''}{money(B.amt)} {f.per}</T></Col></Row>{this.budgetSummary()}{this.budgetCategories()}</Card>
  {done?<Col gap={4}><Button onPress={this.action('budget')}>Done</Button><Button ghost onPress={this.home}>Home</Button></Col>:<Button onPress={this.action('editBudget')}>Edit Budget</Button>}
 </>;}
 budgetSummary(){
  const B=budgetCalc(this.state);
  return <Col gap={8}><Ring rem={B.rem} total={B.amt}/>
   <Row style={{justifyContent:'space-between'}}><T weight="bold">Spent + planned</T><T weight="bold">{money(B.spent)}</T></Row>
   {B.rem<0?<T color={C.mute}>Remaining: $0</T>:null}
  </Col>;
 }
 renderEditBudget(){
  const s=this.state,B=budgetCalc(s),f=FREQ[B.f],amount=s.draft??B.amt;
  const max=Math.max({daily:100,weekly:250,monthly:1000}[B.f],Math.ceil(amount));
  return <>
   <Brand right={this.backButton()}/><Heading title="Edit budget" sub="Choose a period, then slide to set your limit."/>
   <Card style={{gap:10}}>{this.periodSelector()}
    <Row style={{justifyContent:'space-between'}}><T weight="bold">{f.label} limit</T><T weight="bold" color={C.plum}>{s.draft===null?'—':money(amount)}</T></Row>
    <DollarSlider value={Math.round(amount)} max={max} label={`${f.label} limit in dollars`} onChange={value=>this.send({type:'preset',value})}/>
    <Link onPress={this.action('custom')}>{s.customOpen?'Hide exact amount':'Enter an exact amount'}</Link>
    {s.customOpen?<Field value={s.customText} onChangeText={this.input('customText')} keyboardType="decimal-pad" placeholder="0.00" accessibilityLabel="Exact budget amount in dollars"/>:null}
    {s.budErr?<ErrorMessage>Enter $0 or a positive amount with up to two decimal places.</ErrorMessage>:null}
   </Card>
   <Button onPress={this.action('saveBudget')}>Save changes</Button>
  </>;
 }
 friendsTabs(friends=false){return <Segments items={[{value:'friends',label:'My Friends'},{value:'circles',label:'My Circles'}]} value={friends?'friends':'circles'} height={38} variant="blush" onChange={value=>this.send({type:value==='friends'?'friendsTab':'circles'})}/>;}
 renderFriends(){const s=this.state;return <>
  <Brand/><Heading title="Friends" sub="Manage your close friends and circles."/>{this.friendsTabs(true)}
  <Card style={{padding:0}}>{s.friends.map((k,i)=><Row key={k} style={{padding:12,...(i?{borderTopWidth:1,borderTopColor:C.blush}:{})}}><Avatar id={k} size={48}/><Col gap={0} style={{flex:1}}><T size={16} line={21} weight="bold">{person(s,k).name}</T><T size={13} line={18} color={C.mute}>{circleOf(s,k)}</T></Col><Link onPress={()=>this.removeFriend(k)}>Remove</Link></Row>)}</Card>
  {!s.friends.length?<T color={C.mute}>Add people you know to organize them into circles.</T>:null}
  <Button ghost icon="plus" style={{marginTop:4}} onPress={this.action('friendsAdd')}>Add friends</Button>
 </>;}
 renderCircles(){const s=this.state;return <>
  <Brand/><Heading title="My Circles" sub="Only you can see your circles."/>{this.friendsTabs()}
  <Col gap={12}>{s.circles.map(c=><Card key={c.id} style={{gap:10}}><Row><Tap onPress={()=>this.send({type:'editCircle',id:c.id})} label={`Edit ${c.name}`} style={{flex:1,flexDirection:'row',alignItems:'center',gap:10}}><BubbleIcon icon="users" size={36} iconSize={18} bg={c.bg}/><Col gap={0}><T size={16} line={21} weight="bold">{c.name}</T><T size={12} line={16} color={C.mute}>{c.members.length} {c.members.length===1?'person':'people'}</T></Col></Tap><Round icon="pencil" iconSize={13} size={32} label={`Edit ${c.name}`} onPress={()=>this.send({type:'editCircle',id:c.id})} style={{borderWidth:0,backgroundColor:c.id==='acq'?C.sage:C.sand}}/></Row>{c.members.length?<AvatarStack members={c.members.slice(0,6)}/>:null}</Card>)}</Col>
 </>;}
 renderEditCircle(){const s=this.state,c=circle(s,s.editCircle),list=s.friends.filter(k=>person(s,k).name.toLowerCase().includes(s.circleQ.toLowerCase()));return <>
  <Brand right={this.backButton()}/><Heading title="Edit Circle" sub={`Choose who stays in ${c.name}. Each friend can be in one circle.`}/>
  <Field search icon="search" iconSize={18} style={{height:48,borderRadius:16}} value={s.circleQ} onChangeText={this.input('circleQ')} placeholder="Search friends" accessibilityLabel="Search friends"/>
  <Card style={{gap:10}}>{list.length?list.map(k=>{const on=s.circleDraft.includes(k),other=s.circles.find(x=>x.id!==c.id&&x.members.includes(k));return <Tap key={k} role="checkbox" selected={on} label={`${person(s,k).name}, ${on?'selected':'not selected'}`} onPress={()=>this.send({type:'circleMember',id:k})} style={{height:72,borderRadius:16,borderWidth:1,borderColor:on?C.pink:'transparent',backgroundColor:on?C.blush:C.card,paddingHorizontal:12,paddingVertical:10,flexDirection:'row',alignItems:'center',gap:12}}><Avatar id={k}/><Col gap={0} style={{flex:1}}><T size={16} line={21} weight="bold">{person(s,k).name}</T><T size={13} line={18} color={C.mute}>{on?(other?'Will move from '+other.name:'Selected'):c.members.includes(k)?'Will be removed':other?'In '+other.name:'No circle assigned'}</T></Col><Check on={on}/></Tap>}):<T color={C.mute} style={{margin:8}}>No friends match “{s.circleQ}”.</T>}</Card>
  {previewCircles(s).some((item,i)=>item.members.join(',')!==s.circles[i].members.join(','))?<Card style={{gap:6}}>
   <T weight="bold">After saving</T>
   {previewCircles(s).filter((item,i)=>item.members.join(',')!==s.circles[i].members.join(',')).map(item=><T key={item.id} size={13}>{item.name} · {item.members.map(k=>person(s,k).name).join(', ')||'No members'}</T>)}
  </Card>:null}
  <Button onPress={this.action('saveCircle')}>Save circle · {s.circleDraft.length} selected</Button>
 </>;}
 renderCirclesDone(){const s=this.state;return <>
  <Brand right={this.closeButton()}/><Heading title="Circles updated!" sub="Your social circles are refreshed and ready for the next hangout."/>
  <Card style={{gap:8}}><T serif size={23} line={30}>Circle summary</T>{s.circles.map(c=><Row key={c.id} style={{backgroundColor:C.sage,borderRadius:16,padding:8,height:55}}><Icon name="users" size={16}/><Col gap={0} style={{flex:1}}><T size={16} line={21} weight="bold">{c.name}</T><T size={12} line={16} color={C.nav}>{c.members.length?c.members.map(k=>person(s,k).name).join(', '):'0 people'}</T></Col><View style={{minWidth:28,height:24,paddingHorizontal:8,borderRadius:999,backgroundColor:C.blush,alignItems:'center',justifyContent:'center'}}><T size={12} line={24} weight="bold" color={C.plum}>{c.members.length}</T></View></Row>)}</Card>
  <Col gap={4}><Button onPress={this.action('circles')}>Done</Button><Button ghost onPress={this.home}>Home</Button></Col>
 </>;}
 renderProfile(){const s=this.state,st=visitStats(s),recent=[...s.visits].reverse(),srow:ViewStyle={paddingVertical:12};return <>
  <Brand/>
  <Row><Avatar id="you" size={60}/><Col gap={0} style={{minWidth:0,flex:1}}><T accessibilityRole="header" size={26} line={32} weight="semibold" color={C.plum} style={{letterSpacing:-.45}}>{this.props.authUser?.firstName||displayName(s)}</T><T size={13} line={18} color={C.mute}>{s.email||'On this device'}</T></Col></Row>
  <Col gap={10}><H2>Calendar</H2><Card style={{paddingVertical:4,paddingHorizontal:12}}>
   <Row style={srow}><BubbleIcon icon="calendar" size={36} iconSize={18}/>
    <Col gap={0} style={{flex:1}}><T size={14} weight="bold">My availability</T><T size={12} color={C.mute}>{availabilityLabel(s.availability)}</T></Col>
    <Link onPress={this.action('editAvailability')}>Edit</Link>
   </Row>
   {this.props.googleAuthConfigured?<Col gap={8} style={{paddingVertical:12,borderTopWidth:1,borderTopColor:C.blush}}>
    <T size={14} weight="bold">Google Calendar</T>
    <T size={12} color={C.mute}>{s.calendarLoading?'Checking your calendar…':s.calendarStatus||'Connect to find a free hour today and add confirmed outings.'}</T>
    {this.props.googleToken&&!s.calendarNeedsReconnect
     ?<Link onPress={()=>void this.refreshCalendar()}>Refresh free time</Link>
     :this.props.googleAuthConfigured?<Link onPress={()=>void this.props.onConnectGoogle?.()}>{s.calendarNeedsReconnect?'Reconnect Google Calendar':'Connect Google Calendar'}</Link>
     :<T size={12} color={C.mute}>Google Calendar is unavailable on this build.</T>}
    {this.props.googleToken?<Link onPress={()=>void this.props.onDisconnectGoogle?.()}>Disconnect Google Calendar</Link>:null}
    {this.props.googleAuthError?<ErrorMessage>{this.props.googleAuthError}</ErrorMessage>:null}
    {s.calendarError?<ErrorMessage>{s.calendarError}</ErrorMessage>:null}
   </Col>:null}
   {s.plans.length?s.plans.map((p,i)=><Row key={i} style={{...srow,borderTopWidth:1,borderTopColor:C.blush}}>
    <Col gap={0} style={{flex:1}}><T size={14} weight="bold">{p.placeName}</T><T size={12} color={C.mute}>{p.when}{p.w?' · with '+person(s,p.w).name:''}</T>{this.calendarAction(p)}</Col>
   </Row>):<T size={13} color={C.mute} style={{paddingVertical:12}}>Confirm an outing to add it to your calendar.</T>}
  </Card></Col>
  <Col gap={10}><Row style={{justifyContent:'space-between'}}><H2>Your map</H2><Segments items={[{value:'map' as const,label:'Map'},{value:'list' as const,label:'List'}]} value={s.mapView} onChange={value=>this.send({type:'mapView',value})} height={30} style={{width:140}}/></Row>
   <Card style={{gap:10}}>{s.mapView==='map'?<><VisitMap state={s} onPlace={this.openPlace}/><T size={12} line={17} color={C.mute}>Drag to explore the map. Tap a place to see its details. The line connects your visits in order.</T></>:<Col gap={0}>{recent.map((v,i)=>{const p=placeById(s,v.p);return <Tap key={i} onPress={()=>this.openPlace(v.p)} style={{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:12,...(i?{borderTopWidth:1,borderTopColor:C.blush}:{})}}>{this.venueImage(p,44,44,10)}<Col gap={0} style={{flex:1}}><T size={14} line={19} weight="bold">{p.name}</T><T size={12} line={16} color={C.mute}>{v.d}{v.w?' · with '+person(s,v.w).name:' · solo'}</T></Col></Tap>})}</Col>}
    <Row gap={8}>{[[String(st.places),'places'],[(st.mins/60).toFixed(1)+'h','out exploring'],[String(st.withF),'with friends']].map(([val,label])=><Col key={label} gap={0} style={{flex:1,backgroundColor:C.sand,borderRadius:14,paddingVertical:8,paddingHorizontal:4,alignItems:'center'}}><T size={18} line={22} weight="bold" style={{fontVariant:['tabular-nums']}}>{val}</T><T size={11} line={14} color={C.mute}>{label}</T></Col>)}</Row>
    {st.top?<T size={13} line={18}>Your spot: <T size={13} line={18} weight="bold">{placeById(s,st.top!).name}</T>, {st.c[st.top]} visits.</T>:<T size={13} color={C.mute}>No recorded visits yet.</T>}
   </Card>
  </Col>
  <Col gap={10}><Row style={{justifyContent:'space-between'}}><H2>Interests</H2><Link onPress={this.action('editInterests')}>Edit</Link></Row><Card style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{s.interests.length?s.interests.map(n=>{const icon=INTERESTS.find(x=>x[0]===n)?.[1]||'sparkles';return <Row key={n} gap={6} style={{height:30,paddingHorizontal:10,borderRadius:15,backgroundColor:C.blush2}}><Icon name={icon} size={14} color={C.plum}/><T size={12} line={16} weight="bold" color={C.plum}>{n}</T></Row>}):<T size={13} line={18} color={C.mute}>No interests yet. Add a few so picks fit you.</T>}</Card></Col>
  {s.storageError?<T size={13} color={C.mute}>Device storage unavailable. Changes may not persist.</T>:null}
  <Col gap={10}><H2>Settings</H2><Card style={{paddingVertical:4,paddingHorizontal:12}}><Row style={srow}><T size={14} line={19} weight="bold" style={{flex:1}}>Free-time nudges</T><Toggle on={s.notif} label="Free-time nudges" onPress={()=>this.send({type:'toggle',field:'notif'})}/></Row><Row style={{...srow,borderTopWidth:1,borderTopColor:C.blush}}><Tap onPress={()=>this.send({type:'tab',screen:'budget'})} style={{flex:1}}><T size={14} line={19} weight="bold">Spending budget</T></Tap><T size={13} line={18} color={C.mute}>Set by category</T></Row></Card>{s.authError?<ErrorMessage>{s.authError}</ErrorMessage>:null}<Button ghost icon="log-out" onPress={()=>void this.signOut()}>Sign out</Button></Col>
 </>;}
 renderSheet(){const s=this.state;if(!s.sheet)return null;return <View accessibilityViewIsModal style={{position:'absolute',top:0,left:0,right:0,bottom:0,justifyContent:'flex-end',zIndex:15}}><Pressable onPress={this.action('closeSheet')} accessibilityRole="button" accessibilityLabel="Close dialog" style={{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'rgba(41,37,36,.35)'}}/><Col gap={14} style={{backgroundColor:C.bg,borderTopLeftRadius:24,borderTopRightRadius:24,padding:20,paddingBottom:20+(this.props.bottomInset??0)}}>
  {s.sheet==='filters'?<>
   <Row style={{justifyContent:'space-between'}}><H2>Filters</H2><Round icon="x" iconSize={16} label="Close filters" onPress={this.action('closeSheet')}/></Row>
   <Row style={{justifyContent:'space-between'}}><T weight="bold">Estimated price per person</T><T>{s.filter.maxPrice===undefined?'Any price':s.filter.maxPrice===0?'Free only':`Up to ${money(s.filter.maxPrice)}`}</T></Row>
   <DollarSlider max={50} anyAtMax value={s.filter.maxPrice??50} label="Maximum price per person" onChange={value=>this.send({type:'maxPrice',value})}/>
   <Row style={{justifyContent:'space-between'}}><T weight="bold">Walking time</T><T>Up to {s.filter.walk} min</T></Row>
   <WalkingSlider value={s.filter.walk} label="Maximum walking time in minutes" onChange={value=>this.send({type:'walk',value})}/>
   <Col gap={8}>
    <T size={12} line={17} weight="bold" color={C.mute}>Accessibility</T>
    <Row style={{justifyContent:'space-between',alignItems:'center'}}>
     <Col gap={2} style={{flex:1,paddingRight:12}}>
      <T weight="bold">Wheelchair accessible</T>
      <T size={12} line={17} color={C.mute}>Only show places marked as accessible.</T>
     </Col>
     <Toggle on={s.filter.accessibleOnly} label="Only show wheelchair-accessible places" onPress={()=>this.send({type:'accessibility',value:!s.filter.accessibleOnly})}/>
    </Row>
   </Col>
   <Row gap={10}><Button ghost style={{flex:1,width:undefined}} onPress={this.action('clearFilters')}>Clear</Button><Button style={{flex:2,width:undefined}} onPress={this.action('closeSheet')}>Show {visiblePlaces(s).length} places</Button></Row>
  </>:<><H2>Reset your password</H2><T color={C.mute}>We'll email a reset link to the address below.</T><Field icon="mail" value={s.resetEmail} onChangeText={value=>this.setState({resetEmail:value,resetRequestError:''})} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} placeholder="you@example.com" accessibilityLabel="Reset email"/>{s.resetError?<ErrorMessage>Enter a valid email address.</ErrorMessage>:null}{s.resetRequestError?<ErrorMessage>{s.resetRequestError}</ErrorMessage>:null}<Button onPress={()=>void this.sendPasswordReset()}>Send reset link</Button></>}
 </Col></View>;}
 renderScreen(){switch(this.state.screen){case 'login':return this.renderLogin();case 'interests':return this.props.authUser&&!this.state.profileReady?<T color={C.mute}>Loading your preferences…</T>:this.renderInterests();case 'editInterests':return this.renderInterests(true);case 'onFriends':return this.renderOnFriends();case 'home':return this.renderHome();case 'discover':return this.renderDiscover();case 'explore':return this.renderExplore();case 'hangout':return this.renderHangout();case 'availability':return this.renderAvailability();case 'hangCircles':return this.renderHangCircles();case 'match':return this.renderMatch();case 'noMatch':return this.renderNoMatch();case 'meetup':return this.renderMeetup();case 'confirmed':return this.renderConfirmed();case 'budget':return this.renderBudget();case 'editBudget':return this.renderEditBudget();case 'budgetDone':return this.renderBudgetOverview(true);case 'friends':return this.renderFriends();case 'circles':return this.renderCircles();case 'editCircle':return this.renderEditCircle();case 'circlesDone':return this.renderCirclesDone();case 'profile':return this.renderProfile();}}
 render(){const s=this.state,opt=BODY[s.screen]||{top:12,gap:16},tab=activeTab(s),bottom=this.props.bottomInset??0,checking=s.screen==='match'&&s.matching;return <View testID="elsewhere-app" style={{flex:1,backgroundColor:C.bg,paddingTop:this.props.topInset??0}}>
<StatusBar barStyle="dark-content"/>
  <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
   {s.screen==='home'&&s.plans.some(p=>Date.parse(p.endAt)>Date.now())?<View accessibilityLiveRegion="polite" style={{marginHorizontal:20,marginTop:8}}>
    <Card style={{backgroundColor:C.blush,gap:4}}><T weight="bold">Upcoming outing</T>
     {s.plans.filter(p=>Date.parse(p.endAt)>Date.now()).sort((a,b)=>Date.parse(a.startAt)-Date.parse(b.startAt)).slice(0,1).map(p=><T key={p.startAt} size={13}>{p.placeName}{p.w?' with '+person(s,p.w).name:''} · {p.when}</T>)}
    </Card>
   </View>:null}
   <ScrollView key={s.screen} testID={`screen-${s.screen}`} style={{flex:1}} contentContainerStyle={{flexGrow:1,paddingTop:opt.top,paddingHorizontal:20,paddingBottom:20+(!tab&&s.screen!=='onFriends'?Math.max(0,bottom-17):0),gap:opt.gap,...(checking?{justifyContent:'center',alignItems:'center'}:{})}} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentInsetAdjustmentBehavior="never" automaticallyAdjustContentInsets={false}>
    {this.renderScreen()}
   </ScrollView>
   {s.screen==='onFriends'?this.renderOnFriendsFooter():tab&&!s.keyboardVisible?<View testID="tab-bar" style={{height:57+Math.max(17,bottom),flexShrink:0,backgroundColor:C.sage2,flexDirection:'row',paddingTop:18,paddingHorizontal:10}}>{NAV.map(([id,icon,label])=><Tap key={id} role="tab" selected={id===tab} label={label} onPress={()=>this.send({type:'tab',screen:id})} style={{flex:1,height:39,alignItems:'center',gap:4}}><Icon name={icon} size={22} color={id===tab?C.plum:C.nav}/><T size={10} line={13} weight="bold" color={id===tab?C.plum:C.nav}>{label}</T></Tap>)}</View>:null}
   {this.renderSheet()}
   {s.toast?<View pointerEvents="none" accessibilityLiveRegion="polite" style={{position:'absolute',left:20,right:20,bottom:88+Math.max(0,bottom-17),borderRadius:14,paddingVertical:12,paddingHorizontal:14,backgroundColor:C.ink,flexDirection:'row',gap:8,alignItems:'center',zIndex:20}}><Icon name="check" size={16} color="#fff"/><T size={13} line={18} weight="semibold" color="#fff" style={{flex:1}}>{s.toast}</T></View>:null}
  </KeyboardAvoidingView>
 </View>;}
}
