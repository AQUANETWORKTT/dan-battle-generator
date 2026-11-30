'use client';
import {componentCurrencyCents,earningsComponentSummary} from '@/lib/earnings-component-summary';
import type {calculateTeamEarnings} from '@/lib/team-earnings';
export default function DirectEarningsBreakdown({creators,ownerPercent,currency,fx}:{creators:ReturnType<typeof calculateTeamEarnings>['creators'];ownerPercent:number;currency:'GBP'|'USD';fx:number|null}){
 const rows=earningsComponentSummary(creators,'owner:Team Dan / James'),amounts=componentCurrencyCents(rows,currency==='USD'?1:fx??0),number=(n:number)=>n.toLocaleString('en-GB'),money=(cents:number)=>currency==='GBP'&&fx===null?'—':new Intl.NumberFormat('en-GB',{style:'currency',currency}).format(cents/100);
 const total=amounts.reduce((sum,n)=>sum+n,0),hasBonus=rows.some(r=>r.key.startsWith('rankup')||r.key.startsWith('maintenance'));
 return <section className="earn-component-summary" aria-label="Dan James direct earnings breakdown"><header><h3>Dan / James direct earnings breakdown</h3><strong>{money(total)}</strong></header><p>Direct team only · {ownerPercent}% TikTok owner share included · before incentives.</p>
  <div className="earn-component-grid">{rows.map((row,i)=><article key={row.key}><div><h4>{row.label}</h4><strong>{money(amounts[i])}</strong></div><p>{number(row.diamonds)} diamonds · {row.rate}% · {row.creators} creator{row.creators===1?'':'s'}</p><small>{number(row.diamonds)} ÷ 100 × {row.rate}% × {ownerPercent}%{currency==='GBP'&&fx!==null?` × ${fx} USD→GBP`:''} = {money(amounts[i])}</small></article>)}</div>
  {!hasBonus&&<p>No rank-up or maintenance earnings qualified yet.</p>}
  <p className="earn-component-calculation">Normal diamond earnings + rank-up / maintenance + activeness = {money(total)}. Calculated and rounded per creator; each creator receives only their highest qualified activeness level.</p>
 </section>;
}
