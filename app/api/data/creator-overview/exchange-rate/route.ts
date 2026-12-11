import {NextRequest,NextResponse} from 'next/server';
import {SEARCH_COOKIE,searchSessionValid} from '@/lib/creator-api-search/auth';
import {earningsExchangeRate,referenceExchangeRate} from '@/lib/team-earnings-server';
export const dynamic='force-dynamic';
export async function GET(request:NextRequest){
 const json=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
 if(['atlas','events'].includes(process.env.SITE_MODE||''))return json({error:'Not found'},404);
 if(!searchSessionValid(request.cookies.get(SEARCH_COOKIE)?.value))return json({error:'Leadership access required.'},401);
 try{return json(await earningsExchangeRate(null));}catch{
  try{const rate=await referenceExchangeRate();return json({...rate,notice:'Primary conversion unavailable. Using the ECB reference rate.'});}
  catch{return json({error:'Pound conversion unavailable. Retry the conversion; dollar EPH is still shown.'},503);}
 }
}
