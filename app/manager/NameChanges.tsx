"use client";
import {useEffect,useState} from 'react';
import type {Overview} from '@/lib/manager-overview';
import {chatName} from '@/lib/creator-name-changes';
type Creator=Overview['creators'][number];
export default function NameChanges({creators,records,onToggle}:{creators:Creator[];records:{id:string;managerKey:string;completed:boolean}[];onToggle:(c:Creator)=>void}){
 const [prefixes,setPrefixes]=useState<Record<string,string>>({}),[error,setError]=useState(''),[copied,setCopied]=useState('');
 const items=creators.filter(c=>c.nameChange&&!records.some(t=>t.id===c.nameChange!.id&&t.managerKey===c.managerKey&&t.completed));
 useEffect(()=>{if(!items.length)return;const controller=new AbortController();fetch('/api/manager-name-prefixes',{signal:controller.signal,cache:'no-store'}).then(async r=>{const body=await r.json();if(!r.ok)throw Error(body.error);setPrefixes(body.prefixes);}).catch(e=>{if(!controller.signal.aborted)setError(e.message);});return()=>controller.abort();},[items.length]);
 if(!items.length)return null;
 return <section className="profile-update-reminder"><h2>Name changes <small>{items.length}</small></h2><p className="manager-muted">Update the creator’s chat name to their new username.</p>{error&&<p role="alert" className="manager-error">{error}</p>}<div className="profile-update-people">{items.map(c=>{const change=c.nameChange!,prefix=prefixes[c.managerKey];return <article className="profile-update-person" key={change.id}><div style={{flex:1,minWidth:0}}><strong>@{change.previous} → @{change.current}</strong><p className="manager-muted">{c.manager}</p>{prefix&&<p style={{overflowWrap:'anywhere'}}>{chatName(prefix,change.current)}</p>}</div><button className="manager-button" disabled={!prefix} title={prefix?'Copy the full chat name':'No short login prefix available for this manager'} onClick={async()=>{try{await navigator.clipboard.writeText(chatName(prefix,change.current));setCopied(change.id);}catch{setError('Could not copy. Select and copy the chat name above.');}}}>{copied===change.id?'Copied':'Copy chat name'}</button><label className="reminder-check"><input type="checkbox" checked={false} onChange={()=>onToggle(c)}/>Done</label></article>;})}</div></section>;
}
