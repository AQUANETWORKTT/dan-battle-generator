import 'server-only';
import {createHash} from 'node:crypto';
import {database} from './creator-api-search/db';
import {loadOverview} from './manager-overview-server';
import {managerAndJuniorKeys} from './manager-portal';
import {isTestManager,TEST_SOURCE_KEY} from './manager-test-preview';
import {managerDailyBrief} from './manager-daily-brief';
import {unmanagedCreators} from './unmanaged-creators';
import {briefingClock,briefingMayOpen} from './manager-briefing-window';
type BriefingManager={manager_key:string;display_name:string};
export async function recordBriefingUpload(dates:string[],now=new Date()){
 const completedAt=now.toISOString(),rows=[...new Set(dates)].filter(date=>/^\d{4}-\d{2}-\d{2}$/.test(date)).map(date=>({name:'manager-daily-brief-upload-v1:'+date,template_json:{date,completedAt},background_url:null,updated_at:completedAt}));
 if(!rows.length)return;const r=await database().from('poster_templates').upsert(rows,{onConflict:'name'});if(r.error)throw Error(r.error.message);
}
export async function dailyBriefingUploadReady(now=new Date()){
 const clock=briefingClock(now);if(clock.hour>=16)return false;
 const r=await database().from('poster_templates').select('template_json').eq('name','manager-daily-brief-upload-v1:'+clock.yesterday).maybeSingle();if(r.error)throw Error(r.error.message);
 return briefingMayOpen(r.data?.template_json?.date,r.data?.template_json?.completedAt,now);
}
export async function prepareManagerBriefing(account:BriefingManager){
 const preview=isTestManager(account.manager_key),scope=await managerAndJuniorKeys(account.manager_key),data=await loadOverview(scope),db=database();
 const tasks=await db.from('poster_templates').select('template_json').eq('name','manager-task-completions-v1'+(preview?':test':'')).maybeSingle();if(tasks.error)throw Error(tasks.error.message);
 const scoped=new Set(scope),records=(tasks.data?.template_json?.records||[]).filter((r:{managerKey:string})=>scoped.has(r.managerKey));
 const unmanaged=new Set((await unmanagedCreators()).map(c=>c.id)),active={...data,creators:data.creators.filter(c=>!unmanaged.has(c.id)),priorities:data.priorities.filter(p=>data.creators.some(c=>c.username===p.username&&!unmanaged.has(c.id)))};
 active.total=active.creators.reduce((sum,c)=>sum+c.diamonds,0);active.previousTotal=active.creators.reduce((sum,c)=>sum+c.previousComparable,0);
 const targets=await db.from('poster_templates').select('template_json').eq('name','manager-tracker-v1:'+data.month).maybeSingle();if(targets.error)throw Error(targets.error.message);
 const target=targets.data?.template_json?.targets?.[preview?TEST_SOURCE_KEY:account.manager_key]||{diamonds:null,recruits:null};
 const brief={...managerDailyBrief(active,account.display_name.replace(/^Team\s+/i,''),records,new Date(),target),preview};
 const hash=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0,20),fingerprint=hash([data.snapshotVersion,data.latest,brief.date,records,data.creators.filter(c=>unmanaged.has(c.id)).map(c=>c.id),target,scope,account.display_name]),name=`manager-daily-brief-v9:${hash(account.manager_key)}:${brief.date}:${fingerprint}`;
 const saved=await db.from('poster_templates').select('template_json').eq('name',name).maybeSingle();if(saved.error)throw Error(saved.error.message);if(saved.data)return saved.data.template_json as typeof brief;
 const result=await db.from('poster_templates').upsert({name,template_json:brief,background_url:null,updated_at:new Date().toISOString()},{onConflict:'name'});if(result.error)throw Error(result.error.message);return brief;
}
export async function prepareManagerBriefings(){
 if(!await dailyBriefingUploadReady())return;
 const r=await database().from('manager_portal_accounts').select('manager_key,display_name').eq('enabled',true);if(r.error)throw Error(r.error.message);
 const accounts=(r.data||[]) as BriefingManager[],failures:string[]=[];
 for(let i=0;i<accounts.length;i+=4){const batch=accounts.slice(i,i+4),results=await Promise.allSettled(batch.map(prepareManagerBriefing));results.forEach((result,index)=>{if(result.status==='rejected'){failures.push(batch[index].manager_key);console.error('Manager briefing preparation failed',result.reason instanceof Error?result.reason.message:'Unknown error');}});}
 return {prepared:accounts.length-failures.length,failed:failures.length};
}
