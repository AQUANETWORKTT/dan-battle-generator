import {creatorEarningsBreakdown,EARNINGS_LEVELS,type calculateTeamEarnings} from './team-earnings';
export type EarningsComponent={key:string;label:string;rate:number;diamonds:number;creators:number;usdCents:number};
export function earningsComponentSummary(creators:ReturnType<typeof calculateTeamEarnings>['creators'],managerKey:string){
 const rows=new Map<string,EarningsComponent>();
 for(const [i,level] of EARNINGS_LEVELS.entries())rows.set(`activity:${i+1}`,{key:`activity:${i+1}`,label:`Activeness level ${i+1}`,rate:level.rate,diamonds:0,creators:0,usdCents:0});
 const add=(key:string,label:string,rate:number,diamonds:number,cents:number)=>{const row=rows.get(key)||{key,label,rate,diamonds:0,creators:0,usdCents:0};row.diamonds+=diamonds;row.creators++;row.usdCents+=cents;rows.set(key,row);};
 for(const creator of creators.filter(c=>c.managerKey===managerKey)){
  const [incremental,activity,bonus]=creatorEarningsBreakdown(creator,creator.ownerPoolCents);
  add(`diamonds:${creator.incremental}`,'Normal diamond earnings',creator.incremental,creator.diamonds,incremental);
  if(creator.level>0)add(`activity:${creator.level}`,`Activeness level ${creator.level}`,creator.activity,creator.diamonds,activity);
  if(creator.bonus>0){const kind=creator.ranked?'rankup':'maintenance';add(`${kind}:${creator.bonus}`,creator.ranked?'Rank-up earnings':'Maintenance earnings',creator.bonus,creator.diamonds,bonus);}
 }
 const order=(row:EarningsComponent)=>row.key.startsWith('diamonds')?0:row.key.startsWith('rankup')?1:row.key.startsWith('maintenance')?2:3;
 return [...rows.values()].sort((a,b)=>order(a)-order(b)||a.rate-b.rate);
}
// Convert the complete breakdown together so its parts sum to the displayed total.
export function componentCurrencyCents(rows:EarningsComponent[],rate:number){
 const values=rows.map(row=>row.usdCents*rate),cents=values.map(Math.floor),target=Math.round(values.reduce((s,n)=>s+n,0));
 const order=values.map((n,i)=>({i,fraction:n-cents[i]})).sort((a,b)=>b.fraction-a.fraction);
 for(let n=target-cents.reduce((s,v)=>s+v,0),i=0;n>0;n--,i++)cents[order[i%order.length].i]++;
 return cents;
}
