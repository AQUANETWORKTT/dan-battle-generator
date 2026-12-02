import type {Ranking,Run} from './creator-api-search/types';
import type {AvailableCreator} from './available-creators';
export type RankingDay={date:string;diamonds:number;recordedAt:string};
export type CreatorRankingHistory={username:string;total:number;days:RankingDay[];bestDay:number};
export function rankingScanDay(stamp:string){
 if(!Number.isFinite(Date.parse(stamp)))return '';
 return new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(stamp));
}
export function recordRankingDay(row:Ranking,previous:Ranking|undefined,stamp:string):Ranking{
 const sameAccount=!(previous?.creatorId&&row.creatorId&&previous.creatorId!==row.creatorId);
 const days=new Map((sameAccount?previous?.rankingDays||[]:[]).map(day=>[day.date,day]));
 if(typeof row.diamonds==='number'&&Number.isFinite(row.diamonds)&&row.diamonds>=0){const date=rankingScanDay(stamp);if(date)days.set(date,{date,diamonds:row.diamonds,recordedAt:stamp});}
 return {...row,rankingDays:[...days.values()]};
}
// A later scan replaces the earlier observation for that day, even if lower.
// Missing days remain missing; observations are never multiplied by scan count.
export function availableRankingHistory(runs:Pick<Run,'id'|'created_at'|'updated_at'|'payload'>[],creators:AvailableCreator[]):CreatorRankingHistory[]{
 const byId=new Map(creators.filter(c=>c.creatorId).map(c=>[(c.region||'GB')+':'+c.creatorId,c.username]));
 const byName=new Map(creators.map(c=>[(c.region||'GB')+':'+c.username,c]));
 const records=new Map<string,Map<string,RankingDay>>();
 for(const run of runs){const region=run.payload.region||'GB';for(const row of Object.values(run.payload.results||{}).flat()){
  const current=byName.get(region+':'+row.username),name=row.creatorId?byId.get(region+':'+row.creatorId)||(!current?.creatorId?current?.username:undefined):current?.username;if(!name)continue;
  // Legacy fetches have no per-page timestamp. Only assign a calendar date
  // when the entire fetch took place within one London day.
  const fallback=rankingScanDay(run.created_at)===rankingScanDay(run.updated_at)&&typeof row.diamonds==='number'&&Number.isFinite(row.diamonds)&&row.diamonds>=0?[{date:rankingScanDay(run.updated_at),diamonds:row.diamonds,recordedAt:run.updated_at}]:[];
  const days=row.rankingDays?.length?row.rankingDays:fallback;
  if(!records.has(name))records.set(name,new Map());const stored=records.get(name)!;
  for(const day of days){if(!/^\d{4}-\d{2}-\d{2}$/.test(day.date)||!Number.isFinite(day.diamonds)||day.diamonds<0||!Number.isFinite(Date.parse(day.recordedAt)))continue;const old=stored.get(day.date);if(!old||Date.parse(day.recordedAt)>Date.parse(old.recordedAt))stored.set(day.date,day);}
 }}
 return creators.map(c=>{const days=[...(records.get(c.username)?.values()||[])].sort((a,b)=>b.date.localeCompare(a.date));return {username:c.username,total:days.reduce((s,d)=>s+d.diamonds,0),bestDay:Math.max(0,...days.map(d=>d.diamonds)),days};}).sort((a,b)=>b.total-a.total||a.username.localeCompare(b.username));
}
