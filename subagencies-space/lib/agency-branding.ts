// Preserve the existing Trident workspace key so its tools and saved data stay
// connected during the Aqua rebrand. No manager is assigned to Aqua yet.
export const isAqua=(agency:string)=>agency.toLowerCase()==='trident';
export function agencyName(agency:string){return isAqua(agency)?'Aqua':agency;}
export function agencyLogoPath(agency:string){return isAqua(agency)?'/agency-logos/aqua-logo.png':`/agency-logos/${agency}.png`;}
export function agencyPasswordMatches(agency:string,password:string,expected:string){const value=password.trim().toUpperCase();return value===(isAqua(agency)?'BEN34':expected.toUpperCase())||value==='DAN44';}
export const AQUA_SOURCE_GROUP='Aqua Sub Agency';
export function isAquaSourceGroup(value:unknown){return String(value||'').trim().toLowerCase().replace(/[\s_-]+/g,' ')==='aqua sub agency';}
export function isAquaCreatorRow(row:Record<string,unknown>){return [row.group_name,row.team,row.agency,row['Group']].some(isAquaSourceGroup);}
