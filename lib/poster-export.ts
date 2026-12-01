import {toBlob} from 'html-to-image';

// Decimal MB leaves room below messaging apps' 16 MB attachment checks.
export const MAX_POSTER_BYTES=12_000_000;

export async function limitPosterPng(blob:Blob):Promise<Blob>{
 if(blob.size<=MAX_POSTER_BYTES)return blob;
 const url=URL.createObjectURL(blob),image=new Image();
 try{
  await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(Error('Could not resize the poster image.'));image.src=url;});
  const canvas=document.createElement('canvas');
  let result=blob,width=image.naturalWidth,height=image.naturalHeight;
  for(let attempt=0;attempt<16;attempt++){
   const ratio=Math.min(.9,Math.sqrt(MAX_POSTER_BYTES/result.size)*.95);
   width=Math.max(1,Math.floor(width*ratio));height=Math.max(1,Math.round(width*image.naturalHeight/image.naturalWidth));
   canvas.width=width;canvas.height=height;
   const context=canvas.getContext('2d');if(!context)throw Error('Poster resizing is unavailable in this browser.');
   context.imageSmoothingEnabled=true;context.imageSmoothingQuality='high';
   context.drawImage(image,0,0,width,height);
   result=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(Error('Could not save the resized poster.')),'image/png'));
   if(result.size<=MAX_POSTER_BYTES)return result;
  }
  throw Error('Could not reduce the poster below 12 MB. Please try again.');
 }finally{URL.revokeObjectURL(url);}
}

export async function exportPosterPng(node:HTMLElement,options?:Parameters<typeof toBlob>[1]){
 const blob=await toBlob(node,options);
 return blob?limitPosterPng(blob):null;
}
