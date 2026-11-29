const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict');
function load(file,deps){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,Response,URL,Date,Set,Map,console,require:n=>{if(n in deps)return deps[n];throw Error('Unexpected dependency '+n);}});return exports;}
const aliases=load('lib/recruitment-manager-aliases.ts',{}),model=load('lib/poster-portal-permissions.ts',{'./recruitment-manager-aliases':aliases});
assert.equal(model.cleanPosterPermissions(null).sections.length,0);assert.equal(model.posterModeAllowed('single',model.cleanPosterPermissions({})),true);assert.equal(model.posterModeAllowed('mass',model.cleanPosterPermissions({})),false);assert.equal(model.posterModeAllowed('templates',{sections:['templates']}),false);assert.equal(model.posterPermissionKey('firstclassagency_ash@outlook.com'),model.posterPermissionKey('firstclassagency_kyranash@outlook.com'));
let counter=0;const records=new Map();
const layout={avatar1:{},avatar2:{},username1:{},username2:{}};
records.set('global',{id:'global',name:'Global',template_json:layout});records.set('extra',{id:'extra',name:'Extra',template_json:layout});records.set('private-b',{id:'private-b',name:'Other private',template_json:{...layout,portalOwner:'b',portalName:'Private B'}});
const db={from(){let filters=[],operation='select',values,id;const q={select(){return q},eq(k,v){filters.push([k,v]);return q},in(k,v){filters.push([k,v]);return q},order(){return q},async range(){return execute()},async maybeSingle(){const r=execute();return {...r,data:r.data[0]||null}},async single(){const r=execute();return {...r,data:r.data[0]||null}},update(v){operation='update';values=v;return q},delete(){operation='delete';return q},insert(v){operation='insert';values=v;return q},async upsert(v){if(Array.isArray(v)){for(const item of v)await db.from().upsert(item);return {data:null,error:null};}const prior=[...records.values()].find(r=>r.name===v.name);const row={id:prior?.id||'new'+(++counter),...v};records.set(row.id,row);return {data:null,error:null}},then(resolve,reject){return Promise.resolve(execute()).then(resolve,reject)}};
function execute(){let rows=[...records.values()].filter(row=>filters.every(([k,v])=>{const current=k==='template_json->>portalOwner'?row.template_json.portalOwner:row[k];return Array.isArray(v)?v.includes(current):current===v;}));if(operation==='insert'){const row={id:'new'+(++counter),...values};records.set(row.id,row);rows=[row];}if(operation==='update')rows=rows.map(row=>{const next={...row,...values};records.set(row.id,next);return next;});if(operation==='delete')rows.forEach(row=>records.delete(row.id));return {data:rows,error:null};}return q;}};
const managers=[{key:'a',name:'Team A',group:'Team Dan / James'},{key:'b',name:'Team B',group:'Team Mike / Indi'}];
const server=load('lib/poster-portal-permissions-server.ts',{'server-only':{},'./creator-api-search/db':{database:()=>db},'./earnings-manager-assignments':{},'./poster-portal-permissions':model});
const next={NextResponse:{json:Response.json}};
const permissionApi=load('app/api/data/poster-portal-permissions/route.ts',{'next/server':next,'@/lib/creator-api-search/auth':{SEARCH_COOKIE:'leadership',searchSessionValid:t=>t==='signed'},'@/lib/creator-api-search/db':{database:()=>db},'@/lib/poster-portal-permissions-server':{...server,posterPermissionManagers:async()=>managers},'@/lib/poster-portal-permissions':model});
const templates=async()=>Response.json({templates:[records.get('global'),records.get('extra')],managerTemplateIds:['global'],defaults:{'poster-template-default':'global'}});
const posterApi=load('app/api/poster-generator/[...path]/route.ts',{'next/server':next,'@/lib/poster-generator-auth':{POSTER_COOKIE:'guest',posterSessionValid:t=>t==='signed'},'@/lib/manager-portal-mode':{MANAGER_POSTER_ONLY:true,MANAGER_POSTER_COOKIE:'legacy'},'@/lib/manager-portal':{MANAGER_COOKIE:'manager',accountForSession:async token=>['a','b'].includes(token)?{manager_key:token}:null},'@/lib/poster-portal-permissions-server':server,'@/lib/recruitment-manager-aliases':aliases,'@/lib/creator-api-search/db':{database:()=>db},'@/app/api/poster-templates/route':{GET:templates},'@/app/api/data-analysis/fallback-avatars/route':{},'@/app/api/tiktok-avatar/route':{},'@/app/api/tiktok-avatar-image/route':{}});
function request(method,body={},cookies={},path='templates'){return {method,nextUrl:new URL('http://localhost:3000/api/poster-generator/'+path),headers:new Headers(),cookies:{get:k=>cookies[k]?{value:cookies[k]}:undefined},json:async()=>body,clone(){return this;}};}
const call=(method,body={},cookies={manager:'a'})=>posterApi[method](request(method,body,cookies),{params:Promise.resolve({path:['templates']})});
async function grant(key,sections,templateIds=[]){return permissionApi.PATCH(request('PATCH',{managerKey:key,sections,templateIds},{leadership:'signed'}));}
(async()=>{
 assert.equal((await permissionApi.GET(request('GET'))).status,401);
 assert.equal((await permissionApi.PATCH(request('PATCH',{managerKey:'a',sections:['mass'],templateIds:[]},{manager:'a'}))).status,401);
 assert.equal((await grant('missing',['mass'])).status,400);assert.equal((await grant('a',['invalid'])).status,400);
 assert.equal((await call('POST',{template:{name:'Denied',template_json:layout}})).status,403);
 let data=await (await call('GET')).json();assert.deepEqual(data.templates.map(r=>r.id),['global']);assert.equal(data.permissions.sections.length,0);
 assert.equal((await grant('a',['mass','h2h','templates'],['extra'])).status,200);
 data=await (await call('GET',{}, {manager:'a',guest:'signed'})).json();assert.deepEqual(data.templates.map(r=>r.id),['global','extra'],'A guest cookie must not hide a signed manager grant');assert(data.permissions.sections.includes('mass'));
 const b=await (await call('GET',{}, {manager:'b'})).json();assert.deepEqual(b.templates.map(r=>r.id),['global'],'A grant must not affect other managers');
 const saved=await (await call('POST',{template:{id:'global',name:'Private copy',template_json:{...layout,portalOwner:'b'}}})).json();assert.equal(saved.template.template_json.portalOwner,'a');assert.notEqual(saved.template.id,'global');assert.equal(records.get('global').name,'Global');
 assert.equal((await call('DELETE',{id:'global'})).status,403);assert.equal((await call('DELETE',{id:'private-b'})).status,403);
 assert.equal((await call('PUT',{settingKey:'poster-template-default',templateId:saved.template.id})).status,200);
 data=await (await call('GET')).json();assert.equal(data.defaults['poster-template-default'],saved.template.id);assert(!data.templates.some(r=>r.id==='private-b'));
 assert.equal((await grant('a',[])).status,200);assert.equal((await call('POST',{template:{id:saved.template.id,name:'Now denied',template_json:layout}})).status,403);
 data=await (await call('GET')).json();assert.deepEqual(data.templates.map(r=>r.id),['global']);assert.equal(data.defaults['poster-template-default'],'global');
 const guest=await (await call('GET',{}, {guest:'signed'})).json();assert.deepEqual(guest.templates.map(r=>r.id),['global']);assert.equal(guest.permissions.sections.length,0);
 assert.equal((await call('GET',{}, {})).status,401);
 // Bulk changes must touch only the chosen flag, preserving individual grants.
 await grant('a',['h2h','templates'],['extra']);await grant('b',['2v2']);
 const bulk=change=>permissionApi.PATCH(request('PATCH',{managerKey:'all',change},{leadership:'signed'}));
 const aggregateRequest=request('GET',{}, {leadership:'signed'});aggregateRequest.nextUrl.searchParams.set('manager','all');
 let aggregate=await (await permissionApi.GET(aggregateRequest)).json();assert(aggregate.mixed,JSON.stringify(aggregate));assert(aggregate.mixed.sections.includes('h2h'));assert(!aggregate.permissions.sections.includes('h2h'));
 const enabled=await bulk({kind:'section',id:'mass',allowed:true});assert.equal(enabled.status,200);aggregate=await enabled.json();assert.equal(aggregate.updatedCount,2);assert(aggregate.permissions.sections.includes('mass'));assert(aggregate.mixed.sections.includes('templates'));
 let a=await server.loadPosterPortalPermissions('a'),bb=await server.loadPosterPortalPermissions('b');assert(a.sections.includes('h2h'));assert(bb.sections.includes('2v2'));assert(a.templateIds.includes('extra'));assert(!bb.templateIds.includes('extra'));
 assert.equal((await bulk({kind:'template',id:'extra',allowed:true})).status,200);assert((await server.loadPosterPortalPermissions('b')).templateIds.includes('extra'));
 assert.equal((await bulk({kind:'section',id:'mass',allowed:false})).status,200);a=await server.loadPosterPortalPermissions('a');bb=await server.loadPosterPortalPermissions('b');assert(!a.sections.includes('mass'));assert(!bb.sections.includes('mass'));assert(a.sections.includes('h2h'));assert(bb.sections.includes('2v2'));
 assert.equal((await bulk({kind:'section',id:'invalid',allowed:true})).status,400);assert.equal((await bulk({kind:'template',id:'private-b',allowed:true})).status,400);
 assert.equal((await permissionApi.PATCH(request('PATCH',{managerKey:'all',change:{kind:'section',id:'mass',allowed:true}},{manager:'a'}))).status,401);
 console.log('Portal permissions passed: unchanged defaults, signed leadership writes, per-manager grants/revocation, guest isolation, additional designs, private template copies, ownership checks and private defaults.');
 console.log('All-managers checks passed: mixed access, bulk enable/disable, bulk designs, unrelated individual grants preserved and unauthorized bulk writes rejected.');
})().catch(e=>{console.error(e);process.exitCode=1;});
