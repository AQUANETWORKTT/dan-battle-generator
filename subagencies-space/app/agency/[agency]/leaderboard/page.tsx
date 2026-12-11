'use client';
import Link from 'next/link';
import {useEffect,useState} from 'react';
import {useParams} from 'next/navigation';
import AgencyLogo from '../../../components/AgencyLogo';
type Data={date:string|null;creators:{username:string;diamonds:number;hours:number}[]};
export default function AgencyLeaderboard(){
 const {agency}=useParams<{agency:string}>(),[data,setData]=useState<Data|null>(null),[error,setError]=useState(''),[attempt,setAttempt]=useState(0);
 useEffect(()=>{const controller=new AbortController();setError('');fetch('/api/agency-leaderboard',{signal:controller.signal,cache:'no-store'}).then(async r=>{const body=await r.json();if(!r.ok)throw Error(body.error);setData(body);}).catch(e=>{if(!controller.signal.aborted)setError(e.message);});return()=>controller.abort();},[attempt]);
 return <main className="aqua-leaderboard"><div><Link href={`/agency/${agency}`}>← Back to Aqua</Link><div className="aqua-leaderboard-logo"><AgencyLogo agency={agency} width={360} height={100}/></div><p>First Class and all sub-agencies</p><h1>Whole agency leaderboard</h1><p>{data?.date?`Daily diamonds · ${new Date(data.date+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})}`:'Latest uploaded day'}</p>{error?<p role="alert">{error} <button onClick={()=>setAttempt(a=>a+1)}>Retry</button></p>:!data?<p role="status">Loading leaderboard…</p>:<><p>{data.creators.length.toLocaleString('en-GB')} creators · {data.creators.reduce((sum,c)=>sum+c.diamonds,0).toLocaleString('en-GB')} diamonds</p><table><thead><tr><th>Rank</th><th>Creator</th><th>Diamonds</th><th>LIVE hours</th></tr></thead><tbody>{data.creators.map((c,i)=><tr key={c.username}><td>{i+1}</td><th scope="row">@{c.username}</th><td>{c.diamonds.toLocaleString('en-GB')}</td><td>{c.hours.toFixed(1)}</td></tr>)}</tbody></table>{!data.creators.length&&<p>No daily results uploaded yet.</p>}</>}</div></main>;
}
