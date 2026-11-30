'use client';
import {useEffect,useState} from 'react';
import {londonDate} from '@/lib/incremental-preview';
type Entry={month:string;pending?:boolean;usdCents?:number;managerSplitUsdCents?:number;managerSplitGbpCents?:number|null;gbpRateOverride?:number|null;gbpRate?:number|null;through?:string;error?:string};
export default function DirectTeamEarningsChart({currency,month,currentCents,currentSplitCents,currentGbpDirect,currentGbpSplit,currentFx,revision}:{currency:'GBP'|'USD';month:string;currentCents:number;currentSplitCents:number;currentGbpDirect:number|null;currentGbpSplit:number|null;currentFx:number|null;revision:string|null}){
 const [retry,setRetry]=useState(0),[saved,setSaved]=useState<{key:string;entries:Entry[];fx:number|null;error:string}|null>(null);
 const key=JSON.stringify([revision,retry]),loading=saved?.key!==key,entries=saved?.entries||[],baseFx=saved?.fx??null,error=saved?.error||'';
 useEffect(()=>{
  const controller=new AbortController();
  async function load(){
   try{
    const response=await fetch('/api/data/team-earnings/history',{cache:'no-store',signal:controller.signal}),data=await response.json();if(!response.ok)throw Error(data.error||'Could not load chart.');
    if(controller.signal.aborted)return;setSaved({key,entries:data.entries,fx:data.fx,error:''});
    const pending:Entry[]=data.entries.filter((entry:Entry)=>entry.pending);
    for(let from=0;from<pending.length&&!controller.signal.aborted;from+=2){await Promise.all(pending.slice(from,from+2).map(async entry=>{
     let value:Entry;
     try{const r=await fetch('/api/data/team-earnings/history?month='+encodeURIComponent(entry.month),{cache:'no-store',signal:controller.signal}),result=await r.json();if(!r.ok)throw Error();value=result.entry;}catch{if(controller.signal.aborted)return;value={month:entry.month,error:'Monthly earnings unavailable'};}
     if(!controller.signal.aborted)setSaved(previous=>previous?.key===key?{...previous,entries:previous.entries.map(row=>row.month===entry.month?value:row)}:previous);
    }));}
   }catch(e){if(!controller.signal.aborted)setSaved({key,entries:[],fx:null,error:e instanceof Error?e.message:'Could not load chart.'});}
  }
  void load();return ()=>controller.abort();
 },[key]);
 const currentMonth=londonDate().slice(0,7);
 const rows=entries.map(entry=>{
  const live=entry.month===month&&month===currentMonth,rate=live?currentFx:entry.gbpRate!==undefined?entry.gbpRate:entry.gbpRateOverride??baseFx;
  const usd=live?currentCents:entry.usdCents,splitUsd=live?currentSplitCents:entry.managerSplitUsdCents;
  const direct=usd===undefined?null:currency==='USD'?usd:live&&currentGbpDirect!==null?currentGbpDirect:rate===null?null:Math.round(usd*rate);
  const split=splitUsd===undefined?null:currency==='USD'?splitUsd:live&&currentGbpSplit!==null?currentGbpSplit:entry.managerSplitGbpCents!==undefined?entry.managerSplitGbpCents:rate===null?null:Math.round(splitUsd*rate);
  return {...entry,direct,split,value:direct===null||split===null?null:direct+split};
 });
 const max=Math.max(1,...rows.map(row=>row.value??row.direct??0)),cash=(cents:number)=>new Intl.NumberFormat('en-GB',{style:'currency',currency,maximumFractionDigits:2}).format(cents/100);
 return <section className="earn-direct-history" aria-label="Dan James monthly direct and manager split earnings">
  <h4>Dan / James earnings by month</h4><div className="earn-history-legend"><span><i className="direct"/>Direct team earnings</span><span><i className="split"/>Manager split earnings</span></div><p>Total shown above each bar · before incentives.</p>
  {!!entries.filter(entry=>entry.pending).length&&<p role="status">Preparing {entries.filter(entry=>entry.pending).length} remaining months for the first time…</p>}
  {loading?<p role="status">Loading monthly earnings…</p>:error?<p role="alert">{error} <button type="button" onClick={()=>setRetry(r=>r+1)}>Retry</button></p>:!rows.length?<p>No monthly earnings data available.</p>:<div className="earn-direct-history-scroll"><div className="earn-direct-history-bars earn-stacked-history" role="img" aria-label={rows.map(row=>row.month+': direct '+(row.direct===null?'unavailable':cash(row.direct))+', manager split '+(row.split===null?'unavailable':cash(row.split))+', total '+(row.value===null?'pending':cash(row.value))).join('; ')} style={{minWidth:Math.max(300,rows.length*135)}}>{rows.map(row=>{
   const total=row.value??row.direct??0;
   return <div className="earn-direct-history-column" key={row.month}>
    <strong>{row.value===null?(row.pending?'Preparing split…':'Unavailable'):cash(row.value)}</strong>
    <div className="earn-direct-history-track"><div className="earn-history-stack" style={{height:total>0?Math.max(1,total/max*100)+'%':'0%'}} title={'Direct: '+(row.direct===null?'Unavailable':cash(row.direct))+' · Manager split: '+(row.split===null?'Unavailable':cash(row.split))}>
     {(row.split??0)>0&&<div className="earn-history-split" style={{height:((row.split||0)/Math.max(1,total)*100)+'%'}}/>}
     <div className={'earn-direct-history-bar '+(row.month===month?'selected':'')} style={{height:((row.direct||0)/Math.max(1,total)*100)+'%',borderRadius:(row.split??0)>0?'0':'7px 7px 0 0'}}/>
    </div></div>
    <span>{new Date(row.month+'-01T12:00:00Z').toLocaleDateString('en-GB',{month:'short',year:'2-digit',timeZone:'Europe/London'})}</span>
    <small className="earn-history-direct-label">Direct {row.direct===null?'—':cash(row.direct)}</small><small className="earn-history-split-label">Split {row.split===null?'—':cash(row.split)}</small>{row.through&&<small>Through {Number(row.through.slice(-2))}</small>}
   </div>;
  })}</div></div>}
  {entries.some(entry=>entry.error)&&<button type="button" onClick={()=>setRetry(r=>r+1)}>Retry unavailable months</button>}
 </section>;
}
