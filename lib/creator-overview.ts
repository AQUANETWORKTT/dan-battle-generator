import type {Overview} from './manager-overview';

export type ActivityCell={date:string;diamonds:number;hours:number;streams:number;battles:number;short:boolean;shortStreams:boolean;state:'live'|'inactive'|'unknown'};
export type CreatorOverviewRow={id:string;username:string;managerKey:string;manager:string;group:string;diamonds:number;change:number|null;lastLive:string|null;days:ActivityCell[]};
export type CreatorOverviewData={latest:string;month:string;dates:string[];creators:CreatorOverviewRow[]};
export type CreatorOverviewSort='diamonds'|'latest'|'away'|'name';
export function hasShortStreams(day:Pick<ActivityCell,'state'|'hours'|'streams'>,minutes:25|60=25){
 return day.state==='live'&&day.streams>0&&day.hours*60<day.streams*minutes;
}
export function creatorOverviewData(snapshot:Overview):CreatorOverviewData{
 const dates=Array.from({length:14},(_,i)=>new Date(new Date(snapshot.latest+'T12:00:00Z').getTime()-(13-i)*86400000).toISOString().slice(0,10));
 const creators=snapshot.creators.filter(c=>c.group!=='Excluded').map(c=>{
  const days=dates.map(date=>{
   const point=c.timeline.find(p=>p.date===date),beforeJoining=Boolean(c.joinedDate&&date<c.joinedDate);
   const state:ActivityCell['state']=!point?.known||beforeJoining?'unknown':point.hours>0||point.streams>0||point.diamonds>0?'live':'inactive';
   const hours=point?.hours||0;
   const streams=point?.streams||0;
   return {date,diamonds:point?.diamonds||0,hours,streams,battles:point?.battles||0,short:state==='live'&&hours<1,shortStreams:hasShortStreams({state,hours,streams}),state};
  });
  const lastLive=[c.lastLive,...c.timeline.filter(p=>p.known&&(p.hours>0||p.streams>0||p.diamonds>0)).map(p=>p.date)].filter((d):d is string=>Boolean(d)).sort().at(-1)||null;
  return {id:c.id,username:c.username,managerKey:c.managerKey,manager:c.manager,group:c.group,diamonds:c.diamonds,
   change:snapshot.comparable&&c.hasPreviousRecords&&c.comparedPrevious>0?(c.comparedCurrent/c.comparedPrevious-1)*100:null,lastLive,days};
 });
 return {latest:snapshot.latest,month:snapshot.month,dates,creators};
}
export function sortCreatorOverview(rows:CreatorOverviewRow[],sort:CreatorOverviewSort){
 return [...rows].sort((a,b)=>{
  const delta=sort==='name'?a.username.localeCompare(b.username):sort==='latest'?(b.days.at(-1)?.diamonds||0)-(a.days.at(-1)?.diamonds||0):sort==='away'?(a.lastLive||'').localeCompare(b.lastLive||''):b.diamonds-a.diamonds;
  return delta||b.diamonds-a.diamonds||a.username.localeCompare(b.username);
 });
}
