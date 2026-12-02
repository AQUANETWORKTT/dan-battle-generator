import {NextRequest,NextResponse} from 'next/server';
import {SEARCH_COOKIE,searchSessionValid} from '@/lib/creator-api-search/auth';
import {database} from '@/lib/creator-api-search/db';
import {loadOverviewSnapshot} from '@/lib/manager-overview-server';
import {managerTrackerRows,type ManagerTargets} from '@/lib/manager-tracker';
export const dynamic='force-dynamic';
export const maxDuration=120;
async function handle(req:NextRequest){
 const json=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
 if(['atlas','events'].includes(process.env.SITE_MODE||''))return json({error:'Not found'},404);
 if(!searchSessionValid(req.cookies.get(SEARCH_COOKIE)?.value))return json({error:'Leadership access required.'},401);
 if(req.method!=='GET'&&req.headers.get('origin')&&req.headers.get('origin')!==req.nextUrl.protocol+'//'+(req.headers.get('host')||req.nextUrl.host))return json({error:'Invalid origin.'},403);
 try{
  const db=database(),[overview,assignment]=await Promise.all([loadOverviewSnapshot(true),db.from('poster_templates').select('template_json').eq('name','manager-assignment-settings').maybeSingle()]);if(assignment.error)throw Error(assignment.error.message);
  const rows=managerTrackerRows(assignment.data?.template_json?.assignments||{},overview.creators,overview.newCreatorTotals,overview.latest),name='manager-tracker-v1:'+overview.month;
  const stored=await db.from('poster_templates').select('id,updated_at,template_json').eq('name',name).maybeSingle();if(stored.error)throw Error(stored.error.message);
  if(req.method==='GET')return json({month:overview.month,latest:overview.latest,rows,targets:stored.data?.template_json?.targets||{},updatedAt:stored.data?.updated_at||null});
  const body=await req.json();if(body.month!==overview.month)return json({error:'The upload month changed. Refresh before saving.'},409);
  if(body.updatedAt!==(stored.data?.updated_at||null))return json({error:'Targets changed elsewhere. Refresh before saving.'},409);
  if(!body.targets||typeof body.targets!=='object'||Array.isArray(body.targets))return json({error:'Enter manager targets.'},400);
  const allowed=new Set(rows.map(row=>row.key)),targets:Record<string,ManagerTargets>={};
  for(const [key,raw] of Object.entries(body.targets)){if(!allowed.has(key))return json({error:'Choose a manager from Manager Assignments.'},400);const value=raw as ManagerTargets;const valid=(n:unknown)=>n===null||typeof n==='number'&&Number.isSafeInteger(n)&&n>=0&&n<=1e12;if(!value||!valid(value.recruits)||!valid(value.diamonds))return json({error:'Targets must be positive whole numbers, zero, or blank.'},400);targets[key]={recruits:value.recruits,diamonds:value.diamonds};}
  const values={name,template_json:{targets},background_url:null,updated_at:new Date().toISOString()};const saved=stored.data?await db.from('poster_templates').update(values).eq('id',stored.data.id).eq('updated_at',stored.data.updated_at).select('updated_at').maybeSingle():await db.from('poster_templates').insert(values).select('updated_at').single();
  if(saved.error?.code==='23505'||!saved.error&&!saved.data)return json({error:'Targets changed elsewhere. Refresh before saving.'},409);if(saved.error)throw Error(saved.error.message);
  return json({targets,updatedAt:saved.data!.updated_at});
 }catch(e){return json({error:e instanceof Error?e.message:'Could not load Manager Tracker.'},500);}
}
export const GET=handle;export const PUT=handle;
