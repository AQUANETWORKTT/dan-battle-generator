import {creatorEarningsBreakdown,EARNINGS_LEVELS,type calculateTeamEarnings} from './team-earnings';
export type EarningsDetailCreator=ReturnType<typeof calculateTeamEarnings>['creators'][number];
export type EarningsDetailGroup={key:string;label:string;level?:number;members:{creator:EarningsDetailCreator;usdCents:number;rate:number}[];diamonds:number;usdCents:number};
export function earningsDetailGroups(creators:EarningsDetailCreator[]){
 const groups:EarningsDetailGroup[]=[{key:'diamonds',label:'Normal diamond earnings',members:[],diamonds:0,usdCents:0},{key:'rankup',label:'Rank-up earnings',members:[],diamonds:0,usdCents:0},{key:'maintenance',label:'Maintenance earnings',members:[],diamonds:0,usdCents:0},...EARNINGS_LEVELS.map((_,i)=>({key:`activity:${i+1}`,label:`Activeness level ${i+1}`,level:i+1,members:[],diamonds:0,usdCents:0}))];
 const add=(key:string,creator:EarningsDetailCreator,usdCents:number,rate:number)=>{const group=groups.find(g=>g.key===key)!;group.members.push({creator,usdCents,rate});group.diamonds+=creator.diamonds;group.usdCents+=usdCents;};
 for(const creator of creators){const [diamonds,activity,bonus]=creatorEarningsBreakdown(creator,creator.ownerPoolCents);add('diamonds',creator,diamonds,creator.incremental);if(creator.level)add(`activity:${creator.level}`,creator,activity,creator.activity);if(creator.bonus>0)add(creator.ranked?'rankup':'maintenance',creator,bonus,creator.bonus);}
 for(const group of groups)group.members.sort((a,b)=>b.usdCents-a.usdCents||a.creator.username.localeCompare(b.creator.username));
 return groups;
}
export function earningsTier(diamonds:number){return 1+[100000,200000,300000,500000,700000,1000000,1600000,2500000,5000000].filter(n=>diamonds>=n).length;}
