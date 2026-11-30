export type PosterPhotoFrame={imageUrl:string;scale:number;offsetX:number;offsetY:number};
export function photoFrameBounds(element:{x:number;y:number;width:number;height:number},frame:PosterPhotoFrame){
 const scale=Number.isFinite(frame.scale)?Math.max(10,Math.min(300,frame.scale))/100:1;
 const width=element.width*scale,height=element.height*scale;
 return {left:element.x+(element.width-width)/2+(Number(frame.offsetX)||0),top:element.y+(element.height-height)/2+(Number(frame.offsetY)||0),width,height};
}
