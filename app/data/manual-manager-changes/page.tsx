'use client';
import Link from 'next/link';
import {useRef,useState,type FormEvent} from 'react';
import DataAccessGuard from '@/app/components/DataAccessGuard';
import type {ManualManagerChange} from '@/lib/manual-manager-changes';
type Manager={key:string;name:string;email:string;group:string};
type Creator={id:string;username:string;manager:string;uploadedManager:string;uploadedEmail:string;change:ManualManagerChange|null;row:Record<string,unknown>};
const format=(value:unknown)=>value===null||value===undefined||value===''?'—':typeof value==='object'?JSON.stringify(value):String(value);
export default function ManualManagerChanges(){
 const [username,setUsername]=useState(''),[creator,setCreator]=useState<Creator|null>(null),[managers,setManagers]=useState<Manager[]>([]),[target,setTarget]=useState(''),[email,setEmail]=useState(''),[busy,setBusy]=useState(false),[status,setStatus]=useState(''),[error,setError]=useState('');
 const request=useRef<AbortController|null>(null);
 async function search(event?:FormEvent){
  event?.preventDefault();request.current?.abort();const controller=new AbortController();request.current=controller;
  setBusy(true);setError('');setStatus('');setCreator(null);setTarget('');setEmail('');
  try{const response=await fetch(`/api/data/manual-manager-changes?username=${encodeURIComponent(username.trim())}`,{cache:'no-store',signal:controller.signal});const data=await response.json();if(!response.ok)throw Error(data.error||'Could not find creator.');if(!data.creator)throw Error('Enter one creator username.');setCreator(data.creator);setManagers(data.managers);if(data.creator.change){setTarget(data.creator.change.managerKey);setEmail(data.creator.change.managerEmail);}}
  catch(e){if(!controller.signal.aborted)setError(e instanceof Error?e.message:'Could not find creator.');}finally{if(!controller.signal.aborted)setBusy(false);}
 }
 async function transfer(remove=false){
  if(!creator)return;setBusy(true);setStatus('');setError('');
  try{const response=await fetch('/api/data/manual-manager-changes',{method:remove?'DELETE':'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({creatorId:creator.id,managerKey:target,managerEmail:email,revision:creator.change?.updatedAt||null})});const data=await response.json();if(!response.ok)throw Error(data.error||'Could not save transfer.');
   const selected=managers.find(m=>m.key===target);setCreator({...creator,change:data.change,manager:remove?creator.uploadedManager:selected?.name||email});if(remove){setTarget('');setEmail('');}setStatus(remove?'Manual transfer removed. The latest uploaded manager is used again.':'Transfer saved. Portal and poster data are refreshing; prepared posters will rebuild in the background.');
  }catch(e){setError(e instanceof Error?e.message:'Could not save transfer.');}finally{setBusy(false);}
 }
 return <DataAccessGuard><main className="min-h-screen px-5 py-6 text-white sm:px-8"><div className="mx-auto max-w-4xl">
  <Link href="/data/menu" className="text-sm text-yellow-200">← Data Space</Link>
  <section className="mt-7 rounded-3xl border border-yellow-300/25 bg-[#12120e]/95 p-5 sm:p-8"><h1 className="font-[family-name:var(--font-norwester)] text-3xl uppercase sm:text-5xl">Manual manager changes</h1>
   <form onSubmit={search} className="mt-6 flex flex-wrap gap-3"><label htmlFor="manual-creator" className="sr-only">Creator username</label><input id="manual-creator" value={username} onChange={e=>setUsername(e.target.value)} disabled={busy} placeholder="Creator username" autoCapitalize="none" autoCorrect="off" spellCheck={false} className="min-w-0 flex-1 rounded-xl border border-white/20 bg-black/50 px-4 py-3 outline-none focus:border-yellow-300"/><button disabled={busy||!username.trim()} className="rounded-xl bg-yellow-300 px-5 py-3 font-bold text-black disabled:opacity-50">{busy?'Loading…':'Search creator'}</button></form>
  </section>
  {creator&&<section className="mt-5 space-y-6 rounded-3xl border border-sky-300/25 bg-[#0e1311]/95 p-5 sm:p-8">
   <header className="flex items-center gap-4"><img key={creator.id} src={`/api/star-leaderboard/avatar?username=${encodeURIComponent(creator.username)}`} alt={`${creator.username} profile`} onError={e=>{e.currentTarget.style.visibility='hidden';}} className="h-20 w-20 shrink-0 rounded-full border border-yellow-300/30 object-cover"/><div className="min-w-0"><h2 className="break-all text-xl font-bold">@{creator.username}</h2><p className="mt-1 text-sm text-white/65">Creator ID: {creator.id}</p><p className="mt-2 font-bold text-yellow-100">Current manager: {creator.manager}</p></div></header>
   <div className="rounded-xl border border-white/15 p-4 text-sm text-white/70"><p>Uploaded manager: {creator.uploadedManager}</p><p className="mt-1 break-all">{creator.uploadedEmail||'No manager email recorded'}</p><p className="mt-1">Latest record: {format(creator.row.stat_date)}</p>{creator.change&&<p className="mt-2 font-bold text-sky-200">Manual transfer active · {creator.change.managerEmail}</p>}</div>
   <form onSubmit={e=>{e.preventDefault();void transfer();}} className="space-y-4 border-t border-white/15 pt-5"><label className="block text-sm font-bold" htmlFor="manual-target-manager">Transfer to manager</label><select id="manual-target-manager" disabled={busy} value={target} onChange={e=>{setTarget(e.target.value);setEmail(managers.find(m=>m.key===e.target.value)?.email||'');}} className="w-full rounded-xl border border-white/20 bg-black p-3"><option value="">Choose a manager</option>{managers.map(m=><option key={m.key} value={m.key}>{m.name} · {m.group}</option>)}</select>
    <label htmlFor="manual-manager-email" className="block text-sm text-white/75">Manager email</label><input id="manual-manager-email" type="email" required value={email} disabled={busy} onChange={e=>setEmail(e.target.value)} placeholder="Manager’s Backstage email" className="w-full rounded-xl border border-white/20 bg-black p-3"/>
    <p className="text-sm text-white/65">This manager stays selected through future uploads. Original upload records and earnings assignments are preserved.</p><div className="flex flex-wrap gap-3"><button disabled={busy||!target||!email.trim()} className="rounded-xl bg-yellow-300 px-5 py-3 font-bold text-black disabled:opacity-50">Transfer manager</button>{creator.change&&<button type="button" disabled={busy} onClick={()=>void transfer(true)} className="rounded-xl border border-white/25 px-5 py-3 text-sm disabled:opacity-50">Use uploaded manager again</button>}</div>
   </form>
   <details className="border-t border-white/15 pt-4"><summary className="cursor-pointer font-bold text-sky-200">All saved creator details</summary><dl className="mt-4 grid gap-4 sm:grid-cols-2">{Object.entries(creator.row).map(([key,value])=><div key={key} className="min-w-0"><dt className="text-xs uppercase tracking-wide text-white/45">{key.replace(/_/g,' ')}</dt><dd className="mt-1 break-words text-sm">{format(value)}</dd></div>)}</dl></details>
   {!!creator.change?.history?.length&&<details><summary className="cursor-pointer text-sm font-bold text-sky-200">Manual transfer history</summary><ul className="mt-3 space-y-2 text-sm text-white/70">{creator.change.history.map((item,i)=><li key={i}>{new Date(item.at).toLocaleString('en-GB',{timeZone:'Europe/London'})} — {item.managerName} · {item.managerEmail}</li>)}</ul></details>}
  </section>}
  {error&&<p role="alert" className="mt-4 rounded-xl border border-rose-300/25 bg-black/70 p-4 text-rose-200">{error}</p>}{status&&<p role="status" className="mt-4 rounded-xl border border-emerald-300/25 bg-black/70 p-4 text-emerald-200">{status}</p>}
 </div></main></DataAccessGuard>;
}
