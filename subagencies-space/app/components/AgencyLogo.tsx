import Image from 'next/image';
import {agencyLogoPath,agencyName,isAqua} from '../../lib/agency-branding';
export default function AgencyLogo({agency,width,height,priority=false,alt}:{agency:string;width:number;height:number;priority?:boolean;alt?:string}){
 const label=alt??`${agencyName(agency)} agency`;
 return isAqua(agency)?<span className="aqua-mark"><Image src={agencyLogoPath(agency)} alt={label} fill sizes={`${width}px`} priority={priority}/></span>:<Image src={agencyLogoPath(agency)} alt={label} width={width} height={height} priority={priority}/>;
}
