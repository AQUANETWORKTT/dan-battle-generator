'use client';
import {createContext,useContext,useEffect,useState,type ReactNode} from 'react';
type Setup={completed:Record<string,boolean>;pending:Record<string,boolean>;errors:Record<string,string>;loading:boolean;save:(id:string,value:boolean)=>void};
const Context=createContext<Setup|null>(null);
export function SetupStatusProvider({children}:{children:ReactNode}){
 const [completed,setCompleted]=useState<Record<string,boolean>>({}),[pending,setPending]=useState<Record<string,boolean>>({}),[errors,setErrors]=useState<Record<string,string>>({}),[loading,setLoading]=useState(true),[error,setError]=useState(''),[attempt,setAttempt]=useState(0);
 useEffect(()=>{const controller=new AbortController();setLoading(true);setError('');fetch('/api/data/creator-overview/setup',{signal:controller.signal,cache:'no-store'}).then(async r=>{const body=await r.json();if(!r.ok)throw Error(body.error);setCompleted(body.completed);}).catch(e=>{if(!controller.signal.aborted)setError(e.message||'Could not load setup status.');}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});return()=>controller.abort();},[attempt]);
 const save=async(id:string,value:boolean)=>{
  const previous=completed[id]===true;setPending(p=>({...p,[id]:true}));setErrors(e=>({...e,[id]:''}));setCompleted(c=>({...c,[id]:value}));
  try{const r=await fetch('/api/data/creator-overview/setup',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({creatorId:id,completed:value})}),body=await r.json();if(!r.ok)throw Error(body.error);setCompleted(c=>({...c,[id]:body.completed}));}catch{setCompleted(c=>({...c,[id]:previous}));setErrors(e=>({...e,[id]:'Not saved. Try again.'}));}finally{setPending(p=>({...p,[id]:false}));}
 };
 return <Context.Provider value={{completed,pending,errors,loading:loading||Boolean(error),save}}>{error&&<p role="alert" className="mb-2 rounded-lg bg-red-950/60 p-3 text-xs text-red-200">{error} <button type="button" className="underline" onClick={()=>setAttempt(a=>a+1)}>Retry</button></p>}{children}</Context.Provider>;
}
export function SetupCheckbox({id,username}:{id:string;username:string}){
 const data=useContext(Context);if(!data)return null;
 return <div className="flex flex-col items-center gap-1"><input type="checkbox" aria-label={`Completed setup for ${username}`} checked={data.completed[id]===true} disabled={data.loading||data.pending[id]} onChange={e=>data.save(id,e.target.checked)} className="h-4 w-4 cursor-pointer accent-emerald-400 disabled:cursor-wait"/>{data.pending[id]&&<span role="status" className="text-[9px] text-white/50">Saving…</span>}{data.errors[id]&&<span role="alert" className="text-[9px] text-red-200">{data.errors[id]}</span>}</div>;
}
