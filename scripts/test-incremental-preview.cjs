const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict');
function load(file,deps={}){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,Date,Intl,Promise,JSON,require:n=>{if(n in deps)return deps[n];throw Error('Missing dependency '+n);}});return exports;}
const targets=load('lib/incremental-targets.ts'),model=load('lib/incremental-preview.ts',{'./incremental-targets':targets});
const data={month:'2026-11',agencyTarget:50000000,day:27,diamonds:42000000,dataDate:'2026-11-27'};
const goal=model.incrementalDailyGoal(data,9,'2026-11-28');
assert.equal(goal.monthlyTotal,50000000);assert.equal(goal.diamondsRemaining,8000000);assert.equal(goal.daysRemaining,3);assert.equal(goal.perDay,2666667);
assert.equal(model.incrementalDailyGoal({...data,day:28},9,'2026-11-28').daysRemaining,2,'Do not count a completed upload day twice');
assert.equal(model.incrementalDailyGoal({...data,day:20},9,'2026-11-28').daysRemaining,3,'Do not add elapsed days when uploads are old');
assert.equal(model.incrementalDailyGoal(data,2,'2026-11-28').perDay,0);
assert.equal(model.incrementalDailyGoal(data,9,'2026-12-01').perDay,null);
assert.equal(model.incrementalDailyGoal({...data,day:30,diamonds:60000000},9,'2026-11-30').perDay,0);
assert.equal(model.incrementalDailyGoal({...data,month:'2028-02',day:28},9,'2028-02-29').daysRemaining,1);
assert.equal(model.londonDate(new Date('2026-06-30T23:30:00Z')),'2026-07-01');
assert.equal(model.londonDate(new Date('2026-11-28T23:30:00Z')),'2026-11-28');
async function run(){
 let reads=0,generation=0,day='2026-11-28',fail=false;const cache=new Map(),tags=[];
 const db={from(){return {select(){return this;},eq(){return this;},async maybeSingle(){return {data:{template_json:{agencyTarget:50000000}},error:null};}};}};
 const server=load('lib/incremental-preview-server.ts',{
  'server-only':{},'./creator-api-search/db':{database:()=>db},'./incremental-targets':targets,
  './incremental-preview':{londonDate:()=>day},'./manager-portal-cache':{PORTAL_DATA_TAG:'upload'},
  './manager-overview-server':{loadOverviewSnapshot:async(firstClass,all)=>{assert.equal(firstClass,false);assert.equal(all,true);reads++;if(fail)throw Error('Upload unavailable');return {month:day.slice(0,7),latest:day,dailyTotals:[{day:27,diamonds:42000000+generation}]};}},
  './local-portal-snapshot':{localPortalSnapshot:(_,build)=>build()},
  'next/cache':{unstable_cache:(build,keys,options)=>{tags.push(...options.tags);assert.equal(options.revalidate,false);return async(...args)=>{const key=JSON.stringify([keys,args,generation]);if(!cache.has(key)){const pending=build(...args);cache.set(key,pending);pending.catch(()=>cache.delete(key));}return cache.get(key);};}},
 });
 const [one,two]=await Promise.all([server.loadIncrementalPreview(),server.loadIncrementalPreview()]);assert.equal(one.diamonds,two.diamonds);assert.equal(reads,1,'Concurrent viewers share the calculation');
 await server.loadIncrementalPreview();assert.equal(reads,1,'Repeated page loads reuse shared summary');assert(tags.includes('upload'));
 generation++;assert.equal((await server.loadIncrementalPreview()).diamonds,42000001);assert.equal(reads,2,'A new upload must refresh the summary');
 day='2026-11-29';await server.loadIncrementalPreview();assert.equal(reads,3,'UK midnight creates a new daily cache key');
 generation++;fail=true;await assert.rejects(()=>server.loadIncrementalPreview(),/Upload unavailable/);fail=false;assert.equal((await server.loadIncrementalPreview()).diamonds,42000002,'A failed refresh is retryable and never falls back to yesterday');
 console.log('Incremental preview passed: monthly thresholds, daily catch-up, stale uploads, month end, leap year, UK dates, shared reads, concurrent viewers, upload invalidation, daily expiry and failure recovery.');
}
run().catch(e=>{console.error(e);process.exitCode=1;});
