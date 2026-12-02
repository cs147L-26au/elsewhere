import {planLocation,type Plan} from './model';

const API_URL = 'https://www.googleapis.com/calendar/v3';
const FREEBUSY_URL = `${API_URL}/freeBusy`;

export interface FreeSlot {
 start:string;
 end:string;
}

interface BusyInterval {start:string;end:string}
interface FreeBusyResponse {
 calendars?:Record<string,{busy?:BusyInterval[];errors?:{reason:string}[]}>;
}

export class GoogleCalendarError extends Error {
 constructor(message:string,readonly status?:number){
  super(message);
  this.name='GoogleCalendarError';
 }
}

async function requestJson<T>(url:string,accessToken:string,init:RequestInit={}):Promise<T>{
 const response=await fetch(url,{
  ...init,
  headers:{
   Authorization:`Bearer ${accessToken}`,
   ...(init.body?{'Content-Type':'application/json'}:{}),
  },
 });
 if(!response.ok){
  let message=`Google Calendar request failed (${response.status}).`;
  try{
   const body=await response.json() as {error?:{message?:string}};
   if(body.error?.message)message=body.error.message;
  }catch{
   // Keep the HTTP status when the server does not return a JSON error.
  }
  if(response.status===401)message='Google Calendar authorization expired. Reconnect your account.';
  throw new GoogleCalendarError(message,response.status);
 }
 return response.json() as Promise<T>;
}

function ceilToHalfHour(date:Date):Date{
 const next=new Date(date);
 next.setSeconds(0,0);
 const remainder=next.getMinutes()%30;
 if(remainder)next.setMinutes(next.getMinutes()+30-remainder);
 else if(next<date)next.setMinutes(next.getMinutes()+30);
 return next;
}

function overlaps(start:Date,end:Date,busy:BusyInterval):boolean{
 const busyStart=new Date(busy.start).getTime();
 const busyEnd=new Date(busy.end).getTime();
 if(!Number.isFinite(busyStart)||!Number.isFinite(busyEnd)||busyEnd<busyStart){
  throw new GoogleCalendarError('Google Calendar returned an invalid busy interval.');
 }
 return start.getTime()<busyEnd&&end.getTime()>busyStart;
}

export async function getTodayFreeSlot(accessToken:string):Promise<FreeSlot|null>{
 const now=new Date();
 const dayStart=new Date(now);
 dayStart.setHours(9,0,0,0);
 const dayEnd=new Date(now);
 dayEnd.setHours(21,0,0,0);
 const timeMin=dayStart>now?dayStart:now;
 const candidate=ceilToHalfHour(timeMin);
 const slotLength=60*60*1000;
 if(candidate.getTime()+slotLength>dayEnd.getTime())return null;
 const response=await requestJson<FreeBusyResponse>(FREEBUSY_URL,accessToken,{
  method:'POST',
  body:JSON.stringify({
   timeMin:candidate.toISOString(),
   timeMax:dayEnd.toISOString(),
   timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone,
   items:[{id:'primary'}],
  }),
 });
 const calendar=response.calendars?.primary;
 if(!calendar)throw new GoogleCalendarError('Google Calendar did not return availability for your primary calendar.');
 if(calendar.errors?.length){
  throw new GoogleCalendarError(`Google Calendar availability error: ${calendar.errors.map(error=>error.reason).join(', ')}.`);
 }
 const busy=calendar.busy??[];
 while(candidate.getTime()+slotLength<=dayEnd.getTime()){
  const end=new Date(candidate.getTime()+slotLength);
  if(!busy.some(interval=>overlaps(candidate,end,interval))){
   return {start:candidate.toISOString(),end:end.toISOString()};
  }
  candidate.setMinutes(candidate.getMinutes()+30);
 }
 return null;
}

export async function addEventToGoogleCalendar(accessToken:string,plan:Plan):Promise<{id:string}>{
 return requestJson<{id:string}>(`${API_URL}/calendars/primary/events`,accessToken,{
  method:'POST',
  body:JSON.stringify({
   summary:`Elsewhere: ${plan.placeName}`,
   description:plan.description,
   location:planLocation(plan),
   start:{dateTime:plan.startAt},
   end:{dateTime:plan.endAt},
  }),
 });
}

export async function revokeGoogleToken(accessToken:string):Promise<void>{
 const response=await fetch('https://oauth2.googleapis.com/revoke',{
  method:'POST',
  headers:{'Content-Type':'application/x-www-form-urlencoded'},
  body:new URLSearchParams({token:accessToken}).toString(),
 });
 if(!response.ok){
  throw new GoogleCalendarError(`Google token revocation failed (${response.status}).`,response.status);
 }
}

export function formatFreeSlot(slot:FreeSlot):string{
 const formatter=new Intl.DateTimeFormat(undefined,{hour:'numeric',minute:'2-digit'});
 return `Free today: ${formatter.format(new Date(slot.start))}–${formatter.format(new Date(slot.end))}`;
}
