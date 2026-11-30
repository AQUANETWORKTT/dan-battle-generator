const fs=require('fs'),vm=require('vm'),ts=require('typescript'),assert=require('node:assert/strict');
const env={},requests=[];let payload={rate:.78,date:'2026-11-30'},ok=true;
const exportsBox={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/team-earnings-server.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports:exportsBox,Date,Map,Set,AbortSignal,process:{env},fetch:async(url,options)=>{requests.push({url,options});return {ok,json:async()=>payload}},require:name=>name==='./portal-result-cache'?{portalResultCache:fn=>fn}:{} });
(async()=>{
 const rate=exportsBox.earningsExchangeRate;assert.equal((await rate(.77)).source,'Manual');assert.equal(requests.length,0);
 const fallback=await rate(null);assert.equal(fallback.rate,.78);assert.match(fallback.source,/ECB/);assert.match(fallback.notice,/not connected/);
 env.REVOLUT_BUSINESS_API_KEY='test-read-only-key';payload={from:{currency:'USD'},to:{currency:'GBP'},rate:.785,rate_date:'2026-11-30T10:00:00Z'};
 const revolut=await rate(null);assert.equal(revolut.source,'Revolut');assert.equal(revolut.rate,.785);assert.match(requests.at(-1).url,/from=USD&to=GBP/);assert.equal(requests.at(-1).options.next.revalidate,300);assert.equal(requests.at(-1).options.headers.Authorization,'Bearer test-read-only-key');
 payload={...payload,from:{currency:'GBP'},to:{currency:'USD'}};await assert.rejects(()=>rate(null),/invalid USD/);
 ok=false;const before=requests.length;await assert.rejects(()=>rate(null),/Revolut rate unavailable/);assert.equal(requests.length,before+1,'Never silently replace a failed configured Revolut quote with another provider');
 console.log('Exchange rates passed: manual override, clearly labelled ECB fallback, read-only Revolut quote, correct direction, five-minute refresh, validation and no silent provider swap.');
})().catch(e=>{console.error(e);process.exitCode=1;});
