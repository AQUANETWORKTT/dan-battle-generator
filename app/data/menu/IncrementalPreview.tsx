"use client";
import {useEffect,useMemo,useState} from 'react';
import {incrementalPrediction,incrementalTargets,INCREMENTAL_LEVELS} from '@/lib/incremental-targets';
import {incrementalDailyGoal,londonDate,type IncrementalPreviewData} from '@/lib/incremental-preview';
const number=(value:number)=>value.toLocaleString('en-GB');
export default function IncrementalPreview({initialData=null,initialError=false}:{initialData?:IncrementalPreviewData|null;initialError?:boolean}){
 const [data,setData]=useState(initialData),[error,setError]=useState(initialError),[loading,setLoading]=useState(false),[selected,setSelected]=useState<number|null>(null),[today,setToday]=useState(londonDate);
 useEffect(()=>{const timer=window.setInterval(()=>setToday(londonDate()),60000);return ()=>window.clearInterval(timer);},[]);
 const detail=useMemo(()=>{
  if(!data)return null;
  const [year,month]=data.month.split('-').map(Number),days=new Date(Date.UTC(year,month,0)).getUTCDate();
  const targets=incrementalTargets(data.agencyTarget,days,data.day),level=incrementalPrediction(data.diamonds,targets);
  const current=targets.find(t=>t.level===level),next=targets.find(t=>t.level>level),start=current?.dayTarget||0;
  return {level,next,progress:next?Math.max(0,Math.min(100,(data.diamonds-start)/Math.max(1,next.dayTarget-start)*100)):100,remaining:next?Math.max(0,next.dayTarget-data.diamonds):0};
 },[data]);
 const chosen=selected??detail?.next?.level??15;
 const goal=data?incrementalDailyGoal(data,chosen,today):null;
 async function retry(){setLoading(true);setError(false);try{const response=await fetch('/api/data/incremental-preview',{cache:'no-store'});const result=await response.json();if(!response.ok)throw Error();setData(result);}catch{setError(true);}finally{setLoading(false);}}
 return <section className="manager-card agency-prediction-summary">
  <p className="manager-eyebrow">Agency incremental prediction</p>
  {!detail||!data||!goal?<div><p className="manager-metric" role="status">{error?'Unavailable':loading?'Loading prediction…':'No upload available'}</p><button onClick={retry} disabled={loading} className="mt-3 rounded-lg border border-yellow-300/40 px-4 py-2 text-sm text-yellow-100 disabled:opacity-50">{loading?'Loading…':'Retry'}</button></div>:<>
   <div className="mt-3 flex flex-wrap items-end justify-between gap-3"><p className="manager-metric text-yellow-200">{detail.level}% incremental</p><p className="text-xs text-white/60">Data through {new Date(data.dataDate+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'Europe/London'})}</p></div>
   <div className="mt-4"><div className="flex justify-between gap-3 text-[10px] font-bold uppercase tracking-wide text-white/65"><span>Progress to {detail.next?.label||'top level'}</span><span>{detail.next?`${detail.progress.toFixed(0)}%`:'Complete'}</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-black/45"><div className="h-full rounded-full bg-gradient-to-r from-yellow-500 to-yellow-200" style={{width:`${detail.progress}%`}}/></div><p className="mt-3 text-xs font-bold text-white/65">{detail.next?`${number(Math.round(detail.remaining))} diamonds to ${detail.next.label} on upload-day pace`:'Highest incremental level reached'}</p></div>
   <div className="mt-5 border-t border-yellow-300/20 pt-4"><div className="flex flex-wrap items-center justify-between gap-3"><label htmlFor="incremental-goal" className="text-sm font-bold text-yellow-100">Month-end target</label><select id="incremental-goal" value={chosen} onChange={event=>setSelected(Number(event.target.value))} className="rounded-lg border border-yellow-300/40 bg-[#17140b] px-4 py-2 text-sm font-bold text-yellow-100">{INCREMENTAL_LEVELS.map(level=><option key={level} value={level}>{level}% incremental</option>)}</select></div>
    <p className="mt-4 text-2xl font-bold text-yellow-200 sm:text-3xl" aria-live="polite">{goal.diamondsRemaining===0?'Target reached':goal.perDay===null?'Month finished':`${number(goal.perDay)} diamonds / day`}</p>
    <p className="mt-2 text-sm text-white/75">{goal.diamondsRemaining===0?`${chosen}% month-end diamond target achieved.`:goal.daysRemaining?`${number(goal.diamondsRemaining)} diamonds remaining across ${goal.daysRemaining} day${goal.daysRemaining===1?'':'s'}.`:`${number(goal.diamondsRemaining)} diamonds short of the ${chosen}% target.`}</p>
    <p className="mt-2 text-xs text-white/55">{number(data.diamonds)} current · {number(goal.monthlyTotal)} needed for {chosen}%</p>
   </div>
  </>}
 </section>;
}
