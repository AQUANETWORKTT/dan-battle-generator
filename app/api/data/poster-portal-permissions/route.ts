import {NextRequest,NextResponse} from 'next/server';
import {SEARCH_COOKIE,searchSessionValid} from '@/lib/creator-api-search/auth';
import {database} from '@/lib/creator-api-search/db';
import {posterPermissionManagers,loadPosterPortalPermissions,loadManyPosterPermissions} from '@/lib/poster-portal-permissions-server';
import {cleanPosterPermissions,posterPermissionKey,POSTER_PORTAL_SECTIONS,summarizePosterPermissions} from '@/lib/poster-portal-permissions';
export const dynamic='force-dynamic';
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'no-store'}});
export async function GET(req:NextRequest){
 if(!searchSessionValid(req.cookies.get(SEARCH_COOKIE)?.value))return json({error:'Leadership access required.'},401);
 try{const managers=await posterPermissionManagers(),key=req.nextUrl.searchParams.get('manager');
  if(key==='all')return json({managers,...summarizePosterPermissions(await loadManyPosterPermissions(managers.map(m=>m.key)))});
  if(key&&!managers.some(m=>m.key===key))return json({error:'Choose a current manager.'},400);
  return json({managers,...(key?{permissions:await loadPosterPortalPermissions(key)}:{})});
 }catch(e){return json({error:e instanceof Error?e.message:'Could not load permissions.'},500);}
}
export async function PATCH(req:NextRequest){
 if(!searchSessionValid(req.cookies.get(SEARCH_COOKIE)?.value))return json({error:'Leadership access required.'},401);
 if(req.headers.get('origin')&&req.headers.get('origin')!==req.nextUrl.protocol+'//'+(req.headers.get('host')||req.nextUrl.host))return json({error:'Invalid request origin.'},403);
 try{const body=await req.json(),managers=await posterPermissionManagers();
  if(body.managerKey==='all'){
   const change=body.change;
   if(!change||typeof change.allowed!=='boolean'||!['section','template'].includes(change.kind)||typeof change.id!=='string'||(change.kind==='section'&&!POSTER_PORTAL_SECTIONS.some(s=>s.id===change.id)))return json({error:'Choose a permission to apply to all managers.'},400);
   if(change.kind==='template'){const r=await database().from('poster_templates').select('template_json').eq('id',change.id).maybeSingle();if(r.error)throw Error(r.error.message);if(!r.data?.template_json?.avatar1||r.data.template_json.portalOwner)return json({error:'Choose an existing shared poster design.'},400);}
   const existing=await loadManyPosterPermissions(managers.map(m=>m.key));
   const updated=existing.map(value=>{const field=change.kind==='section'?'sections':'templateIds';return cleanPosterPermissions({...value,[field]:change.allowed?[...value[field],change.id]:value[field].filter(id=>id!==change.id)});});
   if(managers.length){const r=await database().from('poster_templates').upsert(managers.map((m,index)=>({name:posterPermissionKey(m.key),template_json:updated[index],background_url:null,updated_at:new Date().toISOString()})),{onConflict:'name'});if(r.error)throw Error(r.error.message);}
   return json({...summarizePosterPermissions(updated),updatedCount:managers.length});
  }
  if(!managers.some(m=>m.key===body.managerKey))return json({error:'Choose a current manager.'},400);
  if(!Array.isArray(body.sections)||body.sections.some((id:unknown)=>!POSTER_PORTAL_SECTIONS.some(s=>s.id===id))||!Array.isArray(body.templateIds)||body.templateIds.some((id:unknown)=>typeof id!=='string'))return json({error:'Invalid permissions.'},400);
  const permissions=cleanPosterPermissions(body);
  if(permissions.templateIds.length){const r=await database().from('poster_templates').select('id,template_json').in('id',permissions.templateIds);if(r.error)throw Error(r.error.message);if(r.data.length!==permissions.templateIds.length||r.data.some(row=>!row.template_json?.avatar1||row.template_json?.portalOwner))return json({error:'Choose existing shared poster designs.'},400);}
  const r=await database().from('poster_templates').upsert({name:posterPermissionKey(body.managerKey),template_json:permissions,background_url:null,updated_at:new Date().toISOString()},{onConflict:'name'});
  if(r.error)throw Error(r.error.message);return json({permissions});
 }catch(e){return json({error:e instanceof Error?e.message:'Could not save permissions.'},500);}
}
