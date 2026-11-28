import {NextRequest,NextResponse} from 'next/server';
import {SEARCH_COOKIE,searchSessionValid} from '@/lib/creator-api-search/auth';
import {loadIncrementalPreview} from '@/lib/incremental-preview-server';
export const dynamic='force-dynamic';
export const maxDuration=120;
export async function GET(request:NextRequest){
 if(!searchSessionValid(request.cookies.get(SEARCH_COOKIE)?.value))return NextResponse.json({error:'Leadership access required.'},{status:401});
 try{return NextResponse.json(await loadIncrementalPreview(),{headers:{'Cache-Control':'no-store'}});}
 catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Could not load incremental totals.'},{status:503});}
}
