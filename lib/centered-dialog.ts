"use client";
// Position in the visible viewport, including Android browser bars, zoom and
// keyboard changes. Explicit coordinates avoid reset CSS removing UA margins.
export function openCenteredDialog(dialog:HTMLDialogElement){
 const viewport=window.visualViewport;
 const position=()=>{const width=viewport?.width||window.innerWidth,height=viewport?.height||window.innerHeight,left=viewport?.offsetLeft||0,top=viewport?.offsetTop||0;
  Object.assign(dialog.style,{position:'fixed',inset:'auto',left:`${left+width/2}px`,top:`${top+height/2}px`,right:'auto',bottom:'auto',margin:'0',transform:'translate(-50%, -50%)',boxSizing:'border-box',maxWidth:`${Math.max(0,width-28)}px`,maxHeight:`${Math.max(0,height-28)}px`,overflow:'auto'});
 };
 const cleanup=()=>{window.removeEventListener('resize',position);viewport?.removeEventListener('resize',position);viewport?.removeEventListener('scroll',position);dialog.removeEventListener('close',cleanup);};
 position();if(!dialog.open)dialog.showModal();position();
 window.addEventListener('resize',position);viewport?.addEventListener('resize',position);viewport?.addEventListener('scroll',position);dialog.addEventListener('close',cleanup,{once:true});
 return cleanup;
}
