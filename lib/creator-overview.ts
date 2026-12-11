import type {Overview} from './manager-overview';
import {creatorEarningRates} from './team-earnings';

export type ActivityCell={date:string;diamonds:number;hours:number;streams:number;battles:number;short:boolean;shortStreams:boolean;state:'live'|'inactive'|'unknown'};
export type CreatorOverviewRow={id:string;username:string;managerKey:string;manager:string;group:string;additionalManagers:{key:string;name:string;group:string}[];diamonds:number;hours:number;ephDiamonds:number;ephHours:number;change:number|null;lastLive:string|null;joinedDate:string|null;agencyDays:number|null;predictedDiamonds:number|null;maintenance:{status:string;target:number|null;daysLeft:number;hoursLeft:number;onPace:boolean|null};onboarding:boolean;days:ActivityCell[]};
export type CreatorOverviewData={latest:string;month:string;dates:string[];creators:CreatorOverviewRow[]};
export type CreatorOverviewSort='diamonds'|'latest'|'away'|'name'|'eph';
// Temporary dual visibility requested while these two permanent creator IDs
// move from the owner mailbox to Creators. Never duplicate totals or uploads.
const dualCreatorIds=new Set(['7714688166325764116','7705043879632060437']);
function overviewIdentity(c:Overview['creators'][number]){
 if(!dualCreatorIds.has(c.id))return {managerKey:c.managerKey,manager:c.manager,group:c.group,additionalManagers:[] as CreatorOverviewRow['additionalManagers']};
 const group='Team Dan / James';
 return {managerKey:'firstclassagencycreators',manager:'Team Creators',group,additionalManagers:[{key:'firstclassagencydan',name:'Team Dan / James',group}]};
}
export function creatorOverviewManagers(rows:CreatorOverviewRow[]){return [...new Map(rows.flatMap(c=>[{key:c.managerKey,name:c.manager,group:c.group},...c.additionalManagers]).map(m=>[m.key,m])).values()].sort((a,b)=>a.name.localeCompare(b.name));}
export function creatorOverviewMatches(c:CreatorOverviewRow,team:string){return team==='all'||team==='group:'+c.group||team==='manager:'+c.managerKey||c.additionalManagers.some(m=>team==='manager:'+m.key);}
export function hasShortStreams(day:Pick<ActivityCell,'state'|'hours'|'streams'>,minutes:25|60=25){
 return day.state==='live'&&day.hours>0&&day.streams>0&&day.hours*60<day.streams*minutes;
}
export function creatorEph(diamonds:number,hours:number){return hours>0?diamonds*(170/35000)/hours:null;}
export function overviewEph(c:CreatorOverviewRow){return creatorEph(c.ephDiamonds,c.ephHours);}
export function creatorOverviewData(snapshot:Overview):CreatorOverviewData{
 const dates=Array.from({length:14},(_,i)=>new Date(new Date(snapshot.latest+'T12:00:00Z').getTime()-(13-i)*86400000).toISOString().slice(0,10));
 const creators=snapshot.creators.filter(c=>overviewIdentity(c).group!=='Excluded').map(c=>{
  const days=dates.map(date=>{
   const point=c.timeline.find(p=>p.date===date),beforeJoining=Boolean(c.joinedDate&&date<c.joinedDate);
   const state:ActivityCell['state']=!point?.known||beforeJoining?'unknown':point.hours>0?'live':'inactive';
   const hours=point?.hours||0;
   const streams=point?.streams||0;
   return {date,diamonds:point?.diamonds||0,hours,streams,battles:point?.battles||0,short:state==='live'&&hours<1,shortStreams:hasShortStreams({state,hours,streams}),state};
  });
  const lastLive=[c.lastLive,...c.timeline.filter(p=>p.known&&p.hours>0&&(!c.joinedDate||p.date>=c.joinedDate)).map(p=>p.date)].filter((d):d is string=>Boolean(d)).sort().at(-1)||null;
  const rates=creatorEarningRates(c,0,false),predictedDiamonds=c.diamondForecast??Math.round(c.diamonds/Number(snapshot.latest.slice(-2))*new Date(Number(snapshot.month.slice(0,4)),Number(snapshot.month.slice(5)),0).getDate()),elapsed=Number(snapshot.latest.slice(-2)),monthDays=new Date(Number(snapshot.month.slice(0,4)),Number(snapshot.month.slice(5)),0).getDate();
  const target=rates.maintainTarget,daysLeft=Math.max(0,7-c.validDays),hoursLeft=Math.max(0,15-c.hours),onPace=predictedDiamonds===null?null:Boolean(target&&predictedDiamonds>=target&&c.validDays+(monthDays-elapsed)>=7&&c.validDays/elapsed*monthDays>=7&&c.hours/elapsed*monthDays>=15);
  const maintenance={status:!c.hasPreviousRecords?'Previous-month data unavailable':!target?'No maintenance bonus target':rates.maintained||rates.ranked?'Maintenance requirements met':onPace===null?'Not enough history to forecast':onPace?'On pace to maintain':'Behind maintenance pace',target,daysLeft,hoursLeft,onPace};
  return {id:c.id,username:c.username,...overviewIdentity(c),diamonds:c.diamonds,hours:c.hours,ephDiamonds:c.ephDiamonds,ephHours:c.ephHours,joinedDate:c.joinedDate||null,onboarding:c.agencyDays!==null&&c.agencyDays!==undefined&&c.agencyDays>=0&&c.agencyDays<15,
   agencyDays:c.agencyDays??null,predictedDiamonds,maintenance,change:snapshot.comparable&&c.hasPreviousRecords&&c.comparedPrevious>0?(c.comparedCurrent/c.comparedPrevious-1)*100:null,lastLive,days};
 });
 return {latest:snapshot.latest,month:snapshot.month,dates,creators};
}
export function sortCreatorOverview(rows:CreatorOverviewRow[],sort:CreatorOverviewSort){
 return [...rows].sort((a,b)=>{
  if(sort==='eph'){const x=overviewEph(a),y=overviewEph(b);if(x===null&&y!==null)return 1;if(y===null&&x!==null)return -1;return (y??0)-(x??0)||b.diamonds-a.diamonds||a.username.localeCompare(b.username);}
  const delta=sort==='name'?a.username.localeCompare(b.username):sort==='latest'?(b.days.at(-1)?.diamonds||0)-(a.days.at(-1)?.diamonds||0):sort==='away'?(a.lastLive||'').localeCompare(b.lastLive||''):b.diamonds-a.diamonds;
  return delta||b.diamonds-a.diamonds||a.username.localeCompare(b.username);
 });
}
