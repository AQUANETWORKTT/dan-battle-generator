import {NextRequest,NextResponse} from 'next/server';
import {SEARCH_COOKIE,searchSessionValid} from '@/lib/creator-api-search/auth';
import {loadOverviewSnapshot} from '@/lib/manager-overview-server';
import {creatorOverviewData} from '@/lib/creator-overview';
export const dynamic='force-dynamic';
export const maxDuration=120;
export async function GET(request:NextRequest){
 const json=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
 if(['atlas','events'].includes(process.env.SITE_MODE||''))return json({error:'Not found'},404);
 if(!searchSessionValid(request.cookies.get(SEARCH_COOKIE)?.value))return json({error:'Leadership access required. Sign in to Data Space with your leadership account.'},401);
 try{return json(creatorOverviewData(await loadOverviewSnapshot(true,true)));}
 catch(error){return json({error:error instanceof Error?error.message:'Could not load Creator Overview.'},500);}
}
