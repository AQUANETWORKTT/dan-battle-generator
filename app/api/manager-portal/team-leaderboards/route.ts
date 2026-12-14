import {managerLeaderboardTheme} from '@/lib/manager-leaderboard-theme';
import {earningsManagerAssignments} from '@/lib/earnings-manager-assignments';
import {NextRequest,NextResponse} from 'next/server';
import {accountForSession,MANAGER_COOKIE} from '@/lib/manager-portal';
import {MANAGER_POSTER_COOKIE} from '@/lib/manager-portal-mode';
import {SEARCH_COOKIE,searchSessionValid} from '@/lib/creator-api-search/auth';
import {GET as templatesGET} from '@/app/api/team-poster-templates/route';
import {GET as assignmentsGET} from '@/app/api/data-analysis/manager-assignments/route';
import {teamLeaderboardAccess,teamLeaderboardManagerKeys,teamLeaderboardSource} from '@/lib/team-leaderboard-access';
import {firstClassPosterSide} from '@/lib/team-poster-preparation-model';
import {templateLabel,type TeamPosterTemplate} from '@/lib/team-poster-model';
import {teamPosterSnapshot,latestPosterDate,teamPosterDataRevision} from '@/lib/team-poster-preparation';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export const maxDuration=300;
type Saved={name:string;template_json:TeamPosterTemplate;updated_at?:string};
const json=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
async function permitted(req:NextRequest){
 if(['atlas','events'].includes(process.env.SITE_MODE||''))return null;
 const managerView=req.nextUrl.searchParams.get('view')==='manager';
 const owner=!managerView&&searchSessionValid(req.cookies.get(SEARCH_COOKIE)?.value);
 const account=owner?null:await accountForSession(req.cookies.get(MANAGER_COOKIE)?.value)||await accountForSession(req.cookies.get(MANAGER_POSTER_COOKIE)?.value);
 if(!owner&&!account)return null;
 const [tr,ar]=await Promise.all([templatesGET(),assignmentsGET()]);
 const [t,a]=await Promise.all([tr.json(),ar.json()]);
 if(!tr.ok||!ar.ok)throw Error(t.error||a.error||'Could not load leaderboard sources.');
 const groups=a.managerGroups||a.assignments?.managerGroups||{};
 const keys=account?teamLeaderboardManagerKeys(account.manager_key,a.assignments||{managerGroups:groups}):[];
 const names=earningsManagerAssignments(a.assignments||{}).names;
 const seen=new Set<string>();
 return (t.templates as Saved[]).filter(s=>{
  if(!s.template_json||!firstClassPosterSide(s.template_json,groups)||(!owner&&!keys.some(key=>teamLeaderboardAccess(s.template_json,key))))return false;
  // Keep the latest saved layout for each assigned team on manager pages.
  const source=teamLeaderboardSource(s.template_json);
  if(managerView&&seen.has(source))return false;
  seen.add(source);return true;
 }).map(s=>({name:s.name,label:templateLabel(s.name),revision:s.updated_at||'',theme:managerLeaderboardTheme(teamLeaderboardSource(s.template_json),names[teamLeaderboardSource(s.template_json)]||templateLabel(s.name)),side:firstClassPosterSide(s.template_json,groups)!}));
}
export async function GET(req:NextRequest){try{const posters=await permitted(req);return posters?json({posters,date:await latestPosterDate(),dataRevision:await teamPosterDataRevision()}):json({error:'Sign in to access your team leaderboard.'},403);}catch(e){return json({error:e instanceof Error?e.message:'Could not load leaderboards.'},500);}}
export async function POST(req:NextRequest){
 if(req.headers.get('origin')&&req.headers.get('origin')!==req.nextUrl.origin)return json({error:'Origin not allowed.'},403);
 try{
  const posters=await permitted(req);if(!posters)return json({error:'Sign in to access your team leaderboard.'},403);
  const name=String((await req.json()).name||'');const allowed=posters.find(p=>p.name===name);
  if(!allowed)return json({error:'This leaderboard is not assigned to your account.'},403);
  const source=await teamPosterSnapshot([name]),poster=source.posters.find(p=>p.name===name);
  if(!poster||poster.noData)return json({error:'Team missed. No creator data for this source on the reporting day.'},409);
  const {launchPosterBrowser,createPosterRenderer}=await import('@/lib/team-poster-renderer');
  const browser=await launchPosterBrowser();
  try{
   const result=await createPosterRenderer(browser,source.fallbacks)(poster.template);
   if(source.date!==await latestPosterDate())return json({error:'A new upload arrived. Please download the poster again.'},409);
   const filename=`${allowed.label.replace(/[^a-z0-9 _+-]/gi,'')||'team-leaderboard'}-${source.date}.png`;
   return new Response(new Uint8Array(result.png),{headers:{'Content-Type':'image/png','Content-Length':String(result.png.byteLength),'Content-Disposition':`attachment; filename="${filename}"`,'Cache-Control':'private, no-store','X-Poster-Date':source.date,'X-Missing-Pictures':String(result.missingPictures.length)}});
  }finally{await browser.close();}
 }catch(e){return json({error:e instanceof Error?e.message:'Could not generate this leaderboard.'},500);}
}
