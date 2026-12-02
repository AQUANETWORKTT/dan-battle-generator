import 'server-only';
import {database,checked,RUNS} from './creator-api-search/db';
import {availableRankingHistory} from './available-ranking-history';
import type {AvailableCreator} from './available-creators';
import type {Run} from './creator-api-search/types';
type SavedRun=Pick<Run,'id'|'created_at'|'updated_at'|'payload'>;
let cache:{until:number;runs:SavedRun[]}|undefined,pending:Promise<SavedRun[]>|undefined;
async function readRuns(){
 if(cache&&cache.until>Date.now())return cache.runs;
 if(!pending)pending=(async()=>{const runs:SavedRun[]=[];for(let from=0;;from+=100){const {data}=await checked(database().from(RUNS).select('id,created_at,updated_at,payload').order('id').range(from,from+99));runs.push(...data||[]);if((data?.length||0)<100)break;}cache={runs,until:Date.now()+20000};return runs;})().finally(()=>{pending=undefined;});
 return pending;
}
export async function readAvailableRankingHistory(creators:AvailableCreator[]){return availableRankingHistory(await readRuns(),creators);}
