'use client';
import {useState} from 'react';
import {photoFrameBounds,type PosterPhotoFrame} from '@/lib/poster-photo-frame';
export function PhotoFrameOverlay({element}:{element:{x:number;y:number;width:number;height:number;photoFrame?:PosterPhotoFrame}}){
 if(!element.photoFrame?.imageUrl)return null;
 return <img src={element.photoFrame.imageUrl} crossOrigin="anonymous" alt="" draggable={false} style={{position:'absolute',...photoFrameBounds(element,element.photoFrame),pointerEvents:'none',objectFit:'contain',objectPosition:'center'}}/>;
}
export function PhotoFrameControls({value,onChange,upload}:{value?:PosterPhotoFrame;onChange:(frame:PosterPhotoFrame|undefined)=>void;upload:(file:File)=>Promise<string>}){
 const [busy,setBusy]=useState(false),[status,setStatus]=useState('');
 return <section className="rounded-lg border border-cyan-300/30 bg-black/30 p-4 space-y-3"><h3 className="text-sm font-black uppercase tracking-widest text-cyan-200">Photo frame</h3>
 <p className="text-xs text-white/70">Upload a PNG with a transparent centre. It sits over the photo’s edges.</p>
 <label className="block cursor-pointer rounded-lg bg-cyan-300 px-3 py-3 text-center text-sm font-bold text-black">{busy?'Uploading frame…':value?.imageUrl?'Replace PNG frame':'Upload PNG frame'}<input aria-label="Upload PNG photo frame" type="file" accept="image/png" disabled={busy} className="hidden" onChange={async e=>{const file=e.target.files?.[0];e.target.value='';if(!file)return;if(file.type!=='image/png'){setStatus('Choose a PNG image.');return;}if(file.size>10*1024*1024){setStatus('Choose a PNG smaller than 10 MB.');return;}setBusy(true);setStatus('');try{const imageUrl=await upload(file);onChange({imageUrl,scale:110,offsetX:0,offsetY:0});setStatus('Frame added. Save the template to keep it.');}catch(err){setStatus(err instanceof Error?err.message:'Frame upload failed.');}finally{setBusy(false);}}}/></label>
 {value?.imageUrl&&<><div className="grid grid-cols-2 gap-3">{(['scale','offsetX','offsetY'] as const).map(key=><label key={key} className="text-xs text-white/80">{key==='scale'?'Frame size (%)':key==='offsetX'?'Horizontal offset':'Vertical offset'}<input type="number" min={key==='scale'?10:undefined} max={key==='scale'?300:undefined} step="1" value={value[key]} onChange={e=>{const n=e.target.valueAsNumber;if(Number.isFinite(n))onChange({...value,[key]:key==='scale'?Math.max(10,Math.min(300,n)):n});}} className="mt-1 w-full rounded-lg border border-white/20 bg-black/50 p-2 text-white"/></label>)}</div><button type="button" onClick={()=>onChange(undefined)} className="rounded-lg border border-red-300/40 px-3 py-2 text-sm text-red-200">Remove frame</button></>}
 {status&&<p role="status" className="text-xs text-white/80">{status}</p>}</section>;
}
