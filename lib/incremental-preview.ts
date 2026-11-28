import {incrementalTargets} from './incremental-targets';
export type IncrementalPreviewData={month:string;agencyTarget:number;day:number;diamonds:number;dataDate:string};
export function londonDate(now=new Date()){
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 const part=(type:string)=>parts.find(p=>p.type===type)!.value;
 return `${part('year')}-${part('month')}-${part('day')}`;
}
export function incrementalDailyGoal(data:IncrementalPreviewData,level:number,today=londonDate()){
 const [year,month]=data.month.split('-').map(Number),days=new Date(Date.UTC(year,month,0)).getUTCDate();
 const target=incrementalTargets(data.agencyTarget,days,data.day).find(t=>t.level===level);
 if(!target)throw Error('Choose an incremental percentage.');
 // Yesterday's upload leaves today available; a completed upload for today
 // must not count today twice. Old uploads never add already elapsed days.
 const elapsed=today.slice(0,7)>data.month?days:today.slice(0,7)<data.month?0:Number(today.slice(-2))-1;
 const daysRemaining=Math.max(0,days-Math.max(data.day,elapsed));
 const diamondsRemaining=Math.max(0,target.monthlyTotal-data.diamonds);
 return {...target,daysRemaining,diamondsRemaining,perDay:diamondsRemaining===0?0:daysRemaining?Math.ceil(diamondsRemaining/daysRemaining):null};
}
