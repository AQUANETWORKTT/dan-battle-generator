type Point={date:string;diamonds:number;known:boolean};
// Keep the current monthly run rate as a floor. A complete prior month can
// suggest additional upside from the creator's calendar and weekday pattern.
export function creatorDiamondForecast(current:number,latest:string,history:Point[]){
 const end=new Date(latest+'T12:00:00Z'),year=end.getUTCFullYear(),month=end.getUTCMonth(),elapsed=end.getUTCDate(),days=new Date(Date.UTC(year,month+1,0)).getUTCDate();
 const floor=current/elapsed*days,previousMonth=new Date(Date.UTC(year,month-1,1)).toISOString().slice(0,7),previousDays=new Date(Date.UTC(year,month,0)).getUTCDate();
 const prior=history.filter(p=>p.known&&p.date.startsWith(previousMonth));
 if(new Set(prior.map(p=>p.date)).size<previousDays||current<=0)return Math.round(floor);
 const priorTotal=prior.reduce((s,p)=>s+p.diamonds,0),priorElapsed=prior.filter(p=>Number(p.date.slice(-2))<=Math.min(elapsed,previousDays)).reduce((s,p)=>s+p.diamonds,0);
 if(priorTotal<=0||priorElapsed<=0)return Math.round(floor);
 const sums=Array(7).fill(0) as number[],counts=Array(7).fill(0) as number[];
 for(const p of prior){const weekday=new Date(p.date+'T12:00:00Z').getUTCDay();sums[weekday]+=p.diamonds;counts[weekday]++;}
 let before=0,after=0;for(let day=1;day<=days;day++){const weekday=new Date(Date.UTC(year,month,day)).getUTCDay(),weight=sums[weekday]/counts[weekday];if(day<=elapsed)before+=weight;else after+=weight;}
 const calendar=current*priorTotal/priorElapsed,weekday=before>0?current*(1+after/before):floor;
 return Math.round(Math.max(floor,(calendar+weekday)/2));
}
