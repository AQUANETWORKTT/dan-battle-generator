import 'server-only';
import {createHash} from 'node:crypto';
import {database} from './creator-api-search/db';
import {loadOverview} from './manager-overview-server';
import {managerAndJuniorKeys} from './manager-portal';
import {TEST_MANAGER_KEY,TEST_SOURCE_KEY} from './manager-test-preview';
import {managerDailyBrief} from './manager-daily-brief';
import {unmanagedCreators} from './unmanaged-creators';
export async function prepareTestBriefing(){
 const data=await loadOverview(await managerAndJuniorKeys(TEST_MANAGER_KEY)),db=database(),tasks=await db.from('poster_templates').select('template_json').eq('name','manager-task-completions-v1:test').maybeSingle();if(tasks.error)throw Error(tasks.error.message);
 const unmanaged=new Set((await unmanagedCreators()).map(c=>c.id)),active={...data,creators:data.creators.filter(c=>!unmanaged.has(c.id)),priorities:data.priorities.filter(p=>data.creators.some(c=>c.username===p.username&&!unmanaged.has(c.id)))};
 active.total=active.creators.reduce((sum,c)=>sum+c.diamonds,0);active.previousTotal=active.creators.reduce((sum,c)=>sum+c.previousComparable,0);
 const targets=await db.from('poster_templates').select('template_json').eq('name','manager-tracker-v1:'+data.month).maybeSingle();if(targets.error)throw Error(targets.error.message);
 const target=targets.data?.template_json?.targets?.[TEST_SOURCE_KEY]||{diamonds:null,recruits:null};
 const brief=managerDailyBrief(active,'Test',tasks.data?.template_json?.records||[],new Date(),target),fingerprint=createHash('sha256').update(JSON.stringify([data.snapshotVersion,data.latest,brief.date,tasks.data?.template_json,[...unmanaged],target])).digest('hex').slice(0,20),name=`manager-daily-brief-v8:test:${brief.date}:${fingerprint}`;
 const saved=await db.from('poster_templates').select('template_json').eq('name',name).maybeSingle();if(saved.error)throw Error(saved.error.message);if(saved.data)return saved.data.template_json as ReturnType<typeof managerDailyBrief>;
 const result=await db.from('poster_templates').upsert({name,template_json:brief,background_url:null,updated_at:new Date().toISOString()},{onConflict:'name'});if(result.error)throw Error(result.error.message);return brief;
}
