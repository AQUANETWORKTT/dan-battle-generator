import 'server-only';
import {database} from './creator-api-search/db';
import {earningsManagerAssignments} from './earnings-manager-assignments';
import {cleanPosterPermissions,posterPermissionKey} from './poster-portal-permissions';
export async function loadPosterPortalPermissions(manager:string){
 const r=await database().from('poster_templates').select('template_json').eq('name',posterPermissionKey(manager)).maybeSingle();
 if(r.error)throw Error(r.error.message);return cleanPosterPermissions(r.data?.template_json);
}
export async function posterPermissionManagers(){
 const r=await database().from('poster_templates').select('template_json').eq('name','manager-assignment-settings').maybeSingle();
 if(r.error)throw Error(r.error.message);
 const assignments=earningsManagerAssignments(r.data?.template_json?.assignments||{});
 return Object.entries(assignments.groups).map(([key,group])=>({key,name:assignments.names[key]||`Team ${key}`,group})).sort((a,b)=>a.name.localeCompare(b.name));
}
