import {earningsManagerAssignments} from './earnings-manager-assignments';
import {recruitmentTeamOwner} from './recruitment-team-owner';
export type ManagerTargets={recruits:number|null;diamonds:number|null};
export type TrackerRow={key:string;name:string;group:string;creators:number;recruits:number;diamonds:number;inactive:number;under1000:number};
export function targetPace(actual:number,target:number|null,progress:number){
 if(target===null)return {status:'unset' as const,completion:0,pace:0,expected:0,remaining:0};
 const expected=target*Math.max(0,Math.min(1,progress)),pace=expected>0?actual/expected:1;
 return {status:actual>=target||pace>=1?'green' as const:pace>=.8?'orange' as const:'red' as const,completion:target>0?Math.min(1,actual/target):1,pace,expected,remaining:Math.max(0,target-actual)};
}
export function trackerStatus(row:TrackerRow,targets:ManagerTargets,progress:number){
 const states=[targetPace(row.recruits,targets.recruits,progress),targetPace(row.diamonds,targets.diamonds,progress)].map(s=>s.status);
 return states.includes('red')?'red':states.includes('orange')?'orange':states.every(s=>s==='unset')?'unset':'green';
}
type Creator={managerKey:string;diamonds:number;lastLive:string|null;agencyDays:number|null};
export function managerTrackerRows(assignments:Parameters<typeof earningsManagerAssignments>[0],creators:Creator[],recruitment:{managerKey:string;count:number}[],latest:string){
 const resolved=earningsManagerAssignments(assignments),rows=new Map<string,TrackerRow>();
 for(const [raw,group] of Object.entries(resolved.groups)){if(!['Team Dan / James','Team Mike / Indi'].includes(group))continue;const key=recruitmentTeamOwner(raw);if(!key||rows.has(key))continue;rows.set(key,{key,name:key==='firstclassagencydan'?'Dan / James':(resolved.names[key]||resolved.names[raw]||key).replace(/^team\s+/i,''),group,creators:0,recruits:0,diamonds:0,inactive:0,under1000:0});}
 for(const c of creators){const row=rows.get(recruitmentTeamOwner(c.managerKey));if(!row)continue;row.creators++;row.diamonds+=c.diamonds;row.under1000+=Number(c.diamonds<1000);const days=c.lastLive?(Date.parse(latest+'T12:00:00Z')-Date.parse(c.lastLive+'T12:00:00Z'))/86400000:c.agencyDays;row.inactive+=Number(days!==null&&days>=14);}
 for(const r of recruitment){const row=rows.get(recruitmentTeamOwner(r.managerKey));if(row)row.recruits+=r.count;}
 // Targets for team leads include their assigned juniors. Owner targets
 // cover their entire side. Roll up from direct rows, never from aggregates.
 const direct=new Map([...rows].map(([key,row])=>[key,{...row}]));
 for(const [key,row] of rows){const members=new Set([key]);
  if(['firstclassagencydan','mikehalesjb','firstclassindi'].includes(key)){for(const [child,value] of direct)if(value.group===row.group)members.add(child);}
  else {let changed=true;while(changed){changed=false;for(const [child,parent] of Object.entries(resolved.parents)){const childKey=recruitmentTeamOwner(child),parentKey=recruitmentTeamOwner(parent);if(members.has(parentKey)&&!members.has(childKey)&&direct.get(childKey)?.group===row.group){members.add(childKey);changed=true;}}}}
  for(const field of ['creators','recruits','diamonds','inactive','under1000'] as const)row[field]=[...members].reduce((sum,member)=>sum+(direct.get(member)?.[field]||0),0);
 }
 return [...rows.values()].sort((a,b)=>a.name.localeCompare(b.name));
}
const cleanName=(s:string)=>s.toLowerCase().replace(/^team\s+/,'').replace(/[^a-z0-9]/g,'');
export function importManagerTargets(cells:unknown[][],managers:TrackerRow[]){
 const aliases=new Map<string,Set<string>>();for(const m of managers)for(const a of [m.name,m.key]){const k=cleanName(a),set=aliases.get(k)||new Set();set.add(m.key);aliases.set(k,set);}
 const headerIndex=cells.findIndex(row=>row.some(v=>['manager','managername'].includes(cleanName(String(v??'')))));
 if(headerIndex<0)throw Error('Include a header row: Manager, Recruitment target, Diamond target.');
 const headers=cells[headerIndex].map(v=>cleanName(String(v??''))),managerCol=headers.findIndex(v=>['manager','managername'].includes(v)),recruitsCol=headers.findIndex(v=>['recruitmenttarget','recruittarget','recruits','recruitment'].includes(v)),diamondsCol=headers.findIndex(v=>['diamondtarget','diamondstarget','diamonds'].includes(v));
 if(recruitsCol<0||diamondsCol<0)throw Error('Include Recruitment target and Diamond target columns.');
 const seen=new Set<string>();return cells.slice(headerIndex+1).filter(row=>row.some(v=>String(v??'').trim())).map((row,i)=>{
  const name=String(row[managerCol]??'').trim(),matches=aliases.get(cleanName(name)),key=matches?.size===1?[...matches][0]:'';let error=!key?'Manager not found or name is ambiguous.':'';
  if(key&&seen.has(key))error='Duplicate manager in this file.';if(key)seen.add(key);
  const value=(input:unknown)=>{if(input===null||input===undefined||String(input).trim()==='')return null;const text=String(input).replace(/,/g,'').trim();if(!/^\d+$/.test(text)){error='Targets must be whole numbers, or blank.';return null;}const n=Number(text);if(!Number.isSafeInteger(n)||n>1e12){error='Target is too large.';return null;}return n;};
  const recruits=value(row[recruitsCol]),diamonds=value(row[diamondsCol]);return {line:headerIndex+i+2,name,key,recruits,diamonds,error};
 });
}
