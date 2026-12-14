export async function leaderboardImageBlob(response:Response,onProgress?:(percent:number|null)=>void){
 const total=Number(response.headers.get('Content-Length'))||0;
 if(!response.body){const blob=await response.blob();onProgress?.(100);return blob;}
 const reader=response.body.getReader(),chunks:BlobPart[]=[];let received=0;
 onProgress?.(total?0:null);
 try{for(;;){const {done,value}=await reader.read();if(done)break;chunks.push(new Uint8Array(value));received+=value.byteLength;onProgress?.(total?Math.min(100,received/total*100):null);}}
 finally{reader.releaseLock();}
 onProgress?.(100);return new Blob(chunks,{type:response.headers.get('Content-Type')||'image/png'});
}
