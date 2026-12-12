import {NextRequest,NextResponse} from 'next/server';
import {SEARCH_COOKIE,searchSessionValid} from '@/lib/creator-api-search/auth';
import {MANAGER_COOKIE,accountForSession,managerAndJuniorKeys,managerChatPrefixes} from '@/lib/manager-portal';
import {fullManagerAccess} from '@/lib/manager-portal-mode';
export const dynamic='force-dynamic';
export async function GET(req:NextRequest){
 const json=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
 if(['atlas','events'].includes(process.env.SITE_MODE||''))return json({error:'Not found'},404);
 const owner=searchSessionValid(req.cookies.get(SEARCH_COOKIE)?.value),account=owner?null:await accountForSession(req.cookies.get(MANAGER_COOKIE)?.value);
 if(!owner&&!fullManagerAccess(account))return json({error:'Portal access required'},401);
 try{const keys=owner?null:new Set(await managerAndJuniorKeys(account!.manager_key)),all=await managerChatPrefixes();return json({prefixes:Object.fromEntries(Object.entries(all).filter(([key])=>!keys||keys.has(key)))});}catch{return json({error:'Could not load chat prefixes.'},500);}
}
