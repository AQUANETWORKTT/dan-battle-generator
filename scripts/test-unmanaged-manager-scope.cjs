const fs=require('fs'),vm=require('vm'),ts=require('typescript'),assert=require('assert/strict');
function compile(file){return ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;}
const aliases={};vm.runInNewContext(compile('lib/recruitment-manager-aliases.ts'),{exports:aliases});
let account={manager_key:'firstclassagencyabbie'},ownerCookie=true,writes=0;
let records=[{id:'own',username:'own_creator',managerKey:'firstclassagencyabbieoutlookcom',reason:'away'},{id:'other',username:'private_creator',managerKey:'firstclassagencyolivia',reason:'away'}];
const api={};vm.runInNewContext(compile('app/api/manager-portal/[action]/route.ts'),{exports:api,Date,Map,Set,URL,process:{env:{}},require:n=>{
 if(n==='next/server')return {NextResponse:{json:(body,{status=200}={})=>({body,status})}};
 if(n==='@/lib/manager-portal')return {MANAGER_COOKIE:'manager',accountForSession:async t=>t==='session'?account:null};
 if(n==='@/lib/manager-portal-mode')return {MANAGER_POSTER_COOKIE:'poster'};
 if(n==='@/lib/creator-api-search/auth')return {SEARCH_COOKIE:'owner',searchSessionValid:t=>t==='signed-owner'};
 if(n==='@/lib/recruitment-manager-aliases')return aliases;
 if(n==='@/lib/unmanaged-creators')return {unmanagedCreators:async()=>records,saveUnmanagedCreators:async value=>{writes++;records=value;return records;}};
 if(n==='@/lib/manager-overview-server')return {loadOverview:async scope=>{assert.equal(scope,'firstclassagencyabbie');return {creators:[{id:'current-own',username:'verified_name',managerKey:'firstclassagencyabbie',hours:10}]};}};
 return {};
}});
function req(body,ownerView=false){return {method:body?'POST':'GET',headers:{get:()=>null},nextUrl:new URL('https://local/api/manager-portal/unmanaged'+(ownerView?'?scope=owner':'')),cookies:{get:k=>k==='manager'&&account?{value:'session'}:k==='owner'&&ownerCookie?{value:'signed-owner'}:undefined},json:async()=>body};}
const ctx={params:Promise.resolve({action:'unmanaged'})};
(async()=>{let r=await api.GET(req(),ctx);assert.deepEqual(r.body.records.map(r=>r.id),['own'],'Owner cookie does not leak other managers records into manager view');r=await api.GET(req(null,true),ctx);assert.equal(r.body.records.length,2);ownerCookie=false;assert.equal((await api.GET(req(null,true),ctx)).status,403);r=await api.POST(req({action:'return',id:'other'}),ctx);assert.equal(r.status,403);assert.equal(writes,0);const move=id=>({action:'move',creator:{id,username:'spoofed',managerKey:account.manager_key,hours:999},reason:'away'});assert.equal((await api.POST(req(move('other')),ctx)).status,403);assert.equal((await api.POST(req(move('foreign-current')),ctx)).status,403);r=await api.POST(req(move('current-own')),ctx);assert.equal(r.status,200);assert.equal(records.find(r=>r.id==='current-own').username,'verified_name');assert.equal(records.find(r=>r.id==='current-own').hoursAtMove,10);assert(!r.body.records.some(r=>r.id==='other'));r=await api.POST(req({action:'return',id:'own'}),ctx);assert.equal(r.status,200);assert(!r.body.records.some(r=>r.id==='other'));account=null;assert.equal((await api.GET(req(),ctx)).status,401);console.log('PASS: unmanaged own-manager scope, mixed-cookie isolation, explicit master access, aliases, cross-team read/write denial and server-verified creator identity.');})().catch(e=>{console.error(e);process.exitCode=1});
