import {NextRequest,NextResponse} from 'next/server';
import {SEARCH_COOKIE,searchSessionValid} from '@/lib/creator-api-search/auth';
import {database} from '@/lib/creator-api-search/db';
export const dynamic='force-dynamic';
const prefix='creator-completed-setup:';
async function handle(request:NextRequest){
 const json=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
 if(['atlas','events'].includes(process.env.SITE_MODE||''))return json({error:'Not found'},404);
 if(!searchSessionValid(request.cookies.get(SEARCH_COOKIE)?.value))return json({error:'Leadership access required.'},401);
 if(request.method==='PUT'&&request.headers.get('origin')!==request.nextUrl.origin)return json({error:'Invalid request origin.'},403);
 try{
  const db=database();
  if(request.method==='GET'){
   const completed:Record<string,boolean>={};
   for(let from=0;;from+=500){const r=await db.from('poster_templates').select('name,template_json').like('name',prefix+'%').order('name').range(from,from+499);if(r.error)throw Error(r.error.message);for(const row of r.data)completed[decodeURIComponent(row.name.slice(prefix.length))]=row.template_json?.completed===true;if(r.data.length<500)break;}
   return json({completed});
  }
  const body=await request.json();
  if(typeof body.creatorId!=='string'||!body.creatorId.trim()||body.creatorId.length>200||typeof body.completed!=='boolean')return json({error:'Choose a creator and setup status.'},400);
  const r=await db.from('poster_templates').upsert({name:prefix+encodeURIComponent(body.creatorId),background_url:null,template_json:{completed:body.completed},updated_at:new Date().toISOString()},{onConflict:'name'});
  if(r.error)throw Error(r.error.message);
  return json({completed:body.completed});
 }catch{return json({error:'Could not load or save setup status. Please try again.'},500);}
}
export const GET=handle;export const PUT=handle;
