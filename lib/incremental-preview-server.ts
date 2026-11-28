import 'server-only';
import {unstable_cache} from 'next/cache';
import {database} from './creator-api-search/db';
import {loadOverviewSnapshot} from './manager-overview-server';
import {PORTAL_DATA_TAG} from './manager-portal-cache';
import {localPortalSnapshot} from './local-portal-snapshot';
import {DEFAULT_AGENCY_TARGET} from './incremental-targets';
import {londonDate,type IncrementalPreviewData} from './incremental-preview';

const cached=unstable_cache(async(month:string,day:string):Promise<string>=>{
 if(month!==day.slice(0,7))throw Error('Invalid incremental month.');
 const [overview,target]=await Promise.all([
  loadOverviewSnapshot(false,true),
  database().from('poster_templates').select('template_json').eq('name',`incremental-agency-target-${month}`).maybeSingle(),
 ]);
 if(target.error)throw Error(target.error.message);
 if(overview.month!==month)throw Error('No creator upload for this month yet.');
 const entry=overview.dailyTotals.at(-1);if(!entry)throw Error('No incremental totals available yet.');
 return JSON.stringify({month,day:entry.day,diamonds:entry.diamonds,agencyTarget:Number(target.data?.template_json?.agencyTarget)||DEFAULT_AGENCY_TARGET,dataDate:overview.latest} satisfies IncrementalPreviewData);
},['incremental-home-summary-v1'],{revalidate:false,tags:[PORTAL_DATA_TAG]});
export async function loadIncrementalPreview(){
 const day=londonDate(),month=day.slice(0,7);
 return JSON.parse(await localPortalSnapshot(['incremental-home-summary-v1',month,day],()=>cached(month,day))) as IncrementalPreviewData;
}
