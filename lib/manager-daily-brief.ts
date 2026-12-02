import {managerGreeting} from './manager-greeting';
export {managerGreeting} from './manager-greeting';
import type {Overview} from './manager-overview';
import {morningMessages,morningEarningsDate} from './morning-messages';
import {appLinkDue,appLinkCompleted} from './app-link-reminder';
import {chatProfileColour} from './chat-profile-colour';
import {targetPace,type ManagerTargets} from './manager-tracker';
export type BriefPerson={username:string;label:string;diamonds:number;colour:string;tier:number};
export type BriefSlide={kind:'overview'|'reminders'|'focus'|'wins';title:string;body:string;items:string[];people:BriefPerson[]};
export function managerDailyBrief(data:Overview,name:string,records:{id:string;managerKey:string;completed:boolean}[]=[],now=new Date(),targets:ManagerTargets={diamonds:null,recruits:null}){
 const fresh=data.latest===morningEarningsDate(now),morning=fresh?morningMessages(data.creators,data.latest):[],links=data.creators.filter(c=>appLinkDue(c)&&!appLinkCompleted(c,records)),profiles=data.creators.filter(c=>c.agencyDays===15&&!records.some(t=>t.id===`profile:${data.month}:${c.id}`&&t.managerKey===c.managerKey&&t.completed));
 const person=(c:Overview['creators'][number],label:string,diamonds=c.diamonds):BriefPerson=>({username:c.username,label,diamonds,colour:chatProfileColour(c.agencyDays,c.previousDiamonds).key,tier:1+[100000,200000,300000,500000,700000,1000000,1600000,2500000,5000000].filter(t=>c.previousDiamonds>=t).length});
 const missed=data.creators.filter(c=>{const day=c.timeline.find(d=>d.date===data.latest),prior=c.timeline.filter(d=>d.date<data.latest&&d.known).slice(-7);return fresh&&day?.known&&day.hours===0&&prior.length>=5&&(prior.at(-1)?.hours||0)>0&&prior.filter(d=>d.hours>0).length>=4;}).sort((a,b)=>b.diamonds-a.diamonds).slice(0,5).map(c=>person(c,'Missed yesterday’s LIVE'));
 const strong=data.creators.flatMap(c=>{const day=c.timeline.find(d=>d.date===data.latest),prior=c.timeline.filter(d=>d.date<data.latest&&d.known).slice(-7),average=prior.length?prior.reduce((s,d)=>s+d.diamonds,0)/prior.length:0;return fresh&&day?.known&&prior.length>=3&&day.diamonds>=3000&&day.diamonds>=Math.max(1,average)*1.5?[person(c,'Strong day yesterday',day.diamonds)]:[];}).sort((a,b)=>b.diamonds-a.diamonds).slice(0,5);
 const day=Number(data.latest.slice(-2)),days=new Date(Number(data.month.slice(0,4)),Number(data.month.slice(5)),0).getDate(),pace=targetPace(data.total,targets.diamonds,day/days),recruits=data.newCreatorTotals?.reduce((s,r)=>s+r.count,0)||0,recruitPace=targetPace(recruits,targets.recruits,day/days),inactive=data.creators.filter(c=>{const gap=c.lastLive?(Date.parse(data.latest+'T12:00:00Z')-Date.parse(c.lastLive+'T12:00:00Z'))/86400000:c.agencyDays;return gap!==null&&gap>=14;}).length,under1000=data.creators.filter(c=>c.diamonds<1000).length;
 const yesterdayDiamonds=fresh?data.creators.reduce((sum,c)=>sum+(c.timeline.find(d=>d.date===data.latest&&d.known)?.diamonds||0),0):null;
 const liveYesterday=fresh?data.creators.filter(c=>{const day=c.timeline.find(d=>d.date===data.latest&&d.known);return day&&day.hours>0;}).length:null;
 const team={liveYesterday,yesterdayDiamonds,diamonds:data.total,previousDiamonds:data.previousTotal,diamondChange:data.previousTotal?(data.total/data.previousTotal-1)*100:null,target:targets.diamonds,predicted:Math.round(data.total/day*days),pace:pace.status,completion:pace.completion,monthProgress:day/days,recruits,recruitTarget:targets.recruits,recruitCompletion:recruitPace.completion,recruitPace:recruitPace.status,inactive,under1000,creators:data.creators.length};
 const slides:BriefSlide[]=[{kind:'overview',title:`${managerGreeting(now)}, ${name}`,body:fresh?'':`Latest upload: ${data.latest}. A newer upload is needed for yesterday’s highlights.`,items:[],people:[]},{kind:'reminders',title:'Today’s reminders',body:'',items:[],people:[]}];
 if(missed.length)slides.push({kind:'focus',title:'These creators missed LIVE yesterday',body:'They are usually active.',items:missed.map(c=>'@'+c.username),people:missed});
 if(strong.length)slides.push({kind:'wins',title:'These creators did exceptionally well yesterday',body:'',items:strong.map(c=>'@'+c.username),people:strong});
 return {managerName:name,date:new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London'}).format(now),latest:data.latest,month:data.month,fresh,slides,team,reminders:{morning:morning.length,appLinks:links.length,profiles:profiles.length},source:'data' as const};
}
