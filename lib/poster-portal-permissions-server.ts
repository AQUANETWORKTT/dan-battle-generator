import 'server-only';
import {database} from './creator-api-search/db';
import {earningsManagerAssignments} from './earnings-manager-assignments';
import {cleanPosterPermissions,posterPermissionKey} from './poster-portal-permissions';
export async function loadPosterPortalPermissions(manager:string){
 const r=await database().from('poster_templates').select('template_json').eq('name',posterPermissionKey(manager)).maybeSingle();
 if(r.error)throw Error(r.error.message);return cleanPosterPermissions(r.data?.template_json);
}
export async function loadManyPosterPermissions(managers:string[]){
 const saved=new Map<string,ReturnType<typeof cleanPosterPermissions>>();
 for(let from=0;from<managers.length;from+=200){
  const r=await database().from('poster_templates').select('name,template_json').in('name',managers.slice(from,from+200).map(posterPermissionKey));
  if(r.error)throw Error(r.error.message);for(const row of r.data||[])saved.set(row.name,cleanPosterPermissions(row.template_json));
 }
 return managers.map(manager=>saved.get(posterPermissionKey(manager))||cleanPosterPermissions(null));
}
export async function posterPermissionManagers(){
 const r=await database().from('poster_templates').select('template_json').eq('name','manager-assignment-settings').maybeSingle();
 if(r.error)throw Error(r.error.message);
 const assignments=earningsManagerAssignments(r.data?.template_json?.assignments||{});
 return Object.entries(assignments.groups).map(([key,group])=>({key,name:assignments.names[key]||`Team ${key}`,group})).sort((a,b)=>a.name.localeCompare(b.name));
}
