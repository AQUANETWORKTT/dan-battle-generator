const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict');
const path=require('node:path');
function loadPure(file){const output={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports:output,Date,Map,Set,require:name=>name.startsWith('.')?loadPure(path.resolve(path.dirname(file),name+'.ts')):require(name)});return output;}
const exportsObject=loadPure('lib/creator-overview.ts');
const {creatorOverviewData,sortCreatorOverview,hasShortStreams,creatorEph}=exportsObject;
const creator={id:'1',username:'zero-live',manager:'Team Abbie',managerKey:'abbie',group:'Team Dan / James',diamonds:50,hours:2,ephDiamonds:35000,ephHours:2,validDays:0,agencyDays:10,previousDiamonds:300,comparedCurrent:50,comparedPrevious:100,hasPreviousRecords:true,joinedDate:'2026-11-01',lastLive:null,timeline:[{date:'2026-12-09',known:true,hours:0,streams:1,diamonds:0},{date:'2026-12-08',known:true,hours:0,streams:0,diamonds:0},{date:'2026-12-07',known:false,hours:0,streams:0,diamonds:0}]};
const snapshot={latest:'2026-12-09',month:'2026-12',comparable:true,creators:[creator,{...creator,id:'2',username:'new',joinedDate:'2026-12-09',diamonds:100},{...creator,id:'3',group:'Excluded'}]};
const result=creatorOverviewData(snapshot);
assert.equal(creatorEph(35000,2),85);assert.equal(creatorEph(35000,0),null);assert.equal(creatorEph(0,2),0);
assert.equal(result.creators[0].joinedDate,'2026-11-01');assert.equal(result.creators[0].onboarding,true);assert.equal(result.creators[0].hours,2);
assert.equal(creatorOverviewData({...snapshot,creators:[{...creator,agencyDays:15}]}).creators[0].onboarding,false);
assert.equal(creatorOverviewData({...snapshot,creators:[{...creator,agencyDays:null}]}).creators[0].onboarding,false);

assert.equal(result.creators.length,2);assert.equal(result.dates.length,14);assert.equal(result.dates[0],'2026-11-26');assert.equal(result.dates.at(-1),'2026-12-09');
const first=result.creators[0];assert.equal(first.days.at(-1).state,'live','Zero diamonds with LIVE streams must remain recorded LIVE');assert.equal(first.days.at(-1).diamonds,0);assert.equal(first.days.at(-2).state,'inactive');assert.equal(first.days.at(-3).state,'unknown');assert.equal(first.change,-50);assert.equal(first.lastLive,'2026-12-09');assert.equal(result.creators[1].days.at(-2).state,'unknown','Before joining must not be inactive');
const above=creatorOverviewData({...snapshot,creators:[{...creator,timeline:[{date:'2026-12-09',known:true,hours:1,streams:1,diamonds:20}]}]}).creators[0];assert.equal(above.days.at(-1).diamonds,20);
assert.equal(above.days.at(-1).short,false,'A full hour is not a short LIVE day');
const short=creatorOverviewData({...snapshot,creators:[{...creator,timeline:[{date:'2026-12-09',known:true,hours:0.75,streams:2,battles:6,diamonds:1234}]}]}).creators[0].days.at(-1);
assert.equal(short.short,true);assert.equal(short.hours,0.75);assert.equal(short.streams,2);assert.equal(short.battles,6);assert.equal(short.diamonds,1234);assert.equal(first.days.at(-2).short,false);assert.equal(first.days.at(-3).short,false);
assert.equal(short.shortStreams,true);assert.equal(above.days.at(-1).shortStreams,false);
const streamDay=(hours,streams)=>creatorOverviewData({...snapshot,creators:[{...creator,timeline:[{date:'2026-12-09',known:true,hours,streams,battles:0,diamonds:10}]}]}).creators[0].days.at(-1);
assert.equal(streamDay(2,5).shortStreams,true,'Multiple streams can flag short streams on a full LIVE day');assert.equal(streamDay(2,3).shortStreams,false);assert.equal(hasShortStreams(streamDay(2,3),60),true);assert.equal(hasShortStreams(streamDay(25/60,1),25),false,'Exactly 25 minutes is not short');assert.equal(hasShortStreams(streamDay(24/60,1),25),true);assert.equal(hasShortStreams(streamDay(1,1),60),false,'Exactly one hour is not short');assert.equal(streamDay(2,3).short,false);assert.equal(streamDay(2,2).shortStreams,false);assert.equal(first.days.at(-3).shortStreams,false,'Missing data must not flag short streams');
assert.equal(creatorOverviewData({...snapshot,comparable:false}).creators[0].change,null);assert.equal(creatorOverviewData({...snapshot,creators:[{...creator,comparedPrevious:0}]}).creators[0].change,null);
assert.equal(sortCreatorOverview(result.creators,'diamonds')[0].id,'2');assert.equal(sortCreatorOverview([{...first,id:'old',lastLive:'2026-12-01'},first],'away')[0].id,'old');assert.equal(result.creators[0].id,'1','Sorting must not mutate the loaded roster');
const ephRows=[{...first,id:'no-hours',diamonds:999999,hours:0,ephDiamonds:999999,ephHours:0},{...first,id:'low',diamonds:70000,hours:10,ephDiamonds:70000,ephHours:10},{...first,id:'high',diamonds:35000,hours:1,ephDiamonds:35000,ephHours:1}];
assert.equal(sortCreatorOverview(ephRows,'eph')[0].id,'high');assert.equal(sortCreatorOverview(ephRows,'eph').at(-1).id,'no-hours');
assert.equal(ephRows[0].id,'no-hours');
const {overview}=loadPure('lib/manager-overview.ts');
const history=['2026-11-09','2026-11-10','2026-11-25','2026-12-09'].map(stat_date=>({creator_id:'rolling',creator_username:'rolling',manager_email:'manager',stat_date,diamonds:35000,live_hours:1,matches:0,live_streams:1,valid_live_days:1,join_time:'2026-10-01'}));
const rolling=overview(history,'2026-12-09',null,{}, {},true).creators[0];assert.equal(rolling.ephDiamonds,105000,'30-day totals include day 30 and exclude day 31');assert.equal(rolling.ephHours,3);assert.equal(rolling.timeline.length,14);assert.equal(rolling.timeline.reduce((sum,d)=>sum+d.diamonds,0),35000,'EPH includes activity outside the displayed 14 days');
assert.equal(creatorOverviewData(overview(history,'2026-12-09',null,{}, {},true)).creators[0].ephDiamonds,105000);
const joined=overview(history.map(r=>({...r,join_time:'2026-12-01'})),'2026-12-09',null,{}, {},true).creators[0];assert.equal(joined.ephDiamonds,35000,'New joiners use only activity since joining within the 30-day window');
const profile=creatorOverviewData({...snapshot,creators:[{...creator,previousDiamonds:300000,diamonds:300000,validDays:7,hours:15,diamondForecast:400000,potential:{potential:400000}}]}).creators[0];assert.equal(profile.predictedDiamonds,400000);assert.equal(profile.maintenance.status,'Maintenance requirements met');assert.equal(profile.maintenance.target,300000);

const {creatorDiamondForecast}=loadPure('lib/creator-diamond-forecast.ts');
assert.equal(creatorDiamondForecast(110000,'2026-12-11',[]),310000,'No prior data uses full-month run rate');
const lateMonth=Array.from({length:30},(_,i)=>({date:'2026-11-'+String(i+1).padStart(2,'0'),known:true,diamonds:i<11?1000:10000}));
assert(creatorDiamondForecast(110000,'2026-12-11',lateMonth)>310000,'A stronger prior late month increases the forecast');
assert(creatorDiamondForecast(110000,'2026-12-11',lateMonth.map(p=>({...p,diamonds:11000-p.diamonds})))>=310000,'Prior early-month strength cannot lower the run-rate floor');
assert.equal(creatorDiamondForecast(110000,'2026-12-11',lateMonth.slice(1)),310000,'Incomplete prior month uses the run-rate floor');
assert.equal(creatorDiamondForecast(110000,'2026-12-31',lateMonth),110000,'Completed month remains actual diamonds');
// Leadership authorization must run before loading any creator data.
let loads=0;const routeExports={};const env={SITE_MODE:''};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('app/api/data/creator-overview/route.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports:routeExports,process:{env},require:name=>name==='next/server'?{NextResponse:{json:(body,options)=>({body,...options})}}:name.includes('/auth')?{SEARCH_COOKIE:'auth',searchSessionValid:t=>t==='leadership'}:name.includes('manager-overview-server')?{loadOverviewSnapshot:async()=>{loads++;return snapshot;}}:{creatorOverviewData}});
(async()=>{let response=await routeExports.GET({cookies:{get:()=>undefined}});assert.equal(response.status,401);assert.equal(loads,0);response=await routeExports.GET({cookies:{get:()=>({value:'manager'})}});assert.equal(response.status,401);assert.equal(loads,0);response=await routeExports.GET({cookies:{get:()=>({value:'leadership'})}});assert.equal(response.status,200);assert.equal(loads,1);assert.equal(response.body.creators.length,2);env.SITE_MODE='atlas';response=await routeExports.GET({cookies:{get:()=>({value:'leadership'})}});assert.equal(response.status,404);assert.equal(loads,1);console.log('Creator Overview passed: daily colours, zero LIVE, missing data, joining boundary, comparison coverage, sorting and leadership-only API.');})().catch(e=>{console.error(e);process.exitCode=1;});
