'use client';
import Link from 'next/link';
import ActivityDay from './ActivityDay';
import {useEffect,useMemo,useState} from 'react';
import DataAccessGuard from '@/app/components/DataAccessGuard';
import {sortCreatorOverview,type CreatorOverviewData,type CreatorOverviewSort} from '@/lib/creator-overview';

const number=(n:number)=>n.toLocaleString('en-GB');
const dateLabel=(date:string)=>new Date(date+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'Europe/London'});
const changeText=(change:number|null)=>change===null?'↑ ∞':change===0?'— 0%':`${change>0?'↑':'↓'} ${Math.abs(change).toFixed(1)}%`;
const changeColour=(change:number|null)=>change===null||change>0?'text-emerald-300':change<0?'text-red-300':'text-slate-300';
function OverviewTable(){
 const [data,setData]=useState<CreatorOverviewData|null>(null),[error,setError]=useState(''),[loading,setLoading]=useState(true),[team,setTeam]=useState('all'),[sort,setSort]=useState<CreatorOverviewSort>('diamonds'),[query,setQuery]=useState(''),[shortStreamMinutes,setShortStreamMinutes]=useState<25|60>(25);
 useEffect(()=>{const controller=new AbortController();fetch('/api/data/creator-overview',{signal:controller.signal,cache:'no-store'}).then(async response=>{const body=await response.json();if(!response.ok)throw Error(body.error||'Could not load Creator Overview.');setData(body);}).catch(e=>{if(!controller.signal.aborted)setError(e instanceof Error?e.message:'Could not load Creator Overview.');}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});return()=>controller.abort();},[]);
 const groups=useMemo(()=>[...new Set(data?.creators.map(c=>c.group)||[])].sort(),[data]);
 const managers=useMemo(()=>[...new Map(data?.creators.map(c=>[c.managerKey,{key:c.managerKey,name:c.manager,group:c.group}])||[]).values()].sort((a,b)=>a.name.localeCompare(b.name)),[data]);
 const rows=useMemo(()=>sortCreatorOverview((data?.creators||[]).filter(c=>(team==='all'||team==='manager:'+c.managerKey||team==='group:'+c.group)&&c.username.toLowerCase().includes(query.trim().replace(/^@/,'').toLowerCase())),sort),[data,team,query,sort]);
 const total=rows.reduce((sum,c)=>sum+c.diamonds,0),live=rows.filter(c=>c.days.at(-1)?.state==='live').length;
 return <main className="min-h-screen px-4 py-6 text-white sm:px-8"><div className="mx-auto max-w-[1800px]">
  <Link href="/data/menu" className="text-sm font-bold text-yellow-200">← Data Space</Link>
  <header className="mt-6 flex flex-wrap items-end justify-between gap-4"><div><h1 className="font-[family-name:var(--font-norwester)] text-4xl uppercase text-yellow-100 sm:text-5xl">Creator Overview</h1><p className="mt-2 text-sm text-white/65">Your team, day by day. One row per creator.</p></div>{data&&<p className="text-sm text-white/65">Latest uploaded day: <strong className="text-yellow-100">{dateLabel(data.latest)}</strong></p>}</header>
  <section className="mt-6 rounded-2xl border border-yellow-200/20 bg-[#11130e]/95 p-4 sm:p-5">
   <div className="flex flex-wrap gap-4">
    <label className="grid min-w-60 flex-1 gap-2 text-xs font-bold text-yellow-100">Team<select value={team} onChange={e=>setTeam(e.target.value)} className="rounded-lg border border-white/20 bg-[#090c09] p-3 text-sm text-white"><option value="all">All teams</option><optgroup label="Whole sides / agencies">{groups.map(g=><option key={g} value={'group:'+g}>{g}</option>)}</optgroup>{groups.map(g=><optgroup key={g} label={g}>{managers.filter(m=>m.group===g).map(m=><option key={m.key} value={'manager:'+m.key}>{m.name} — direct creators</option>)}</optgroup>)}</select></label>
    <label className="grid min-w-52 flex-1 gap-2 text-xs font-bold text-yellow-100">Sort by<select value={sort} onChange={e=>setSort(e.target.value as CreatorOverviewSort)} className="rounded-lg border border-white/20 bg-[#090c09] p-3 text-sm text-white"><option value="diamonds">Month diamonds: highest first</option><option value="latest">Latest day: highest first</option><option value="away">Longest since last LIVE</option><option value="name">Creator name</option></select></label>
    <label className="grid min-w-40 flex-1 gap-2 text-xs font-bold text-yellow-100">Short stream threshold<select value={shortStreamMinutes} onChange={e=>setShortStreamMinutes(Number(e.target.value) as 25|60)} className="rounded-lg border border-white/20 bg-[#090c09] p-3 text-sm text-white"><option value={25}>Under 25 minutes</option><option value={60}>Under 1 hour</option></select></label>
    <label className="grid min-w-48 flex-1 gap-2 text-xs font-bold text-yellow-100">Find creator<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Username" className="rounded-lg border border-white/20 bg-[#090c09] p-3 text-sm text-white"/></label>
   </div>
   {data&&<div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm"><span><strong className="text-yellow-100">{number(rows.length)}</strong> creators</span><span><strong className="text-yellow-100">{number(total)}</strong> diamonds this month</span><span><strong className="text-emerald-200">{live}/{rows.length}</strong> LIVE on {dateLabel(data.latest)}</span></div>}
  </section>
  {loading?<p role="status" className="mt-8 rounded-xl border border-white/15 bg-black/70 p-6 text-yellow-100">Loading the saved creator overview…</p>:error?<div role="alert" className="mt-8 rounded-xl border border-red-300/30 bg-red-950/40 p-6"><p>{error}</p><button onClick={()=>window.location.reload()} className="mt-4 rounded-lg border border-white/25 px-4 py-2">Try again</button></div>:data&&<>
   <div className="mt-4 flex flex-wrap gap-3 text-xs"><span className="rounded bg-emerald-950 px-2 py-1 text-emerald-200">Green: good day</span><span className="rounded bg-orange-900/65 px-2 py-1 text-orange-200">Orange: under 1 hour</span><span className="rounded bg-yellow-900/60 px-2 py-1 text-yellow-200">Yellow: check details</span><span className="rounded bg-red-950 px-2 py-1 text-xs text-red-200">Red: missed LIVE</span><span className="rounded bg-slate-800 px-2 py-1 text-xs text-slate-300">Grey: no data</span></div>
   <div className="mt-4 rounded-xl border border-yellow-200/20 bg-[#090d0a]">
    <table className="w-full table-fixed border-separate border-spacing-0 text-xs tabular-nums">
     <caption className="sr-only">Daily consistency, newest day beside creator names. Fourteen days on large screens, seven on smaller screens.</caption>
     <thead className="sticky top-0 z-30"><tr className="text-[10px] text-yellow-100 sm:text-xs">
      <th scope="col" className="w-[30%] border-b border-r border-white/15 bg-[#202016] px-2 py-2 text-left lg:w-[22%]">Creator<span className="block text-[10px] font-normal text-yellow-200/75">Month diamonds</span></th>
      {[...data.dates].reverse().map((date,i)=><th scope="col" key={date} className={'border-b border-l border-white/15 px-0.5 py-2 text-center '+(i>=7?'hidden xl:table-cell ':'')+(i===0?'bg-[#51421e]':'bg-[#202016]')}><span className="block">{date.slice(-2)}</span><span className="block text-[9px] font-normal">{new Date(date+'T12:00:00Z').toLocaleDateString('en-GB',{month:'short'})}</span></th>)}
      <th scope="col" className="hidden w-[8%] border-b border-white/15 bg-[#202016] px-2 py-2 text-right lg:table-cell">vs last month</th>
      <th scope="col" className="hidden w-[8%] border-b border-white/15 bg-[#202016] px-2 py-2 text-left lg:table-cell">Last LIVE</th>
     </tr></thead>
     <tbody>{rows.map(c=><tr key={c.id}>
      <th scope="row" title={c.manager} className="border-b border-r border-white/10 bg-[#111810] px-2 py-1.5 text-left"><span className="block break-all font-bold text-yellow-50">@{c.username}</span><span className="mt-0.5 flex flex-wrap items-center gap-x-2"><strong className="text-[11px] font-black text-yellow-200 sm:text-sm">{number(c.diamonds)}</strong><span className={'text-[10px] lg:hidden '+changeColour(c.change)} title={c.change===null?'No comparable previous-month figure is available':undefined}>{changeText(c.change)}</span></span></th>
      {[...c.days].reverse().map((day,i)=><td key={day.date} className={'border-b border-l border-white/10 p-0 '+(i>=7?'hidden xl:table-cell ':'')+(i===0?'ring-1 ring-inset ring-yellow-200/25':'')}><ActivityDay day={day} username={c.username} shortStreamMinutes={shortStreamMinutes}/></td>)}
      <td className={'hidden border-b border-white/10 px-2 py-1.5 text-right lg:table-cell '+changeColour(c.change)} title={c.change===null?'No comparable previous-month figure is available; infinity is a display marker, not a calculated growth percentage':'Matching dates last month'}>{changeText(c.change)}</td>
      <td className="hidden border-b border-white/10 px-2 py-1.5 text-xs text-white/70 lg:table-cell">{c.lastLive?dateLabel(c.lastLive):'Not recorded'}</td>
     </tr>)}</tbody>
    </table>{!rows.length&&<p className="p-8 text-center text-white/60">No creators match this team or username.</p>}
   </div><p className="mt-4 text-xs leading-5 text-white/55">Newest day beside the names, older days to the right. Green means at least one LIVE hour with diamonds and no short-stream indication. Orange means under one LIVE hour. Yellow flags short streams or no diamonds; a yellow outline flags short streams on any active day. Short streams are inferred when average stream duration is under {shortStreamMinutes===60?'one hour':'25 minutes'}, not individually confirmed. Red means no LIVE recorded; grey · means no data. Hover or tap a day for diamonds, LIVE time, stream count and battles. Month diamonds appear under each username in gold. Monthly arrows compare matching dates; ↑ ∞ marks an unavailable prior comparison. Fourteen days on large screens, seven on smaller screens;  Last LIVE is limited to saved history.</p>
  </>}
 </div></main>;
}
export default function CreatorOverviewPage(){return <DataAccessGuard><OverviewTable/></DataAccessGuard>;}
