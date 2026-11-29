import BattleGenerator from '@/app/generator/BattleGenerator';
import {cookies} from 'next/headers';
import {accountForSession,MANAGER_COOKIE} from '@/lib/manager-portal';
import {MANAGER_POSTER_COOKIE} from '@/lib/manager-portal-mode';
import {loadPosterPortalPermissions} from '@/lib/poster-portal-permissions-server';
export default async function Page(){
 const jar=await cookies();
 const account=await accountForSession(jar.get(MANAGER_COOKIE)?.value)||await accountForSession(jar.get(MANAGER_POSTER_COOKIE)?.value);
 const permissions=account?await loadPosterPortalPermissions(account.manager_key):undefined;
 return <BattleGenerator generationOnly singleOnly portalPermissions={permissions}/>;
}
