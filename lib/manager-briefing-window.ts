// All briefing availability follows UK civil time, including summer time.
export function briefingClock(now=new Date()){
 const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).format(now),date=new Date(today+'T12:00:00Z');date.setUTCDate(date.getUTCDate()-1);
 const hour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',hour:'2-digit',hourCycle:'h23'}).format(now));
 return {today,yesterday:date.toISOString().slice(0,10),hour};
}
export function briefingMayOpen(latest:string|undefined,completedAt:string|undefined,now=new Date()){
 if(!completedAt)return false;const completed=new Date(completedAt);if(!Number.isFinite(completed.getTime())||completed>now)return false;
 const clock=briefingClock(now);return clock.hour<16&&latest===clock.yesterday&&briefingClock(completed).today===clock.today;
}
