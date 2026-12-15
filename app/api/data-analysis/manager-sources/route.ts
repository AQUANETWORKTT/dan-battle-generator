import {NextResponse} from 'next/server';
import {GET as managerAssignments} from '@/app/api/data-analysis/manager-assignments/route';
export const dynamic='force-dynamic';
export const maxDuration=120;
// The source selector and Manager Assignments must use the same inventory,
// including discovered sub-agency managers and assigned managers with no rows.
export async function GET(){
 try{
  const response=await managerAssignments(),data=await response.json();
  if(!response.ok)return NextResponse.json({error:data.error||'Could not load manager sources.'},{status:response.status});
  const managers=(data.managers as {key:string;name:string;group:string}[])
   .filter(manager=>manager.group!=='Excluded')
   .map(manager=>({manager_key:manager.key,manager_label:manager.name,manager_group:manager.group}))
   .sort((a,b)=>a.manager_label.localeCompare(b.manager_label)||a.manager_key.localeCompare(b.manager_key));
  return NextResponse.json({statDate:data.statDate||'',managers},{headers:{'Cache-Control':'no-store'}});
 }catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Could not load manager sources.'},{status:500});}
}
