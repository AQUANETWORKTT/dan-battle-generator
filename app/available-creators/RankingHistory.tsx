'use client';
import {Fragment,useEffect,useState} from 'react';
import type {CreatorRankingHistory} from '@/lib/available-ranking-history';
const number=(value:number)=>value.toLocaleString('en-GB');
export default function RankingHistory({active,endpoint,revision,usernames}:{active:boolean;endpoint:string;revision?:string;usernames:string[]}){
 const [data,setData]=useState<{key:string;rows:CreatorRankingHistory[];error?:string}|null>(null),[expanded,setExpanded]=useState<string|null>(null);
 const key=endpoint+revision,busy=data?.key!==key,error=data?.key===key?data.error:'';
 useEffect(()=>{
  if(!active||data?.key===key)return;
  const controller=new AbortController();
  fetch(endpoint+(endpoint.includes('?')?'&':'?')+'view=diamond-history',{cache:'no-store',signal:controller.signal}).then(async response=>{
   const reply=await response.json();if(!response.ok)throw Error(reply.error||'Could not load diamond history.');
   if(!controller.signal.aborted)setData({key,rows:reply.rows});
  }).catch(e=>{if(!controller.signal.aborted)setData(previous=>({key,rows:previous?.rows||[],error:e instanceof Error?e.message:'Could not load diamond history.'}));});
  return()=>controller.abort();
 },[active,endpoint,key,data?.key]);
 if(!active)return null;
 const allowed=new Set(usernames),rows=(data?.rows||[]).filter(row=>allowed.has(row.username));
 return <section className="mt-7"><h2 className="text-xl font-bold text-yellow-200">Diamond history</h2><p className="mt-2 text-sm text-white/65">Totals across recorded ranking days. The latest scan replaces earlier figures for the same London day. Missing days aren’t counted.</p>{busy&&<p role="status" className="mt-4 text-white/70">Updating saved diamond history…</p>}{error&&<p role="alert" className="mt-4 text-red-200">{error}</p>}<div className="mt-5 overflow-x-auto rounded-2xl border border-white/15"><table className="w-full min-w-[560px] text-left text-sm"><thead className="bg-yellow-300/10 text-yellow-200"><tr><th className="p-4">Creator</th><th className="p-4 text-right">Total diamonds</th><th className="p-4 text-right">Recorded days</th><th className="p-4 text-right">Best day</th></tr></thead><tbody>{rows.map(row=><Fragment key={row.username}><tr className="border-t border-white/10 bg-white/[.025]"><td className="p-4"><button type="button" aria-expanded={expanded===row.username} onClick={()=>setExpanded(expanded===row.username?null:row.username)} className="break-all text-left font-bold text-white hover:text-yellow-200">{expanded===row.username?'▾':'▸'} @{row.username}</button></td><td className="p-4 text-right font-bold text-yellow-200">{row.days.length?number(row.total):'—'}</td><td className="p-4 text-right">{row.days.length}</td><td className="p-4 text-right">{row.days.length?number(row.bestDay):'—'}</td></tr>{expanded===row.username&&<tr className="border-t border-white/10 bg-black/40"><td colSpan={4} className="p-4"><table className="w-full text-sm"><thead className="text-white/60"><tr><th className="p-2">Recorded day</th><th className="p-2 text-right">Diamonds</th></tr></thead><tbody>{row.days.map(day=><tr key={day.date} className="border-t border-white/5"><td className="p-2">{new Date(day.date+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'Europe/London'})}</td><td className="p-2 text-right font-bold text-white">{number(day.diamonds)}</td></tr>)}</tbody></table>{!row.days.length&&<p className="p-2 text-white/60">No dated ranking results recorded yet.</p>}</td></tr>}</Fragment>)}</tbody></table></div>{!busy&&!rows.length&&<p className="p-5 text-white/65">No creators match this selection.</p>}</section>;
}
