const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict');
function load(file){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,Date,Map,Set,require:n=>n.startsWith('.')?load(path.resolve(path.dirname(file),n+'.ts')):require(n)});return exports;}
const {creatorJoiningDate,elapsedJoiningDays}=load('lib/creator-joining-date.ts'),reminder=load('lib/app-link-reminder.ts'),{buildCreatorHistory}=load('lib/creator-history.ts');
function check(joined,days,expected){const rows=[{stat_date:'2026-12-02',days_since_joining:days,join_time:joined+' 12:30:00 (UTC+0)'}],date=creatorJoiningDate(rows);assert.equal(date.date,joined);assert.equal(buildCreatorHistory(rows).joinedDate,joined);assert.equal(reminder.appLinkDue({joinedDate:date.date,appLinkDays:elapsedJoiningDays(date.date,'2026-12-03')}),expected);}
check('2026-12-02',2,false);check('2026-12-01',3,false);check('2026-11-30',4,true);check('2026-11-29',5,false);
assert.equal(creatorJoiningDate([{stat_date:'2026-12-02',days_since_joining:2}]).date,'2026-12-02','First saved day must not be backdated just because the counter already says 2');
assert.equal(elapsedJoiningDays('2026-10-24','2026-10-27'),3,'Calendar days remain stable across UK daylight saving');
assert.equal(reminder.appLinkDue({appLinkDays:null}),false);
assert(reminder.appLinkDue({joinedDate:'2026-11-30',appLinkDays:4}),'Keep a new unfinished reminder after its due day');
assert(!reminder.appLinkDue({joinedDate:'2026-01-01',appLinkDays:324}),'No historic backlog');
const creator={id:'123',managerKey:'abbie',appLinkDays:5};
assert.equal(reminder.appLinkTaskId(creator),'app-link:123','Onboarding completion must not reset each month');
assert(reminder.appLinkCompleted(creator,[{id:'app-link:2026-10:123',managerKey:'abbie',completed:true}]),'Preserve previously completed month-based reminders');
assert(!reminder.appLinkCompleted(creator,[{id:'app-link:2026-10:123',managerKey:'abbie',completed:true},{id:'app-link:123',managerKey:'abbie',completed:false}]),'New explicit undo overrides old completion');
console.log('App-link reminder passed: actual join date, 30 November joining cutoff for reminders due from 3 December, overdue tasks, lookup consistency, DST and persistent completion.');

const due={...creator,joinedDate:'2026-11-30'};
const done=[{id:'app-link:123',managerKey:'abbie',completed:true,completedAt:'2026-12-05T14:00:00Z'}];
assert(reminder.appLinkVisible(due,done,new Date('2026-12-05T23:59:59Z')),'Show completion for the rest of that day');
assert(!reminder.appLinkVisible(due,done,new Date('2026-12-06T00:00:00Z')),'Hide at next UK midnight');
assert(reminder.appLinkVisible(due,[],new Date('2026-12-06T00:00:00Z')),'Unfinished reminders carry forward');
assert(!reminder.appLinkVisible(due,[{...done[0],completedAt:undefined}],new Date('2026-12-06T00:00:00Z')),'Legacy completions do not linger');
assert(reminder.appLinkVisible(due,[{...done[0],completedAt:'2027-07-01T23:30:00Z'}],new Date('2027-07-02T12:00:00Z')),'Completion date uses UK summer time');
assert(!reminder.appLinkVisible(due,[{...done[0],completedAt:'2027-07-01T23:30:00Z'}],new Date('2027-07-02T23:00:00Z')),'Summer midnight rollover');
assert(reminder.appLinkVisible({id:'new',managerKey:'abbie',joinedDate:'2026-12-03',appLinkDays:3},done,new Date('2026-12-06T10:00:00Z')),'Newly due creators appear independently');
console.log('Completion rollover passed: same day, next day, UK DST, legacy completions and new reminders.');

assert(!reminder.appLinkOverdue({joinedDate:"2026-11-30",appLinkDays:3}));assert(reminder.appLinkOverdue({joinedDate:"2026-11-30",appLinkDays:4}));assert(reminder.appLinkVisible({id:"pending",managerKey:"ash",joinedDate:"2026-11-30",appLinkDays:60},[]));

assert(!reminder.appLinkDue({joinedDate:"2026-11-29",appLinkDays:90}),"Current backlog must stay excluded even on future uploads");assert(!reminder.appLinkDue({joinedDate:"2026-11-30",appLinkDays:2}),"Nothing new due on 2 December");assert(reminder.appLinkDue({joinedDate:"2026-11-30",appLinkDays:3}),"First new reminder is due on 3 December");
