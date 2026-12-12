type Point={stat_date?:unknown;creator_username?:unknown};
const clean=(v:unknown)=>String(v||'').trim().replace(/^@/,'');
export function creatorNameChange(id:string,current:string,history:Point[]){
 const ordered=history.filter(r=>clean(r.creator_username)&&r.stat_date).slice().sort((a,b)=>String(a.stat_date).localeCompare(String(b.stat_date)));
 const previous=ordered.filter(r=>clean(r.creator_username).toLowerCase()!==clean(current).toLowerCase()).at(-1);
 if(!previous)return null;
 const changed=ordered.find(r=>String(r.stat_date)>String(previous.stat_date)&&clean(r.creator_username).toLowerCase()===clean(current).toLowerCase());
 if(!changed||String(changed.stat_date)<'2026-12-12')return null;
 const date=String(changed.stat_date),old=clean(previous.creator_username),username=clean(current);
 return {id:`name-change:${id}:${date}:${encodeURIComponent(username.toLowerCase())}`,date,previous:old,current:username};
}
export function chatName(prefix:string,username:string){return `${prefix.trim()} - ${clean(username)}✈️ | First Class Agency✈️`;}
