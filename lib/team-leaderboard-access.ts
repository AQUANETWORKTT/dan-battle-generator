import {earningsManagerAssignments} from './earnings-manager-assignments';
import {recruitmentManagerIdentity} from './recruitment-manager-aliases';
import {managerKeysMatch,type TeamPosterTemplate} from './team-poster-model';
// Collective agency/group posters are owner-only. A manager receives only saved
// templates whose selected source is that manager's own assignment identity.
export function teamLeaderboardAccess(template:TeamPosterTemplate,manager:string){
 const source=(template.managerKey||'team-dan').toLowerCase();
 const identity=recruitmentManagerIdentity(manager);
 if(source==='team-dan')return identity==='firstclassagencydan';
 if(source==='first-class-all'||source.startsWith('group:')||source.startsWith('combined:'))return false;
 return recruitmentManagerIdentity(source)===identity||managerKeysMatch(source,manager);
}

export function teamLeaderboardManagerKeys(root:string,assignments:{managerGroups?:Record<string,string>;managerParents?:Record<string,string>;deletedManagers?:string[]}){
 const resolved=earningsManagerAssignments(assignments),owner=recruitmentManagerIdentity(root),keys=new Set([owner]);
 let changed=true;
 while(changed){changed=false;for(const [child,parent] of Object.entries(resolved.parents))if(keys.has(parent)&&!keys.has(child)&&!resolved.deleted.has(child)&&resolved.groups[child]===resolved.groups[owner]){keys.add(child);changed=true;}}
 return [...keys];
}
export function teamLeaderboardSource(template:TeamPosterTemplate){return (template.managerKey||'team-dan')==='team-dan'?'firstclassagencydan':recruitmentManagerIdentity(template.managerKey||'team-dan');}
