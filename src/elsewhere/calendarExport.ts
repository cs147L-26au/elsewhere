import {planLocation,type Plan} from './model';

function calendarTime(date:string){
 return new Date(date).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
}

export function googleCalendarUrl(plan:Plan){
 const address=planLocation(plan);
 const params=new URLSearchParams({
  action:'TEMPLATE',
  text:plan.placeName,
  dates:`${calendarTime(plan.startAt)}/${calendarTime(plan.endAt)}`,
  details:plan.description,
  location:address,
 });
 return `https://calendar.google.com/calendar/render?${params}`;
}

function calendarText(value:string){
 return value.replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/[;,]/g,'\\$&');
}

export function calendarFile(plan:Plan,now=new Date()){
 const start=calendarTime(plan.startAt);
 return [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  'PRODID:-//Elsewhere//Campus Outings//EN',
  'BEGIN:VEVENT',
  `UID:${plan.p}-${start}@elsewhere-prototype`,
  `DTSTAMP:${calendarTime(now.toISOString())}`,
  `DTSTART:${start}`,
  `DTEND:${calendarTime(plan.endAt)}`,
  `SUMMARY:${calendarText(plan.placeName)}`,
  `DESCRIPTION:${calendarText(plan.description)}`,
  `LOCATION:${calendarText(planLocation(plan))}`,
  'END:VEVENT',
  'END:VCALENDAR',
  '',
 ].join('\r\n');
}
