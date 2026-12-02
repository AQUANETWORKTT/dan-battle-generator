import {recruitmentManagerIdentity} from './recruitment-manager-aliases';
// A manager with their own assigned reports is an executive, even if they
// also report to someone else. Only leaf assignments get junior styling.
export function assignedJuniorKeys(keys:string[],parents:Record<string,string>,root:string){
 const executive=new Set(Object.values(parents).map(recruitmentManagerIdentity)),children=new Set(Object.keys(parents).map(recruitmentManagerIdentity)),owner=recruitmentManagerIdentity(root);
 return keys.filter(key=>{const normalized=recruitmentManagerIdentity(key);return normalized!==owner&&children.has(normalized)&&!executive.has(normalized);});
}
