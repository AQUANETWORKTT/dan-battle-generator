"use client";
import {useEffect,useRef,useState} from 'react';
import {managerLeaderboardFile} from '@/lib/manager-leaderboard-file-cache';
import {leaderboardImageBlob} from '@/lib/leaderboard-image-download';
const API='/api/manager-portal/team-leaderboards?view=manager';
type Poster={name:string;label:string;revision:string;theme?:string};
type Manifest={posters:Poster[];date:string;dataRevision:string};
type Card={status:'queued'|'loading'|'ready'|'error';progress?:number|null;url?:string;filename?:string;error?:string;missing?:number};
function fileKey(manager:string,data:Manifest,poster:Poster){return JSON.stringify([manager,poster.name,poster.revision,data.date,data.dataRevision]);}
function posterFile(manager:string,data:Manifest,poster:Poster,onProgress:(percent:number|null)=>void){return managerLeaderboardFile(fileKey(manager,data,poster),async()=>{
 const image=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:poster.name})});
 if(!image.ok){const error=await image.json();throw Error(error.error||'Could not load your leaderboard.');}
 return {blob:await leaderboardImageBlob(image,onProgress),filename:image.headers.get('Content-Disposition')?.match(/filename="([^"]+)"/)?.[1]||'team-leaderboard.png',missing:Number(image.headers.get('X-Missing-Pictures'))||0};
});}
function LoadingBar({label,card}:{label:string;card:Card}){
 const active=card.status==='loading',determinate=active&&typeof card.progress==='number';
 return <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-black/35 px-6">
  <div role="progressbar" aria-label={`Loading ${label}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={determinate?Math.round(card.progress!):card.status==='queued'?0:undefined} className="h-2.5 w-40 overflow-hidden rounded-full bg-black/65 ring-1 ring-yellow-200/30">
   <div className={'h-full rounded-full bg-yellow-300 '+(active&&!determinate?'team-leaderboard-loading':'transition-[width] duration-200')} style={{width:determinate?`${card.progress}%`:active?'45%':'0%'}}/>
  </div><span className="text-xs font-semibold text-yellow-100">{active?'Loading…':'Waiting…'}</span>
 </div>;
}
export default function ManagerTeamLeaderboard({managerKey,hasJuniors=false}:{managerKey:string;hasJuniors?:boolean}){
 const loadingLabel=hasJuniors?'Loading your leaderboards…':'Loading your team leaderboard…';
 const [manifest,setManifest]=useState<Manifest|null>(null),[cards,setCards]=useState<Record<string,Card>>({}),[message,setMessage]=useState(loadingLabel),[attempt,setAttempt]=useState(0),[failed,setFailed]=useState(false);
 const urls=useRef<string[]>([]),alive=useRef(true);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;urls.current.forEach(url=>URL.revokeObjectURL(url));urls.current=[];};},[]);
 async function loadCard(data:Manifest,poster:Poster,active:()=>boolean){
  const update=(card:Card)=>{if(active())setCards(current=>({...current,[poster.name]:card}));};
  update({status:'loading',progress:null});
  try{
   const file=await posterFile(managerKey,data,poster,progress=>update({status:'loading',progress}));
   if(!active())return;const url=URL.createObjectURL(file.blob);urls.current.push(url);
   const decoded=new Image();decoded.src=url;await decoded.decode();
   update({status:'ready',url,filename:file.filename,missing:file.missing});
  }catch(e){update({status:'error',error:e instanceof Error?e.message:'Could not load this leaderboard.'});}
 }
 useEffect(()=>{
  const controller=new AbortController(),active=()=>!controller.signal.aborted;
  setManifest(null);setCards({});setFailed(false);setMessage(loadingLabel);
  void (async()=>{
   const response=await fetch(API,{cache:'no-store',signal:controller.signal}),data=await response.json() as Manifest&{error?:string};
   if(!response.ok)throw Error(data.error||'Could not load your leaderboard.');
   if(!active())return;
   setManifest(data);setCards(Object.fromEntries(data.posters.map(p=>[p.name,{status:'queued'}])));
   setMessage(data.posters.length?'':'Your team leaderboard has not been assigned yet.');
   // All permitted cards appear immediately. Render one team at a time and
   // unlock that image as soon as its bytes and preview have finished loading.
   for(const poster of data.posters){if(!active())break;await loadCard(data,poster,active);}
  })().catch(e=>{if(active()){setFailed(true);setMessage(e.message||'Could not load your leaderboard.');}});
  return()=>{controller.abort();};
 },[attempt,managerKey,hasJuniors,loadingLabel]);
 const executive=Boolean(manifest&&(hasJuniors||manifest.posters.length>1));
 const preview=!executive&&manifest?cards[manifest.posters[0]?.name]:undefined;
 return <section className="mt-5 rounded-2xl border border-yellow-300/30 bg-black/40 p-4" aria-live="polite">
  {!manifest&&!failed&&<div role="status" className="grid min-h-28 animate-pulse place-items-center text-yellow-200"><div className="h-2.5 w-40 rounded-full bg-yellow-300/50"/><span>{loadingLabel}</span></div>}
  {preview?.status==='ready'&&preview.url&&<img src={preview.url} alt={`${manifest!.posters[0].label} leaderboard preview`} className="mx-auto mb-5 h-auto w-full max-w-md rounded-xl"/>}
  <div className="grid gap-4">{manifest?.posters.map(poster=>{
   const card=cards[poster.name]||{status:'queued'} as Card;
   const content=<><span className="relative z-[1]" style={{textShadow:'0 2px 4px #000,0 0 8px #000'}}>Download {poster.label}</span><span aria-hidden="true" className="relative z-[1] rounded-full bg-black/40 px-3 py-1 text-yellow-100">↓</span></>;
   const style=poster.theme?{backgroundImage:`linear-gradient(90deg,rgba(0,0,0,.3),rgba(0,0,0,.1),rgba(0,0,0,.5)),url("${poster.theme}")`}:undefined;
   const classes='relative flex min-h-28 w-full items-center justify-between gap-4 overflow-hidden rounded-xl border border-yellow-200/40 bg-black bg-cover bg-center px-6 py-5 text-left font-[family-name:var(--font-norwester)] text-2xl uppercase tracking-wide text-white shadow-lg sm:text-3xl';
   return <div key={poster.name}>
    {card.status==='ready'?<a href={card.url} download={card.filename} style={style} className={classes+' transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-yellow-200'}>{content}</a>:<div aria-disabled="true" aria-busy={card.status!=='error'} className={classes+' opacity-80'}><div aria-hidden="true" style={style} className="absolute inset-0 bg-cover bg-center grayscale opacity-60"/>{content}{card.status!=='error'&&<LoadingBar label={poster.label} card={card}/>}</div>}
    {card.status==='error'&&<div className="mt-2 flex items-center justify-between gap-3 text-sm text-red-200"><span>{card.error}</span><button type="button" onClick={()=>void loadCard(manifest,poster,()=>alive.current)} className="rounded-lg border border-yellow-200 px-3 py-2 text-yellow-100">Retry {poster.label}</button></div>}
    {card.status==='ready'&&Boolean(card.missing)&&<p className="mt-2 text-xs text-amber-200">{card.missing} profile picture(s) could not be loaded.</p>}
   </div>;
  })}</div>
  {message&&(manifest||failed)&&<p role="status" className="mt-3 text-sm text-white">{message}</p>}
  {failed&&<button type="button" onClick={()=>setAttempt(n=>n+1)} className="mt-4 rounded-lg border border-yellow-200 px-4 py-3 text-yellow-100">Try again</button>}
 </section>;
}
