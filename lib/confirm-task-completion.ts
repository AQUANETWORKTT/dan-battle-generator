'use client';
import {openCenteredDialog} from './centered-dialog';
export function confirmTaskCompletion():Promise<boolean>{
 return new Promise(resolve=>{
  const dialog=document.createElement('dialog');dialog.setAttribute('aria-label','Confirm task completion');dialog.style.cssText='background:#17150e;color:white;border:1px solid #dcc06a;border-radius:18px;padding:24px;max-width:90vw';
  const text=document.createElement('p');text.textContent='Has this task been completed?';text.style.cssText='font-size:20px;font-weight:700;margin:0 0 22px';dialog.append(text);
  let done=false;const finish=(answer:boolean)=>{if(done)return;done=true;dialog.close();dialog.remove();resolve(answer);};
  for(const [label,answer] of [['No',false],['Yes',true]] as const){const button=document.createElement('button');button.textContent=label;button.style.cssText='padding:12px 28px;margin-right:12px;border-radius:9px;cursor:pointer;'+(answer?'background:#f4d447;color:#111':'background:#353329;color:white');button.onclick=()=>finish(answer);dialog.append(button);}
  dialog.addEventListener('cancel',event=>{event.preventDefault();finish(false);});dialog.addEventListener('close',()=>{if(!done)finish(false);});document.body.append(dialog);openCenteredDialog(dialog);(dialog.querySelector('button') as HTMLButtonElement).focus();
 });
}
