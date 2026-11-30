import {NextRequest,NextResponse} from 'next/server';
import {SEARCH_COOKIE,searchSessionValid} from '@/lib/creator-api-search/auth';
import {earningsAvailableMonths,earningsExchangeRate} from '@/lib/team-earnings-server';
import {savedDirectEarningsMonths,loadDirectEarningsMonth} from '@/lib/direct-team-earnings-history-server';
import {londonDate} from '@/lib/incremental-preview';
export const dynamic='force-dynamic';
export const maxDuration=300;
export async function GET(request:NextRequest){
 if(!searchSessionValid(request.cookies.get(SEARCH_COOKIE)?.value))return NextResponse.json({error:'Leadership access required.'},{status:401});
 if(['atlas','events'].includes(process.env.SITE_MODE||''))return NextResponse.json({error:'Not found.'},{status:404});
 try{
  const months=(await earningsAvailableMonths()).sort(),requested=request.nextUrl.searchParams.get('month');
  if(requested){if(!months.includes(requested))return NextResponse.json({error:'Month unavailable.'},{status:400});return NextResponse.json({entry:await loadDirectEarningsMonth(requested)},{headers:{'Cache-Control':'no-store'}});}
  const saved=await savedDirectEarningsMonths(months),current=londonDate().slice(0,7);
  if(months.includes(current))try{saved.set(current,await loadDirectEarningsMonth(current));}catch{}
  let fx:number|null=null;try{fx=(await earningsExchangeRate(null)).rate;}catch{}
  return NextResponse.json({entries:months.map(month=>{const entry=saved.get(month);return entry?{...entry,pending:entry.managerSplitUsdCents===undefined}:{month,pending:true};}),fx},{headers:{'Cache-Control':'no-store'}});
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Could not load monthly earnings.'},{status:500});}
}
