/* S069: opt-in, local viewport-triggered entrance. Never hides content before JS. */
export const VIEWPORT_ENTRANCE_SETTING=Object.freeze({id:'S069',label:'Entrance viewport offset',description:'Trigger newly viewed entrance animations once at a configurable viewport offset. Other motion types are unchanged. Unsupported browsers and reduced motion show static content.',status:'available',controls:[
 {key:'enabled',label:'Enable',type:'checkbox',default:false},
 {key:'offset',label:'Viewport offset (px; positive starts early)',type:'number',default:0,min:-120,max:320,step:10},
 {key:'threshold',label:'Visible fraction (%)',type:'number',default:0,min:0,max:50,step:5}
]});
const finite=(v,d,min,max)=>typeof v==='number'&&Number.isFinite(v)?Math.max(min,Math.min(max,v)):d;
export function viewportEntranceSettings(settings){
 const v=settings?.S069;if(v?.enabled!==true||settings?.S068?.enabled===true)return null;
 return {offset:Math.round(finite(v.offset,0,-120,320)),threshold:finite(v.threshold,0,0,50)/100};
}
export function viewportMotionAttributes(motion,settings){
 return viewportEntranceSettings(settings)&&motion?.category==='entrance'&&motion?.trigger==='load'&&['animation','text-v3'].includes(motion?.mode)?{'data-zs-viewport-enter':'true'}:{};
}
export function viewportEntranceOutput(settings,mode='preview'){
 const config=viewportEntranceSettings(settings);if(!config)return {css:'',script:''};
 return {
  css:'[data-zs-viewport-enter="true"]:not([data-zs-visible-enter="true"]){animation:none!important}',
  script:'('+attachViewportEntrances.toString()+')('+JSON.stringify(config)+');'
 };
}
function attachViewportEntrances(config){
 'use strict';
 if(document.__zsViewportEntrance)return;document.__zsViewportEntrance=true;
 const selector='[data-zs-viewport-enter="true"]',elements=Array.from(document.querySelectorAll(selector));
 if(!elements.length||typeof window.IntersectionObserver!=='function')return;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 if(reduced.matches)return;
 // A forced-reduced site never registers; an OS preference change cancels
 // pending and running entrances without replay even if it changes back.
 const force=document.documentElement.getAttribute('data-zs-force-reduce')==='true';
 if(force)return;
 const pending=new Set(elements);
 const observer=new window.IntersectionObserver(entries=>{
  if(reduced.matches)return;
  for(const entry of entries){
   if(!pending.has(entry.target)||!entry.isIntersecting||entry.intersectionRatio<config.threshold)continue;
   // Preview holds other real pages with hidden; allow IO to re-evaluate
   // them naturally when the existing router reveals that page.
   if(entry.target.closest('[hidden]'))continue;
   pending.delete(entry.target);observer.unobserve(entry.target);
   entry.target.setAttribute('data-zs-visible-enter','true');
  }
 },{root:null,rootMargin:config.offset+'px 0px '+config.offset+'px 0px',threshold:config.threshold});
 for(const node of pending)observer.observe(node);
 function stop(){observer.disconnect();pending.clear();for(const node of elements)node.removeAttribute('data-zs-visible-enter');reduced.removeEventListener?.('change',onReduce);window.removeEventListener('pagehide',onPageHide)}
 function onReduce(event){if(event.matches)stop()}
 function onPageHide(event){if(!event.persisted)stop()} // preserve bfcache state
 reduced.addEventListener?.('change',onReduce);
 window.addEventListener('pagehide',onPageHide);
}
