export type TwoVTwoPlayers={home1:string;home2:string;away1:string;away2:string;image1:string;image2:string;image3:string;image4:string};
export type TwoVTwoImage='image1'|'image2'|'image3'|'image4';
const slots=[['home1','image1'],['home2','image2'],['away1','image3'],['away2','image4']] as const;
const identity=(name:string)=>name.trim().replace(/^@/,'').toLowerCase();
export function swapTwoVTwo<T extends TwoVTwoPlayers>(current:T,mode:'opponents'|'sides'):T{
 const order=mode==='opponents'?[1,0,3,2]:[2,3,0,1],next={...current};
 slots.forEach(([name,image],index)=>{const [sourceName,sourceImage]=slots[order[index]];next[name]=current[sourceName];next[image]=current[sourceImage];});return next;
}
// A delayed photo follows its creator across swaps. It may not replace a photo
// uploaded or refreshed after this request started, or attach to a different name.
export function applyTwoVTwoPhoto<T extends TwoVTwoPlayers>(current:T,field:TwoVTwoImage,username:string,expectedImage:string,image:string):T{
 const key=identity(username),matching=slots.filter(([name])=>identity(current[name])===key);
 const target=key?(matching.length===1?matching[0]:matching.find(([,slot])=>slot===field)):slots.find(([name,slot])=>slot===field&&!current[name]);
 if(!target||current[target[1]]!==expectedImage)return current;
 return {...current,[target[1]]:image};
}
export function twoVTwoPhotoRequests(){
 let serial=0,generation=0;const latest=new Map<string,number>();
 return {begin(username:string){const key=identity(username),request=++serial;latest.set(key,request);return {key,request,generation};},current(token:{key:string;request:number;generation:number}){return token.generation===generation&&latest.get(token.key)===token.request;},reset(){generation++;latest.clear();}};
}
