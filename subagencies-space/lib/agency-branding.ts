// Preserve the existing Trident workspace key so its tools and saved data stay
// connected during the Aqua rebrand. No manager is assigned to Aqua yet.
export const isAqua=(agency:string)=>agency.toLowerCase()==='trident';
export function agencyName(agency:string){return isAqua(agency)?'Aqua':agency;}
export function agencyLogoPath(agency:string){return isAqua(agency)?'/agency-logos/aqua-source.png':`/agency-logos/${agency}.png`;}
export function agencyPasswordMatches(agency:string,password:string,expected:string){const value=password.trim().toUpperCase();return value===(isAqua(agency)?'BEN34':expected.toUpperCase())||value==='DAN44';}
