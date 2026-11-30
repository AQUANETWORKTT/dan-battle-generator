import {NextRequest,NextResponse,after} from 'next/server';
import {SEARCH_COOKIE,searchSessionValid} from '@/lib/creator-api-search/auth';
import {database} from '@/lib/creator-api-search/db';
import {lookupCreatorRows,lookupAssignments} from '@/lib/bulk-creator-lookup-server';
import {normalizeLookupUsername,lookupManager} from '@/lib/bulk-creator-lookup';
import {manualManagerOptions,loadManualManagerChanges,manualManagerRecord} from '@/lib/manual-manager-changes-server';
import {applyManualManagerChanges,type ManualManagerChange} from '@/lib/manual-manager-changes';
import {recruitmentManagerIdentity} from '@/lib/recruitment-manager-aliases';
import {invalidatePortalData} from '@/lib/manager-portal-cache';
import {queueTeamPosterPreparation} from '@/lib/team-poster-preparation';
export const dynamic='force-dynamic';
export const maxDuration=300;
const json=(value:unknown,status=200)=>NextResponse.json(value,{status,headers:{'Cache-Control':'no-store'}});
async function creatorRow(id:string){const r=await database().from('creator_daily_stats').select('*').eq('creator_id',id).or('data_period.is.null,data_period.neq.mature_month_total').order('stat_date',{ascending:false}).order('id',{ascending:false}).limit(1).maybeSingle();if(r.error)throw Error(r.error.message);return r.data;}
async function handle(req:NextRequest){
 if(!searchSessionValid(req.cookies.get(SEARCH_COOKIE)?.value))return json({error:'Leadership access required.'},401);
 if(['atlas','events'].includes(process.env.SITE_MODE||''))return json({error:'Not found.'},404);
 if(req.method!=='GET'&&req.headers.get('origin')&&req.headers.get('origin')!==req.nextUrl.protocol+'//'+(req.headers.get('host')||req.nextUrl.host))return json({error:'Invalid request origin.'},403);
 try{
  if(req.method==='GET'){
   const username=normalizeLookupUsername(req.nextUrl.searchParams.get('username')||'');
   const [changes,managers,assignments]=await Promise.all([loadManualManagerChanges(),manualManagerOptions(),lookupAssignments()]);
   if(!username)return json({managers,changes:Object.values(changes)});
   if(!/^[a-z0-9._-]+$/.test(username))return json({error:'Enter one exact creator username.'},400);
   const match=(await lookupCreatorRows([username])).get(username);
   if(!match)return json({error:'Not found in database.'},404);
   if(!/^\d{10,}$/.test(match.creator_id||''))return json({error:'This record has no permanent Creator ID. It cannot be safely transferred through future uploads.'},400);
   const row=await creatorRow(match.creator_id!);if(!row)return json({error:'Creator no longer found.'},404);
   return json({managers,creator:{id:row.creator_id,username:row.creator_username,uploadedManager:lookupManager(row,assignments),uploadedEmail:row.manager_email||row.email||'',manager:lookupManager(applyManualManagerChanges([row],changes)[0],assignments),change:changes[row.creator_id]||null,row}});
  }
  const body=await req.json(),id=String(body.creatorId||'');if(!/^\d{10,}$/.test(id))return json({error:'Search for a creator first.'},400);
  const row=await creatorRow(id);if(!row)return json({error:'Creator not found.'},404);
  const db=database(),name=manualManagerRecord(id),old=await db.from('poster_templates').select('id,template_json,updated_at').eq('name',name).maybeSingle();if(old.error)throw Error(old.error.message);
  const savedRevision=old.data?.updated_at?new Date(old.data.updated_at).toISOString():null;
  if(savedRevision!==(body.revision||null))return json({error:'This transfer changed in another window. Search for the creator again before saving.'},409);
  const at=new Date().toISOString();let change:ManualManagerChange|null=null;
  if(req.method==='PUT'){
   const manager=(await manualManagerOptions()).find(m=>m.key===body.managerKey);if(!manager)return json({error:'Choose a manager from Manager Assignments.'},400);
   const email=String(body.managerEmail||manager.email).trim().toLowerCase();
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||recruitmentManagerIdentity(email)!==manager.key)return json({error:'Enter the correct email for the selected manager.'},400);
   change={creatorId:id,username:row.creator_username,managerKey:manager.key,managerEmail:email,managerName:manager.name,group:manager.group,updatedAt:at,history:[...(old.data?.template_json?.history||[]),{at,managerEmail:email,managerName:manager.name,action:'transfer'}]};
  }else if(req.method!=='DELETE')return json({error:'Method not allowed.'},405);
  const saved=change?old.data?await db.from('poster_templates').update({template_json:change,updated_at:at}).eq('id',old.data.id).eq('updated_at',old.data.updated_at).select('id').maybeSingle():await db.from('poster_templates').insert({name,template_json:change,background_url:null,updated_at:at}).select('id').maybeSingle():old.data?await db.from('poster_templates').delete().eq('id',old.data.id).eq('updated_at',old.data.updated_at).select('id').maybeSingle():{data:{id:'none'},error:null};
  if(saved.error?.code==='23505'||!saved.error&&!saved.data)return json({error:'This transfer changed while saving. Search again before saving.'},409);if(saved.error)throw Error(saved.error.message);
  invalidatePortalData();
  after(async()=>{try{await queueTeamPosterPreparation(req.nextUrl.origin);}catch(e){console.error('Poster refresh after manual transfer failed',e instanceof Error?e.message:'Unknown error');}});
  return json({change,revision:change?at:null});
 }catch(e){return json({error:e instanceof Error?e.message:'Could not load or save the transfer.'},500);}
}
export const GET=handle;export const PUT=handle;export const DELETE=handle;
