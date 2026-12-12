'use client';
import {photoFrameBounds,type PosterPhotoFrame} from './poster-photo-frame';

export function PhotoFrameOverlay({element}:{element:{x:number;y:number;width:number;height:number;photoFrame?:PosterPhotoFrame}}){
 if(!element.photoFrame?.imageUrl)return null;
 return <img src={element.photoFrame.imageUrl} crossOrigin="anonymous" alt="" draggable={false} style={{position:'absolute',...photoFrameBounds(element,element.photoFrame),pointerEvents:'none',objectFit:'contain',objectPosition:'center'}}/>;
}
