import {cookies} from 'next/headers';
import {redirect} from 'next/navigation';
import {accountForSession,MANAGER_COOKIE,managerAndJuniorKeys} from '@/lib/manager-portal';
import {MANAGER_POSTER_COOKIE} from '@/lib/manager-portal-mode';
import ManagerTeamLeaderboard from './ManagerTeamLeaderboard';
export default async function Page(){
 const jar=await cookies();
 const account=await accountForSession(jar.get(MANAGER_COOKIE)?.value)||await accountForSession(jar.get(MANAGER_POSTER_COOKIE)?.value);
 if(!account)redirect('/login/manager');
 const hasJuniors=(await managerAndJuniorKeys(account.manager_key)).length>1;
 return <main className="p-4"><h1 className="text-3xl font-bold text-yellow-200">Team leaderboard</h1><ManagerTeamLeaderboard managerKey={account.manager_key} hasJuniors={hasJuniors}/></main>;
}
