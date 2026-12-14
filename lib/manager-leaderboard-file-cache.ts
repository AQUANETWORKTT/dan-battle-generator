// Keep preview bytes across client-side navigation, scoped by account and source
// revision. Share an in-flight render too, so returning mid-load does not restart it.
const files=new Map<string,Promise<{blob:Blob;filename:string;missing:number}>>();
export function managerLeaderboardFile(key:string,load:()=>Promise<{blob:Blob;filename:string;missing:number}>){
 const existing=files.get(key);if(existing)return existing;
 const pending=load().catch(error=>{if(files.get(key)===pending)files.delete(key);throw error;});
 files.set(key,pending);
 while(files.size>20)files.delete(files.keys().next().value!);
 return pending;
}
