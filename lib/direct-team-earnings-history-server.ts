import 'server-only';
import {unstable_cache} from 'next/cache';
import {database} from './creator-api-search/db';
import {loadTeamEarningsSources,earningsExchangeRate} from './team-earnings-server';
import {defaultEarningsSettings,earningsPounds,type EarningsSettings} from './team-earnings';
import {directTeamMonthlyEarnings,teamMonthlyEarningsParts} from './direct-team-earnings-history';
import {PORTAL_DATA_TAG} from './manager-portal-cache';
import {londonDate} from './incremental-preview';
export type DirectEarningsMonth={month:string;usdCents:number;managerSplitUsdCents?:number;managerSplitGbpCents?:number|null;gbpRateOverride:number|null;gbpRate:number|null;through:string;calculatedAt:string};
const record=(month:string)=>'dan-james-direct-earnings-month-v1:'+month;
export async function savedDirectEarningsMonths(months:string[]){
 const results=new Map<string,DirectEarningsMonth>();
 for(let from=0;from<months.length;from+=200){const r=await database().from('poster_templates').select('template_json').in('name',months.slice(from,from+200).map(record));if(r.error)throw Error(r.error.message);for(const row of r.data||[]){const value=row.template_json as DirectEarningsMonth;if(months.includes(value.month)&&Number.isSafeInteger(value.usdCents))results.set(value.month,value);}}
 return results;
}
export async function saveDirectEarningsMonth(sources:Parameters<typeof directTeamMonthlyEarnings>[0]&{latest:string},settings:EarningsSettings,replace=false){
 const previous=!replace&&sources.month<londonDate().slice(0,7)?(await savedDirectEarningsMonths([sources.month])).get(sources.month):undefined;
 const locked=previous&&previous.through>=sources.latest;
 if(locked&&previous.managerSplitUsdCents!==undefined)return previous;
 let gbpRate=locked?previous.gbpRate:settings.usdToGbpOverride;
 if(gbpRate===null)try{gbpRate=(await earningsExchangeRate(null)).rate;}catch{}
 const parts=teamMonthlyEarningsParts(sources,settings),pounds=gbpRate===null?null:earningsPounds(parts.nodes,gbpRate).get('owner:Team Dan / James');
 const result:DirectEarningsMonth={month:sources.month,usdCents:locked?previous.usdCents:parts.directCents,managerSplitUsdCents:parts.managerSplitCents,managerSplitGbpCents:pounds?.split??null,gbpRateOverride:locked?previous.gbpRateOverride:settings.usdToGbpOverride,gbpRate,through:locked?previous.through:sources.latest,calculatedAt:new Date().toISOString()};
 const saved=await database().from('poster_templates').upsert({name:record(sources.month),template_json:result,background_url:null,updated_at:result.calculatedAt},{onConflict:'name'});if(saved.error)throw Error(saved.error.message);
 return result;
}
export const loadDirectEarningsMonth=unstable_cache(async(month:string)=>{
 const current=londonDate().slice(0,7);
 if(month<current){const saved=(await savedDirectEarningsMonths([month])).get(month);if(saved&&saved.managerSplitUsdCents!==undefined)return saved;}
 const [sources,stored]=await Promise.all([loadTeamEarningsSources(month===current?undefined:month),database().from('poster_templates').select('template_json').eq('name','team-earnings-settings-v1:'+month).maybeSingle()]);
 if(stored.error)throw Error(stored.error.message);
 return saveDirectEarningsMonth(sources,{...defaultEarningsSettings(),...stored.data?.template_json} as EarningsSettings);
},['direct-earnings-materialized-v3-stacked'],{revalidate:false,tags:[PORTAL_DATA_TAG,'team-earnings-direct-history']});
