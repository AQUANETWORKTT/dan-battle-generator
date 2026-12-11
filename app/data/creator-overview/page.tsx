'use client';
import Link from 'next/link';
import ActivityDay from './ActivityDay';
import CreatorIdentity from './CreatorIdentity';
import {SetupStatusProvider,SetupCheckbox} from './SetupStatus';
import {useEffect,useMemo,useState} from 'react';
import DataAccessGuard from '@/app/components/DataAccessGuard';
import {overviewEph,sortCreatorOverview,type CreatorOverviewData,type CreatorOverviewSort} from '@/lib/creator-overview';

const number=(n:number)=>n.toLocaleString('en-GB');
const dateLabel=(date:string)=>new Date(date+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'Europe/London'});
const changeText=(change:number|null)=>change===null?'↑ ∞':change===0?'— 0%':`${change>0?'↑':'↓'} ${Math.abs(change).toFixed(1)}%`;
const changeColour=(change:number|null)=>change===null||change>0?'text-emerald-300':change<0?'text-red-300':'text-slate-300';
function OverviewTable(){
 const [data,setData]=useState<CreatorOverviewData|null>(null),[error,setError]=useState(''),[loading,setLoading]=useState(true),[team,setTeam]=useState('all'),[sort,setSort]=useState<CreatorOverviewSort>('diamonds'),[query,setQuery]=useState(''),[shortStreamMinutes,setShortStreamMinutes]=useState<25|60>(25),[roster,setRoster]=useState('all'),[fx,setFx]=useState<{rate:number;date:string;source:string}|null>(null),[fxError,setFxError]=useState('');
 useEffect(()=>{const controller=new AbortController();fetch('/api/data/creator-overview',{signal:controller.signal,cache:'no-store'}).then(async response=>{const body=await response.json();if(!response.ok)throw Error(body.error||'Could not load Creator Overview.');setData(body);}).catch(e=>{if(!controller.signal.aborted)setError(e instanceof Error?e.message:'Could not load Creator Overview.');}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});return()=>controller.abort();},[]);
 useEffect(()=>{const controller=new AbortController();fetch('/api/data/creator-overview/exchange-rate',{signal:controller.signal,cache:'no-store'}).then(async response=>{const body=await response.json();if(!response.ok)throw Error(body.error||'Pound conversion unavailable.');setFx(body);}).catch(e=>{if(!controller.signal.aborted)setFxError(e instanceof Error?e.message:'Pound conversion unavailable.');});return()=>controller.abort();},[]);
 const groups=useMemo(()=>[...new Set(data?.creators.map(c=>c.group)||[])].sort(),[data]);
 const managers=useMemo(()=>[...new Map(data?.creators.map(c=>[c.managerKey,{key:c.managerKey,name:c.manager,group:c.group}])||[]).values()].sort((a,b)=>a.name.localeCompare(b.name)),[data]);
 const rows=useMemo(()=>sortCreatorOverview((data?.creators||[]).filter(c=>(team==='all'||team==='manager:'+c.managerKey||team==='group:'+c.group)&&(roster==='all'||c.onboarding)&&c.username.toLowerCase().includes(query.trim().replace(/^@/,'').toLowerCase())),sort),[data,team,query,sort,roster]);
 const earliestJoin=roster==='onboarding'?rows.map(c=>c.joinedDate).filter((d):d is string=>Boolean(d)).sort()[0]:null;
 const dates=data?.dates.filter(d=>!earliestJoin||d>=earliestJoin)||[];
 const total=rows.reduce((sum,c)=>sum+c.diamonds,0),live=rows.filter(c=>c.days.at(-1)?.state==='live').length;
 return <main className="min-h-screen px-4 py-6 text-white sm:px-8"><div className="mx-auto max-w-[1800px]">
  <Link href="/data/menu" className="text-sm font-bold text-yellow-200">← Data Space</Link>
  <header className="mt-6 flex flex-wrap items-end justify-between gap-4"><div><h1 className="font-[family-name:var(--font-norwester)] text-4xl uppercase text-yellow-100 sm:text-5xl">Creator Overview</h1><p className="mt-2 text-sm text-white/65">Your team, day by day. One row per creator.</p></div>{data&&<p className="text-sm text-white/65">Latest uploaded day: <strong className="text-yellow-100">{dateLabel(data.latest)}</strong></p>}</header>
  <section className="mt-6 rounded-2xl border border-yellow-200/20 bg-[#11130e]/95 p-4 sm:p-5">
   <div className="flex flex-wrap gap-4">
    <label className="grid min-w-60 flex-1 gap-2 text-xs font-bold text-yellow-100">Team<select value={team} onChange={e=>setTeam(e.target.value)} className="rounded-lg border border-white/20 bg-[#090c09] p-3 text-sm text-white"><option value="all">All teams</option><optgroup label="Whole sides / agencies">{groups.map(g=><option key={g} value={'group:'+g}>{g}</option>)}</optgroup>{groups.map(g=><optgroup key={g} label={g}>{managers.filter(m=>m.group===g).map(m=><option key={m.key} value={'manager:'+m.key}>{m.name} — direct creators</option>)}</optgroup>)}</select></label>
    <label className="grid min-w-52 flex-1 gap-2 text-xs font-bold text-yellow-100">Sort by<select value={sort} onChange={e=>setSort(e.target.value as CreatorOverviewSort)} className="rounded-lg border border-white/20 bg-[#090c09] p-3 text-sm text-white"><option value="diamonds">Month diamonds: highest first</option><option value="eph">EPH: highest first</option><option value="latest">Latest day: highest first</option><option value="away">Longest since last LIVE</option><option value="name">Creator name</option></select></label>
    <label className="grid min-w-40 flex-1 gap-2 text-xs font-bold text-yellow-100">Creators<select value={roster} onChange={e=>setRoster(e.target.value)} className="rounded-lg border border-white/20 bg-[#090c09] p-3 text-sm text-white"><option value="all">All creators</option><option value="onboarding">Onboarding creators</option></select></label>
    <label className="grid min-w-40 flex-1 gap-2 text-xs font-bold text-yellow-100">Short stream threshold<select value={shortStreamMinutes} onChange={e=>setShortStreamMinutes(Number(e.target.value) as 25|60)} className="rounded-lg border border-white/20 bg-[#090c09] p-3 text-sm text-white"><option value={25}>Under 25 minutes</option><option value={60}>Under 1 hour</option></select></label>
    <label className="grid min-w-48 flex-1 gap-2 text-xs font-bold text-yellow-100">Find creator<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Username" className="rounded-lg border border-white/20 bg-[#090c09] p-3 text-sm text-white"/></label>
   </div>
   {data&&<div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm"><span><strong className="text-yellow-100">{number(rows.length)}</strong> creators</span><span><strong className="text-yellow-100">{number(total)}</strong> diamonds this month</span><span><strong className="text-sky-200">{number(rows.reduce((sum,c)=>sum+(c.predictedDiamonds??0),0))}</strong> predicted month diamonds</span><span><strong className="text-emerald-200">{live}/{rows.length}</strong> LIVE on {dateLabel(data.latest)}</span></div>}
  </section>
  {loading?<p role="status" className="mt-8 rounded-xl border border-white/15 bg-black/70 p-6 text-yellow-100">Loading the saved creator overview…</p>:error?<div role="alert" className="mt-8 rounded-xl border border-red-300/30 bg-red-950/40 p-6"><p>{error}</p><button onClick={()=>window.location.reload()} className="mt-4 rounded-lg border border-white/25 px-4 py-2">Try again</button></div>:data&&<>
   <p className="mt-3 text-[11px] text-white/55">EPH: 35,000 diamonds = $170, divided by LIVE hours · last 30 days through {data?dateLabel(data.latest):'the latest upload'}. {fx?`£ conversion: ${fx.source}, ${fx.date} ($1 = £${fx.rate.toFixed(4)}).`:fxError||'Loading pound conversion…'}</p>
   {roster==='onboarding'&&<p className="mt-4 text-xs text-sky-200">Onboarding creators · activity since joining, within the latest two weeks. Grey cells before their join date are not missed days.</p>}
   <div className="mt-4 flex flex-wrap gap-3 text-xs"><span className="rounded bg-emerald-950 px-2 py-1 text-emerald-200">Green: good day</span><span className="rounded bg-orange-900/65 px-2 py-1 text-orange-200">Orange: under 1 hour</span><span className="rounded bg-yellow-900/60 px-2 py-1 text-yellow-200">Yellow: check details</span><span className="rounded bg-red-950 px-2 py-1 text-xs text-red-200">Red: missed LIVE</span><span className="rounded bg-slate-800 px-2 py-1 text-xs text-slate-300">Grey: no data</span></div>
   <SetupStatusProvider><div className="mt-4 rounded-xl border border-yellow-200/20 bg-[#090d0a]">
    <table className="w-full table-fixed border-separate border-spacing-0 text-xs tabular-nums">
     <caption className="sr-only">Daily consistency, newest day beside creator names. Fourteen days on large screens, seven on smaller screens.</caption>
     <thead className="sticky top-0 z-30"><tr className="text-[10px] text-yellow-100 sm:text-xs">
      <th scope="col" className="w-[12%] border-b border-r border-white/15 bg-[#202016] px-2 py-2 text-left lg:w-[12%]">Creator<span className="block text-[10px] font-normal text-yellow-200/75">Month diamonds</span></th>
      <th scope="col" className="w-[9%] border-b border-white/15 bg-[#202016] px-1 py-2 text-right lg:w-[6%]" title="Earnings per LIVE hour: diamonds × (170 / 35,000) ÷ hours">EPH <span className="block text-[9px] font-normal">£ / hour · 30d</span></th>
      {[...dates].reverse().map((date,i)=><th scope="col" key={date} className={'border-b border-l border-white/15 px-0.5 py-2 text-center '+(i>=7?'hidden xl:table-cell ':'')+(i===0?'bg-[#51421e]':'bg-[#202016]')}><span className="block">{date.slice(-2)}</span><span className="block text-[9px] font-normal">{new Date(date+'T12:00:00Z').toLocaleDateString('en-GB',{month:'short'})}</span></th>)}
      <th scope="col" className="hidden w-[7%] border-b border-white/15 bg-[#202016] px-2 py-2 text-right lg:table-cell">vs last month</th>
      <th scope="col" className="hidden w-[6%] border-b border-white/15 bg-[#202016] px-2 py-2 text-left lg:table-cell">Last LIVE</th>
      <th scope="col" className="w-[9%] border-b border-white/15 bg-[#202016] px-1 py-2 text-center lg:w-[7%]"><span className="hidden sm:inline">Completed setup?</span><span className="text-[9px] sm:hidden">Setup?</span></th>
     </tr></thead>
     <tbody>{rows.map(c=>{const eph=overviewEph(c);return <tr key={c.id}>
      <th scope="row" className="border-b border-r border-white/10 bg-[#111810] px-2 py-1.5 text-left"><CreatorIdentity creator={c}/><span className={'text-[10px] lg:hidden '+changeColour(c.change)} title={c.change===null?'No comparable previous-month figure is available':undefined}>{changeText(c.change)}</span></th>
      <td className="border-b border-white/10 bg-[#111810] px-1 py-1.5 text-right tabular-nums" title={eph===null?'No recorded LIVE hours':`Last 30 days through ${data.latest} · 35,000 diamonds = $170${fx?` · $1 = £${fx.rate.toFixed(4)} (${fx.source}, ${fx.date})`:''}`}><strong className="block text-[10px] text-yellow-50 sm:text-xs">{eph===null?'—':fx?new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(eph*fx.rate):'—'}</strong>{eph!==null&&<span className="block text-[9px] text-white/55">{new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(eph)}</span>}</td>
      {c.days.filter(day=>dates.includes(day.date)).slice().reverse().map((day,i)=><td key={day.date} className={'border-b border-l border-white/10 p-0 '+(i>=7?'hidden xl:table-cell ':'')+(i===0?'ring-1 ring-inset ring-yellow-200/25':'')}><ActivityDay day={day} username={c.username} manager={c.manager} shortStreamMinutes={shortStreamMinutes}/></td>)}
      <td className={'hidden border-b border-white/10 px-2 py-1.5 text-right lg:table-cell '+changeColour(c.change)} title={c.change===null?'No comparable previous-month figure is available; infinity is a display marker, not a calculated growth percentage':'Matching dates last month'}>{changeText(c.change)}</td>
      <td className="hidden border-b border-white/10 px-2 py-1.5 text-xs text-white/70 lg:table-cell">{c.lastLive?dateLabel(c.lastLive):'Not recorded'}</td>
      <td className="border-b border-white/10 px-1 py-1.5 text-center"><SetupCheckbox id={c.id} username={c.username}/></td>
     </tr>;})}</tbody>
    </table>{!rows.length&&<p className="p-8 text-center text-white/60">No creators match this team or username.</p>}
   </div></SetupStatusProvider><p className="mt-4 text-xs leading-5 text-white/55">Newest day beside the names, older days to the right. Green means at least one LIVE hour with diamonds and no short-stream indication. Orange means under one LIVE hour. Yellow flags short streams or no diamonds; a yellow outline flags short streams on any active day. Short streams are inferred when average stream duration is under {shortStreamMinutes===60?'one hour':'25 minutes'}, not individually confirmed. Red means no LIVE recorded; grey · means no data. Hover or tap a day for diamonds, LIVE time, stream count and battles. Month diamonds appear under each username in gold. Monthly arrows compare matching dates; ↑ ∞ marks an unavailable prior comparison. Fourteen days on large screens, seven on smaller screens;  Last LIVE is limited to saved history.</p>
  </>}
 </div></main>;
}
export default function CreatorOverviewPage(){return <DataAccessGuard><OverviewTable/></DataAccessGuard>;}
