/* A fresh opaque browsing context for each preview; no access to its document. */
import {normalizeViewportWidth} from './workspace-layout.js';
export function createPreviewSession(dialog,{frameId='preview-frame',title='Generated website preview',onWidth=()=>{}}={}){
 if(!dialog?.ownerDocument)throw Error('Preview dialog is unavailable.');
 const doc=dialog.ownerDocument;let active=null,disposed=false,currentWidth=1440;
 const mount=()=>dialog.querySelector('.preview-viewport')||dialog;
 const measured=()=>({requested:currentWidth,actual:typeof active?.clientWidth==='number'&&active.clientWidth>0?active.clientWidth:null});
 const update=()=>{onWidth(measured());const frame=active;doc.defaultView?.requestAnimationFrame?.(()=>{if(frame===active)onWidth(measured());});};
 const removeFrame=()=>{if(active){active.remove();active=null}const placeholder=dialog.querySelector('iframe#'+frameId);if(placeholder)placeholder.remove()};
 const onClose=()=>{if(!dialog.open)removeFrame()};
 dialog.addEventListener('close',onClose);
 function frame(html,width){if(typeof html!=='string'||!html.trim())throw Error('Preview is empty.');const n=normalizeViewportWidth(String(width),280);if(n===null)throw Error('Preview width must be 280-2400 pixels.');removeFrame();const f=doc.createElement('iframe');f.id=frameId;f.title=title;f.setAttribute('sandbox','allow-scripts');f.setAttribute('referrerpolicy','no-referrer');f.style.width=n+'px';f.style.minWidth=n+'px';f.style.maxWidth='none';f.style.flex='none';mount().append(f);active=f;currentWidth=n;return f;}
 function open(html,width){if(disposed||dialog.open)return false;const f=frame(html,width);try{if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');f.srcdoc=html;update();return true}catch(e){if(dialog.open&&typeof dialog.close==='function')dialog.close();removeFrame();throw e}}
 function resize(width){if(disposed||!dialog.open||!active)return false;const n=normalizeViewportWidth(String(width),280);if(n===null)throw Error('Preview width must be 280-2400 pixels.');currentWidth=n;active.style.width=n+'px';active.style.minWidth=n+'px';update();return true;}
 function refresh(html){if(disposed||!dialog.open||!active)return false;try{const f=frame(html,currentWidth);f.srcdoc=html;update();return true}catch(e){removeFrame();throw e}}
 return Object.freeze({open,resize,refresh,measured,close(){if(dialog.open){if(typeof dialog.close==='function')dialog.close();else{dialog.removeAttribute('open');removeFrame()}}else removeFrame()},dispose(){if(disposed)return;disposed=true;dialog.removeEventListener('close',onClose);if(dialog.open&&typeof dialog.close==='function')dialog.close();removeFrame();}});
}
