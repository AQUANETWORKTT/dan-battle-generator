import {NextResponse} from 'next/server';
import {unstable_cache} from 'next/cache';
import {submissionsSupabase} from '../../../lib/submissions-supabase';
export const dynamic='force-dynamic';
const load=unstable_cache(async()=>{
 const latest=await submissionsSupabase.from('creator_daily_stats').select('stat_date').or('data_period.is.null,data_period.neq.mature_month_total').order('stat_date',{ascending:false}).limit(1).maybeSingle();
 if(latest.error)throw Error(latest.error.message);if(!latest.data)return {date:null,creators:[]};
 const date=String(latest.data.stat_date),people=new Map<string,{username:string;diamonds:number;hours:number}>();
 for(let from=0;;from+=1000){
  const page=await submissionsSupabase.from('creator_daily_stats').select('id,creator_id,creator_username,diamonds,live_hours,data_period,graduation_status').eq('stat_date',date).order('id').range(from,from+999);
  if(page.error)throw Error(page.error.message);
  for(const r of page.data){const range=String(r.data_period||'').match(/^(\d{4}-\d{2}-\d{2})\s*~\s*(\d{4}-\d{2}-\d{2})$/);if(r.data_period==='mature_month_total'||range&&range[1]!==range[2]||/quit.*network/i.test(String(r.graduation_status||'')))continue;const username=String(r.creator_username||'').replace(/^@/,'').trim();if(username)people.set(String(r.creator_id||username.toLowerCase()),{username,diamonds:Number(r.diamonds)||0,hours:Number(r.live_hours)||0});}
  if(page.data.length<1000)break;
 }
 return {date,creators:[...people.values()].sort((a,b)=>b.diamonds-a.diamonds||a.username.localeCompare(b.username))};
},['subagency-whole-agency-leaderboard-v1'],{revalidate:300});
export async function GET(){try{return NextResponse.json(await load());}catch{return NextResponse.json({error:'Could not load the agency leaderboard. Please try again.'},{status:500});}}
