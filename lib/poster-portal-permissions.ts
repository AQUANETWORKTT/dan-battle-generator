import {recruitmentManagerIdentity} from './recruitment-manager-aliases';
export const POSTER_PORTAL_SECTIONS=[
 {id:'mass',label:'Mass Poster Generator'},
 {id:'h2h',label:'H2H Posters'},
 {id:'h2h2v2',label:'Head-to-head 2v2'},
 {id:'2v2',label:'2v2 Poster'},
 {id:'templates',label:'Poster Template Editor'},
] as const;
export type PosterPortalSection=typeof POSTER_PORTAL_SECTIONS[number]['id'];
export type PosterPortalPermissions={sections:PosterPortalSection[];templateIds:string[]};
export const posterPermissionKey=(manager:string)=>'poster-portal-permissions-v1:'+recruitmentManagerIdentity(manager);
export function cleanPosterPermissions(value:unknown):PosterPortalPermissions{
 const input=value as Partial<PosterPortalPermissions>|null;
 return {sections:[...new Set((Array.isArray(input?.sections)?input.sections:[]).filter(s=>POSTER_PORTAL_SECTIONS.some(item=>item.id===s)))],templateIds:[...new Set((Array.isArray(input?.templateIds)?input.templateIds:[]).filter(id=>typeof id==='string'))]};
}
export function posterModeAllowed(mode:string,permissions:PosterPortalPermissions){return mode==='single'||(['mass','h2h','h2h2v2','2v2'].includes(mode)&&permissions.sections.includes(mode as PosterPortalSection));}
export function summarizePosterPermissions(values:PosterPortalPermissions[]){
 const allSections=POSTER_PORTAL_SECTIONS.map(s=>s.id),allTemplates=[...new Set(values.flatMap(v=>v.templateIds))];
 const sections=allSections.filter(id=>values.length>0&&values.every(v=>v.sections.includes(id))),templateIds=allTemplates.filter(id=>values.every(v=>v.templateIds.includes(id)));
 return {permissions:{sections,templateIds},mixed:{sections:allSections.filter(id=>values.some(v=>v.sections.includes(id))&&!sections.includes(id)),templateIds:allTemplates.filter(id=>!templateIds.includes(id))}};
}
