import {NextRequest,NextResponse} from 'next/server';
import {accountForSession,MANAGER_COOKIE} from '@/lib/manager-portal';
import {isTestManager} from '@/lib/manager-test-preview';
import {prepareTestBriefing} from '@/lib/manager-daily-brief-server';
export const dynamic='force-dynamic';export const maxDuration=120;
export async function GET(req:NextRequest){const a=await accountForSession(req.cookies.get(MANAGER_COOKIE)?.value);if(!a||!isTestManager(a.manager_key))return NextResponse.json({error:'Test portal only.'},{status:403});try{return NextResponse.json(await prepareTestBriefing(),{headers:{'Cache-Control':'private, no-store'}});}catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Could not prepare briefing.'},{status:500});}}
