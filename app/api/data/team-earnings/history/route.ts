import {NextRequest,NextResponse} from 'next/server';
import {unstable_cache} from 'next/cache';
import {SEARCH_COOKIE,searchSessionValid} from '@/lib/creator-api-search/auth';
import {database} from '@/lib/creator-api-search/db';
import {earningsAvailableMonths,loadTeamEarningsSources,earningsExchangeRate} from '@/lib/team-earnings-server';
import {defaultEarningsSettings,type EarningsSettings} from '@/lib/team-earnings';
import {directTeamMonthlyEarnings} from '@/lib/direct-team-earnings-history';
import {PORTAL_DATA_TAG} from '@/lib/manager-portal-cache';
export const dynamic='force-dynamic';
export const maxDuration=300;
const monthly=unstable_cache(async(month:string)=>{
 const [sources,saved]=await Promise.all([loadTeamEarningsSources(month),database().from('poster_templates').select('template_json').eq('name','team-earnings-settings-v1:'+month).maybeSingle()]);
 if(saved.error)throw Error(saved.error.message);
 const settings={...defaultEarningsSettings(),...saved.data?.template_json} as EarningsSettings;
 return {month,usdCents:directTeamMonthlyEarnings(sources,settings),gbpRateOverride:settings.usdToGbpOverride,through:sources.latest};
},['dan-james-direct-earnings-history-v1'],{revalidate:false,tags:[PORTAL_DATA_TAG,'team-earnings-direct-history']});
export async function GET(request:NextRequest){
 if(!searchSessionValid(request.cookies.get(SEARCH_COOKIE)?.value))return NextResponse.json({error:'Leadership access required.'},{status:401});
 if(['atlas','events'].includes(process.env.SITE_MODE||''))return NextResponse.json({error:'Not found.'},{status:404});
 try{
  const months=(await earningsAvailableMonths()).sort(),entries:({month:string;usdCents:number;gbpRateOverride:number|null;through:string}|{month:string;error:string})[]=[];
  for(let from=0;from<months.length;from+=2){entries.push(...await Promise.all(months.slice(from,from+2).map(async month=>{try{return await monthly(month);}catch{return {month,error:'Monthly earnings unavailable'};}})));}
  let fx:number|null=null;try{fx=(await earningsExchangeRate(null)).rate;}catch{}
  return NextResponse.json({entries,fx},{headers:{'Cache-Control':'no-store'}});
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Could not load monthly earnings.'},{status:500});}
}
