export function managerGreeting(now=new Date()){
 const hour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',hour:'2-digit',hourCycle:'h23'}).format(now));
 return hour>=2&&hour<12?'Good morning':hour>=12&&hour<17?'Good afternoon':'Good evening';
}
