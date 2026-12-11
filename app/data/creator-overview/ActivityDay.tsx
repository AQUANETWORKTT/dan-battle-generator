'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {hasShortStreams,type ActivityCell} from '@/lib/creator-overview';

const number=(n:number)=>n.toLocaleString('en-GB');
export default function ActivityDay({day,username,manager,shortStreamMinutes}:{day:ActivityCell;username:string;manager:string;shortStreamMinutes:25|60}){
 const [position,setPosition]=useState<{left:number;top:number}|null>(null),button=useRef<HTMLButtonElement>(null),panel=useRef<HTMLDivElement>(null),id=useId();
 const open=()=>{const rect=button.current?.getBoundingClientRect();if(rect)setPosition({left:Math.max(12,Math.min(rect.left+rect.width/2-150,window.innerWidth-312)),top:rect.bottom+260>window.innerHeight?Math.max(12,rect.top-248):rect.bottom+8});};
 useEffect(()=>{if(!position)return;const dismiss=()=>setPosition(null),key=(e:KeyboardEvent)=>{if(e.key==='Escape')dismiss();},outside=(e:PointerEvent)=>{if(!button.current?.contains(e.target as Node)&&!panel.current?.contains(e.target as Node))dismiss();};window.addEventListener('scroll',dismiss,true);window.addEventListener('resize',dismiss);document.addEventListener('keydown',key);document.addEventListener('pointerdown',outside);return()=>{window.removeEventListener('scroll',dismiss,true);window.removeEventListener('resize',dismiss);document.removeEventListener('keydown',key);document.removeEventListener('pointerdown',outside);};},[position]);
 const shortStreams=hasShortStreams(day,shortStreamMinutes);
 const status=day.state==='unknown'?'No recorded data':day.state==='inactive'?(day.diamonds>0?'No LIVE time recorded · diamonds only':'Missed LIVE day'):day.short?(shortStreams?'Short day + short streams indicated':'Short LIVE day · under 1 hour'):shortStreams?'Short streams indicated':day.diamonds<=0?'LIVE recorded · no diamonds':'Good LIVE day';
 const colour=day.state==='unknown'?'bg-slate-800/60 text-slate-400':day.state==='inactive'?'bg-red-950/75 text-red-200':day.short?'bg-orange-900/65 text-orange-200':shortStreams||day.diamonds<=0?'bg-yellow-900/60 text-yellow-200':'bg-emerald-950/80 text-emerald-200';
 const outline=shortStreams?'shadow-[inset_0_0_0_2px_#facc15]':'';
 const minutes=Math.round(day.hours*60);
 return <div onMouseEnter={open} onMouseLeave={()=>setPosition(null)}>
  <button ref={button} type="button" onFocus={open} onBlur={()=>setPosition(null)} onClick={open} aria-expanded={Boolean(position)} aria-controls={position?id:undefined} aria-label={`${username}, ${day.date}: ${status}, ${number(day.diamonds)} diamonds. Show daily breakdown`} className={`block w-full min-h-9 py-1.5 text-center text-[10px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-yellow-200 sm:text-xs ${colour} ${outline}`}>{day.state==='unknown'?'·':day.diamonds>0?new Intl.NumberFormat('en-GB',{notation:'compact',maximumFractionDigits:1}).format(day.diamonds):day.state==='live'?'0':'—'}</button>
  {position&&createPortal(<div ref={panel} id={id} role="tooltip" style={{left:position.left,top:position.top,width:300}} className="pointer-events-none fixed z-[100] rounded-2xl border border-yellow-200/30 bg-[#121a14] p-4 text-white shadow-[0_16px_60px_rgba(0,0,0,0.65)]">
   <p className="truncate text-sm font-bold text-yellow-100">@{username}</p><p className="mt-1 text-xs text-sky-200">{manager||'No manager assigned'}</p><p className="mt-1 text-xs text-white/60">{new Date(day.date+'T12:00:00Z').toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'short'})}</p>
   <p className={`mt-3 rounded-lg px-2 py-1.5 text-xs font-semibold ${colour}`}>{status}</p>
   {day.state==='unknown'?<p className="mt-3 text-xs text-slate-300">No upload data for this day, or before joining.</p>:<div className="mt-3 grid grid-cols-2 gap-2">{[['Diamonds',number(day.diamonds)],['LIVE time',`${Math.floor(minutes/60)}h ${minutes%60}m`],['Streams',number(day.streams)],['Battles',number(day.battles)]].map(([label,value])=><div key={label} className="rounded-lg border border-white/10 bg-white/5 px-3 py-2"><p className="text-[10px] uppercase tracking-wider text-white/55">{label}</p><p className="mt-0.5 text-base font-bold text-yellow-50">{value}</p></div>)}</div>}
   {day.state==='live'&&<p className="mt-2 text-[10px] leading-4 text-white/55">{shortStreams?`Average stream: ${Math.round(day.hours*60/day.streams)} minutes. Short streams indicated by daily totals; exact count unavailable. Threshold: ${shortStreamMinutes} minutes.`:'Daily totals do not confirm individual stream lengths.'}</p>}
  </div>,document.body)}
 </div>;
}
