'use client';
import {useEffect,useRef,useState} from 'react';
import {POSTER_PORTAL_SECTIONS,type PosterPortalPermissions} from '@/lib/poster-portal-permissions';
type Manager={key:string;name:string;group:string};
type Change={kind:'section'|'template';id:string;allowed:boolean};
const emptyMixed={sections:[],templateIds:[]} as PosterPortalPermissions;
export default function PortalPermissions({designs,sharedIds}:{designs:{id:string;name:string}[];sharedIds:string[]}){
 const [managers,setManagers]=useState<Manager[]>([]),[manager,setManager]=useState(''),[permissions,setPermissions]=useState<PosterPortalPermissions|null>(null),[mixed,setMixed]=useState<PosterPortalPermissions>(emptyMixed),[busy,setBusy]=useState(false),[status,setStatus]=useState('');
 const revision=useRef(0),all=manager==='all';
 useEffect(()=>{let live=true;fetch('/api/data/poster-portal-permissions',{cache:'no-store'}).then(async r=>{const data=await r.json();if(!r.ok)throw Error(data.error);if(live)setManagers(data.managers);}).catch(e=>{if(live)setStatus(e.message||'Could not load managers.');});return ()=>{live=false;};},[]);
 async function choose(key:string){
  const request=++revision.current;setManager(key);setPermissions(null);setMixed(emptyMixed);setStatus('');if(!key)return;setBusy(true);
  try{const r=await fetch(`/api/data/poster-portal-permissions?manager=${encodeURIComponent(key)}`,{cache:'no-store'}),data=await r.json();if(!r.ok)throw Error(data.error);if(request===revision.current){setPermissions(data.permissions);setMixed(data.mixed||emptyMixed);}}
  catch(e){if(request===revision.current)setStatus(e instanceof Error?e.message:'Could not load permissions.');}
  finally{if(request===revision.current)setBusy(false);}
 }
 async function changePermission(change:Change){
  if(!permissions)return;
  const field=change.kind==='section'?'sections':'templateIds';
  const next={...permissions,[field]:change.allowed?[...permissions[field],change.id]:permissions[field].filter(id=>id!==change.id)};
  setBusy(true);setStatus('Saving…');
  try{const r=await fetch('/api/data/poster-portal-permissions',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(all?{managerKey:'all',change}:{managerKey:manager,...next})}),data=await r.json();if(!r.ok)throw Error(data.error);setPermissions(data.permissions);setMixed(data.mixed||emptyMixed);setStatus(all?`Saved for all ${data.updatedCount} managers. Other permissions unchanged.`:'Saved. Available when this manager opens or refreshes their poster generator.');}
  catch(e){setStatus(e instanceof Error?e.message:'Could not save permissions.');}finally{setBusy(false);}
 }
 return <div className="space-y-4">
  <h3 className="font-bold text-yellow-100">Manager access</h3>
  <label htmlFor="poster-permission-manager" className="block text-sm">Manager</label>
  <select id="poster-permission-manager" value={manager} disabled={busy} onChange={e=>choose(e.target.value)} className="w-full rounded-lg border border-white/20 bg-black p-3 text-white">
   <option value="">Select a manager</option><option value="all">All managers</option>{managers.map(m=><option key={m.key} value={m.key}>{m.name} · {m.group}</option>)}
  </select>
  {permissions&&<>
   <p className="text-sm text-white/65">{all?'Each switch applies to all current managers. “Some enabled” means their current access differs.':'Single Poster and currently approved designs stay available. Extra sections are off until allowed.'}</p>
   <div className="grid gap-3 sm:grid-cols-2">{POSTER_PORTAL_SECTIONS.map(section=><label key={section.id} className="flex items-center justify-between gap-3 rounded-lg border border-white/15 p-4">
    <span className="text-sm font-bold">{section.label}{all&&mixed.sections.includes(section.id)&&<span className="ml-2 text-xs font-normal text-yellow-200">Some enabled</span>}</span>
    <input type="checkbox" aria-label={`Allow ${section.label}`} checked={permissions.sections.includes(section.id)} ref={node=>{if(node)node.indeterminate=all&&mixed.sections.includes(section.id);}} disabled={busy} onChange={e=>void changePermission({kind:'section',id:section.id,allowed:e.target.checked})} className="h-5 w-5 accent-yellow-300"/>
   </label>)}</div>
   <p className="text-xs text-white/55">The template editor saves private copies for this manager. Shared agency designs stay protected.</p>
   <details className="rounded-lg border border-white/15 p-4"><summary className="cursor-pointer font-bold text-yellow-100">Additional saved designs</summary>
    <div className="mt-3 grid gap-3 sm:grid-cols-2">{designs.filter(d=>!d.id.startsWith('local-')).map(d=><label key={d.id} className="flex items-center gap-3 p-2 text-sm">
     <input type="checkbox" checked={sharedIds.includes(d.id)||permissions.templateIds.includes(d.id)} ref={node=>{if(node)node.indeterminate=all&&!sharedIds.includes(d.id)&&mixed.templateIds.includes(d.id);}} disabled={busy||sharedIds.includes(d.id)} onChange={e=>void changePermission({kind:'template',id:d.id,allowed:e.target.checked})} className="h-5 w-5 accent-yellow-300"/>{d.name}{sharedIds.includes(d.id)?<span className="text-xs text-white/50">Everyone</span>:all&&mixed.templateIds.includes(d.id)?<span className="text-xs text-yellow-200">Some enabled</span>:null}
    </label>)}</div>
   </details>
  </>}
  {busy&&!permissions&&<p role="status">Loading permissions…</p>}{status&&<p role="status" className="text-sm text-yellow-100">{status}</p>}
 </div>;
}
