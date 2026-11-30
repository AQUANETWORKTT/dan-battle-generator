import 'server-only';
import {unstable_cache} from 'next/cache';
import {database} from './creator-api-search/db';
import {PORTAL_DATA_TAG} from './manager-portal-cache';
import {localPortalSnapshot} from './local-portal-snapshot';
import {recruitmentManagerIdentity} from './recruitment-manager-aliases';
import {earningsManagerAssignments} from './earnings-manager-assignments';
import {type ManualManagerChanges,type ManualManagerChange} from './manual-manager-changes';
export const MANUAL_MANAGER_PREFIX='manual-manager-change-v1:';
export const manualManagerRecord=(id:string)=>MANUAL_MANAGER_PREFIX+id;
const cached=unstable_cache(async()=>{
 const changes:ManualManagerChanges={};
 for(let from=0;;from+=500){const r=await database().from('poster_templates').select('template_json').like('name',MANUAL_MANAGER_PREFIX+'%').order('name').range(from,from+499);if(r.error)throw Error(r.error.message);for(const row of r.data||[]){const change=row.template_json as ManualManagerChange;if(change.creatorId&&change.managerEmail)changes[change.creatorId]=change;}if(r.data.length<500)break;}
 return JSON.stringify(changes);
},['manual-manager-changes-v1'],{revalidate:false,tags:[PORTAL_DATA_TAG]});
export async function loadManualManagerChanges():Promise<ManualManagerChanges>{return JSON.parse(await localPortalSnapshot(['manual-manager-changes-v1'],cached));}
export async function manualManagerOptions(){
 const db=database(),[setting,latest]=await Promise.all([
  db.from('poster_templates').select('template_json').eq('name','manager-assignment-settings').maybeSingle(),
  db.from('creator_daily_stats').select('stat_date').or('data_period.is.null,data_period.neq.mature_month_total').order('stat_date',{ascending:false}).limit(1).maybeSingle(),
 ]);
 if(setting.error||latest.error)throw Error(setting.error?.message||latest.error?.message);
 const a=earningsManagerAssignments(setting.data?.template_json?.assignments||{}),emails=new Map<string,string>();
 if(latest.data)for(let from=0;;from+=1000){const r=await db.from('creator_daily_stats').select('manager_email,email').eq('stat_date',latest.data.stat_date).order('id').range(from,from+999);if(r.error)throw Error(r.error.message);for(const row of r.data){const email=String(row.manager_email||row.email||'').trim();if(email.includes('@'))emails.set(recruitmentManagerIdentity(email),email);}if(r.data.length<1000)break;}
 return Object.entries(a.groups).filter(([,group])=>!['Excluded','Recruitment'].includes(group)).map(([key,group])=>({key,group,name:a.names[key]||`Team ${key}`,email:emails.get(key)||''})).sort((a,b)=>a.name.localeCompare(b.name));
}
