import {NextRequest,NextResponse} from 'next/server';
import {accountForSession,MANAGER_COOKIE} from '@/lib/manager-portal';
import {fullManagerAccess} from '@/lib/manager-portal-mode';
import {dailyBriefingUploadReady,prepareManagerBriefing} from '@/lib/manager-daily-brief-server';
import {briefingClock} from '@/lib/manager-briefing-window';
export const dynamic='force-dynamic';export const maxDuration=120;
export async function GET(req:NextRequest){
 const json=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
 if(['atlas','events'].includes(process.env.SITE_MODE||''))return json({error:'Not found'},404);
 const account=await accountForSession(req.cookies.get(MANAGER_COOKIE)?.value);if(!account||!fullManagerAccess(account))return json({error:'Please sign in to your manager portal.'},401);
 try{
  if(!await dailyBriefingUploadReady())return json({autoOpen:false});
  const brief=await prepareManagerBriefing(account);
  if(!brief.fresh||briefingClock().hour>=16)return json({autoOpen:false});
  return json({...brief,autoOpen:true});
 }catch(e){return json({error:e instanceof Error?e.message:'Could not prepare briefing.'},500);}
}
