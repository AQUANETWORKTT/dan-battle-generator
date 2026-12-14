"use client";

import {forwardRef,useCallback,useEffect,useImperativeHandle,useRef,useState} from 'react';

import {posterInScope} from '@/lib/team-poster-preparation-model';

type Poster={name:string;label:string;side:string};

export type PreparedTeamPostersHandle={download:(scope:string,name?:string)=>Promise<boolean>};

const API='/api/manager-portal/team-leaderboards';

export default forwardRef<PreparedTeamPostersHandle,{managerView?:boolean;onMissingTeamsChange?:(names:string[])=>void;onReadyTeamsChange?:(names:string[])=>void}>(function TeamLeaderboards({managerView=false,onMissingTeamsChange,onReadyTeamsChange},ref){

 const [posters,setPosters]=useState<Poster[]>([]),[message,setMessage]=useState('Loading leaderboard sources…'),[busy,setBusy]=useState(false),[saved,setSaved]=useState<{url:string;filename:string;blob:Blob}|null>(null);

 const working=useRef(false),objectUrl=useRef('');

 const refresh=useCallback(async()=>{const r=await fetch(API,{cache:'no-store'}),d=await r.json();if(!r.ok)throw Error(d.error||'Could not load leaderboards.');setPosters(d.posters);onMissingTeamsChange?.([]);onReadyTeamsChange?.(d.posters.map((p:Poster)=>p.name));return d.posters as Poster[];},[onMissingTeamsChange,onReadyTeamsChange]);

 useEffect(()=>{void refresh().then(()=>setMessage('')).catch(e=>setMessage(e.message));return()=>{if(objectUrl.current)URL.revokeObjectURL(objectUrl.current);};},[refresh]);

 async function download(scope:string,name?:string){

  if(working.current)return true;working.current=true;setBusy(true);setMessage('Loading selected leaderboard…');

  try{

   const current=await refresh();const selected=current.filter(p=>name?p.name===name:posterInScope(p,scope));if(!selected.length)throw Error('No team leaderboard is assigned yet.');

   let blob:Blob,filename='';let missing=0;

   const render=async(p:Poster)=>{const r=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:p.name})});if(!r.ok){const d=await r.json();throw Error(d.error||'Could not generate poster.');}missing+=Number(r.headers.get('X-Missing-Pictures'))||0;return {blob:await r.blob(),filename:r.headers.get('Content-Disposition')?.match(/filename="([^"]+)"/)?.[1]||'team-leaderboard.png'};};

   if(name){const file=await render(selected[0]);blob=file.blob;filename=file.filename;}

   else{const JSZip=(await import('jszip')).default,zip=new JSZip();for(let i=0;i<selected.length;i++){setMessage(`Generating ${selected[i].label} · ${i+1} / ${selected.length}`);const f=await render(selected[i]);zip.file(`${i+1}-${f.filename}`,f.blob);}blob=await zip.generateAsync({type:'blob'});filename='first-class-team-leaderboards.zip';}

   if(objectUrl.current)URL.revokeObjectURL(objectUrl.current);const url=URL.createObjectURL(blob);objectUrl.current=url;setSaved({url,filename,blob});

   const a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();

   setMessage((name?'Poster ready.':'ZIP ready.')+(missing?` ${missing} profile picture(s) could not be loaded.`:'')+' Use Save below if your browser did not download it.');

  }catch(e){setMessage(e instanceof Error?e.message:'Download failed.');}finally{working.current=false;setBusy(false);}return true;

 }

 useImperativeHandle(ref,()=>({download}));

 async function share(){if(!saved)return;try{const file=new File([saved.blob],saved.filename,{type:saved.blob.type});if(navigator.canShare?.({files:[file]}))await navigator.share({files:[file]});else setMessage('Use Save to download this file.');}catch(e){if((e as Error).name!=='AbortError')setMessage('Use Save to download this file.');}}

 return <section className="mt-5 rounded-2xl border border-yellow-300/30 bg-black/40 p-4" aria-live="polite">

  <p className="text-sm text-yellow-100">Download an individual team poster below.</p>

  {managerView&&<div className="mt-4 grid gap-3">{posters.map(p=><button key={p.name} type="button" disabled={busy} onClick={()=>void download('first-class',p.name)} className="rounded-xl bg-yellow-300 px-5 py-4 font-bold text-black disabled:opacity-50">Download {p.label}</button>)}{!posters.length&&!message&&<p>No team leaderboard is assigned yet.</p>}</div>}

  {message&&<p role="status" className="mt-3 text-sm text-white">{message}</p>}

  {saved&&<div className="mt-4 flex flex-wrap gap-3"><a className="rounded-lg bg-yellow-300 px-4 py-3 font-bold text-black" href={saved.url} download={saved.filename}>Save {saved.filename.endsWith('.zip')?'ZIP':'poster'}</a><button type="button" className="rounded-lg border border-yellow-200 px-4 py-3 text-yellow-100" onClick={()=>void share()}>Share / save to phone</button></div>}

 </section>;

});
