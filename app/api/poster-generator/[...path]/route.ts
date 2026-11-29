import {POSTER_COOKIE,posterSessionValid} from '@/lib/poster-generator-auth';
import {MANAGER_POSTER_ONLY,MANAGER_POSTER_COOKIE} from '@/lib/manager-portal-mode';
import {NextRequest,NextResponse} from 'next/server';
import {MANAGER_COOKIE,accountForSession} from '@/lib/manager-portal';
import {GET as templates} from '@/app/api/poster-templates/route';
import {GET as fallbackAvatars} from '@/app/api/data-analysis/fallback-avatars/route';
import {POST as avatar} from '@/app/api/tiktok-avatar/route';
import {GET as avatarImage} from '@/app/api/tiktok-avatar-image/route';
import {loadPosterPortalPermissions} from '@/lib/poster-portal-permissions-server';
import {recruitmentManagerIdentity} from '@/lib/recruitment-manager-aliases';
import {database} from '@/lib/creator-api-search/db';

function safeImage(raw:string|null){
  try{const url=new URL(raw||'');return url.protocol==='https:'&&!url.username&&!url.password&&(!url.port||url.port==='443')&&/(^|\.)(tiktokcdn(?:-[a-z]+)?\.com|tiktokcdn\.us|tiktokv\.com|tiktok\.com|byteoversea\.com|ibytedtos\.com|ibyteimg\.com|byteimg\.com|muscdn\.com)$/i.test(url.hostname);}catch{return false;}
}
async function handle(request:NextRequest,context:{params:Promise<{path:string[]}>}){
  const path=(await context.params).path.join('/'),origin=request.headers.get('origin');
  // Next normalises localhost URLs; compare the actual request Host as well
  // so a local 127.0.0.1 login remains a same-origin request.
  const requestOrigin=request.nextUrl.protocol+'//'+(request.headers.get('host')||request.nextUrl.host);
  if(request.method!=='GET'&&origin&&origin!==requestOrigin)return NextResponse.json({error:'Origin not allowed.'},{status:403});
  const posterAccess=MANAGER_POSTER_ONLY&&posterSessionValid(request.cookies.get(POSTER_COOKIE)?.value);
  let account=null;try{account=await accountForSession(request.cookies.get(MANAGER_COOKIE)?.value)||await accountForSession(request.cookies.get(MANAGER_POSTER_COOKIE)?.value);}catch{}
  if(!posterAccess&&!account)return NextResponse.json({error:'Manager login required.'},{status:401});
  const permissions=account?await loadPosterPortalPermissions(account.manager_key):{sections:[],templateIds:[]};
  const owner=account?recruitmentManagerIdentity(account.manager_key):'';
  const ownedDesigns=async()=>{
    const rows=[];
    for(let from=0;;from+=500){const r=await database().from('poster_templates').select('id,name,background_url,template_json').eq('template_json->>portalOwner',owner).order('id').range(from,from+499);if(r.error)throw Error(r.error.message);rows.push(...r.data);if(r.data.length<500)break;}
    return rows.map(row=>({...row,name:row.template_json.portalName||row.name}));
  };
  if(path==='templates'&&request.method!=='GET'){
    if(!account||!permissions.sections.includes('templates'))return NextResponse.json({error:'Template editor permission required.'},{status:403});
    const body=await request.json().catch(()=>null);if(!body)return NextResponse.json({error:'Invalid template request.'},{status:400});
    const db=database(),setting=`manager-poster-defaults-v1:${owner}`;
    if(request.method==='POST'){
      const input=body.template,name=String(input?.name||'').trim(),layout=input?.template_json;
      if(!name||name.length>150||!layout?.avatar1||!layout?.avatar2||!layout?.username1||!layout?.username2)return NextResponse.json({error:'Name the poster template and include both creators.'},{status:400});
      const own=input.id?(await ownedDesigns()).find(row=>row.id===input.id):null;
      const record={name:`manager-poster-design:${owner}:${name}`,background_url:layout.backgroundUrl||null,template_json:{...layout,portalOwner:owner,portalName:name},updated_at:new Date().toISOString()};
      const query=own?db.from('poster_templates').update(record).eq('id',own.id).eq('template_json->>portalOwner',owner):db.from('poster_templates').insert(record);
      const r=await query.select('id,name,background_url,template_json').single();if(r.error)return NextResponse.json({error:r.error.code==='23505'?'A private template with this name already exists. Choose it from your list or use another name.':r.error.message},{status:r.error.code==='23505'?409:500});
      return NextResponse.json({template:{...r.data,name}});
    }
    if(request.method==='DELETE'){
      const r=await db.from('poster_templates').delete().eq('id',String(body.id||'')).eq('template_json->>portalOwner',owner).select('id');
      if(r.error)return NextResponse.json({error:r.error.message},{status:500});
      if(!r.data.length)return NextResponse.json({error:'Shared agency designs cannot be deleted here.'},{status:403});
      return NextResponse.json({ok:true});
    }
    if(request.method==='PUT'){
      if(!['poster-template-default','poster-template-2v2-default'].includes(body.settingKey))return NextResponse.json({error:'Invalid default.'},{status:400});
      const shared=await (await templates()).json();const allowed=new Set([...shared.managerTemplateIds||[],...permissions.templateIds,...(await ownedDesigns()).map(row=>row.id)]);
      if(!allowed.has(body.templateId))return NextResponse.json({error:'Design not allowed.'},{status:403});
      const previous=await db.from('poster_templates').select('template_json').eq('name',setting).maybeSingle();if(previous.error)return NextResponse.json({error:previous.error.message},{status:500});
      const r=await db.from('poster_templates').upsert({name:setting,template_json:{...previous.data?.template_json,[body.settingKey]:body.templateId},background_url:null,updated_at:new Date().toISOString()},{onConflict:'name'});
      return NextResponse.json(r.error?{error:r.error.message}:{ok:true},{status:r.error?500:200});
    }
  }
  if(request.method==='GET'&&path==='templates'){
    const response=await templates();if(!response.ok)return response;
    const data=await response.json();
    const allowed=new Set([...(Array.isArray(data.managerTemplateIds)?data.managerTemplateIds:[]),...permissions.templateIds]);
    const visible=[...(data.templates||[]).filter((row:{id:string})=>allowed.has(row.id)),...(account&&permissions.sections.includes('templates')?await ownedDesigns():[])];
    const visibleIds=new Set<string>(visible.map((row:{id:string})=>row.id));
    const defaults:Record<string,unknown>=Object.fromEntries(Object.entries(data.defaults||{}).filter(([,id])=>typeof id==='string'&&visibleIds.has(id)));
    if(account){const r=await database().from('poster_templates').select('template_json').eq('name',`manager-poster-defaults-v1:${owner}`).maybeSingle();if(r.error)return NextResponse.json({error:r.error.message},{status:500});for(const [key,id] of Object.entries(r.data?.template_json||{}))if(typeof id==='string'&&visibleIds.has(id))defaults[key]=id;}
    return NextResponse.json({templates:visible,defaults,permissions},{headers:{'Cache-Control':'no-store'}});
  }
  if(request.method==='GET'&&path==='fallback-avatars'){
    const response=await fallbackAvatars();if(!response.ok)return response;
    const data=await response.json();return NextResponse.json({avatars:(data.avatars||[]).filter((row:{imageUrl?:string})=>Boolean(row.imageUrl))});
  }
  if(request.method==='POST'&&path==='avatar'){
    const body=await request.clone().json().catch(()=>({}));
    if(!/^[a-zA-Z0-9._]{1,24}$/.test(String(body.username||'').replace(/^@/,'')))return NextResponse.json({error:'Invalid username.'},{status:400});
    return avatar(request);
  }
  if(request.method==='GET'&&path==='avatar-image'){
    if(!safeImage(request.nextUrl.searchParams.get('url')))return NextResponse.json({error:'Unsupported picture source.'},{status:400});
    return avatarImage(request);
  }
  return NextResponse.json({error:'This Poster Generator only creates posters from saved designs.'},{status:403});
}
export const GET=handle;
export const POST=handle;
export const PUT=handle;
export const DELETE=handle;
