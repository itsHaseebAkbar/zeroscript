/* Fine-pointer tracked effects. Stable geometry owner receives native pointer
 * events; visual wrapper owns bounded transforms/overlays. Static fallback. */
const specs=[[159,'Tracked spotlight border','card'],[163,'Tracked 3D tilt','visual'],[184,'Magnetic button pull','action'],[233,'Tracked flashlight mask','visual'],[240,'Tilt reflection glare','visual']];
export const POINTER_MOTION_SPECS=Object.freeze(specs.map(([ref,label,target])=>Object.freeze({id:'m'+String(ref).padStart(3,'0'),sourceRef:'M'+String(ref).padStart(3,'0'),label,target,description:'Actual fine-pointer local tracking with bounded visual response; reset on leave, blur or reduced motion.',category:'pointer',trigger:'pointer',mode:'pointer-v5',duration:180,delay:0,iterations:1,repeatable:false,easing:'ease-out',minDuration:100,make:()=>''})));
const by=new Map(POINTER_MOTION_SPECS.map(x=>[x.id,x]));
export function pointerMotionAttributes(preset){return by.has(preset?.id)?{'data-zs-pointer-motion':preset.id}:{}}
export function pointerMotionPresetCss(cls,preset){
 if(!/^zs-[a-zA-Z0-9_-]{1,100}$/.test(cls))throw Error('Invalid motion owner');const m=by.get(preset?.id);if(!m)return '';
 const intensity=Math.max(10,Math.min(200,typeof preset.intensity==='number'&&Number.isFinite(preset.intensity)?preset.intensity:100))/100,duration=Math.max(100,Math.min(600,typeof preset.duration==='number'&&Number.isFinite(preset.duration)?preset.duration:180));
 const p='html[data-zs-pointer-ready="true"]:not([data-zs-force-reduce=true]) ',owner=p+'.'+cls+'-motion[data-zs-pointer-motion="'+m.id+'"]',active=owner+'[data-zs-pointer-active="true"]',media='@media screen and (prefers-reduced-motion:no-preference) and (hover:hover) and (pointer:fine){';
 const lift=owner+'{transition:transform '+duration+'ms ease-out,translate '+duration+'ms ease-out;transform:perspective(850px) rotateX(0deg) rotateY(0deg);translate:0 0}';
 const tilt=active+'{transform:perspective(850px) rotateX(calc(var(--zs-pointer-y,0)*'+(-10*intensity)+'deg)) rotateY(calc(var(--zs-pointer-x,0)*'+(10*intensity)+'deg))}';
 const overlay=active+'::after',surface='content:"";position:absolute;inset:0;pointer-events:none;border-radius:inherit;z-index:2;';
 switch(m.id){
 case'm159':return media+'@supports(mask-composite:exclude){'+overlay+'{'+surface+'padding:2px;background:radial-gradient(circle at var(--zs-pointer-xp,50%) var(--zs-pointer-yp,50%),rgba(46,196,182,.9),transparent '+Math.max(15,45*intensity)+'%);mask:linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0);mask-composite:exclude}}}';
 case'm163':return media+lift+tilt+'}';
 case'm184':return media+lift+active+'{translate:calc(var(--zs-pointer-x,0)*'+(11*intensity)+'px) calc(var(--zs-pointer-y,0)*'+(11*intensity)+'px)}'+'}';
 case'm233':return media+overlay+'{'+surface+'background:radial-gradient(circle at var(--zs-pointer-xp,50%) var(--zs-pointer-yp,50%),transparent '+Math.max(8,22*intensity)+'%,rgba(0,0,0,.48) 83%)}'+'}';
 case'm240':return media+lift+tilt+overlay+'{'+surface+'background:radial-gradient(circle at calc(100% - var(--zs-pointer-xp,50%)) calc(100% - var(--zs-pointer-yp,50%)),rgba(255,255,255,.26),transparent 55%);mix-blend-mode:screen}'+'}';
 default:return '';
 }
}
export function pointerMotionRuntime(){return '('+attach.toString()+')();'}
function attach(){
 'use strict';if(document.__zsPointerMotion)return;
 const root=document.documentElement,targets=Array.from(document.querySelectorAll('[data-zs-pointer-motion]'));if(!targets.length||root.getAttribute('data-zs-force-reduce')==='true')return;
 document.__zsPointerMotion=true;const fine=window.matchMedia('(hover:hover) and (pointer:fine)'),reduced=window.matchMedia('(prefers-reduced-motion:reduce)'),clean=[];
 const enable=()=>fine.matches&&!reduced.matches&&!document.hidden,pending=new Map();let scheduled=0;
 const reset=t=>{pending.delete(t);t.removeAttribute('data-zs-pointer-active');for(const k of ['--zs-pointer-x','--zs-pointer-y','--zs-pointer-xp','--zs-pointer-yp'])t.style.removeProperty(k);if(!pending.size&&scheduled){window.cancelAnimationFrame(scheduled);scheduled=0}};
 const flush=()=>{scheduled=0;if(!enable()){pending.clear();return}for(const [target,{owner,clientX,clientY}] of pending){const r=owner.getBoundingClientRect();if(r.width<=0||r.height<=0)continue;const clamp=v=>Math.max(0,Math.min(1,v)),x=clamp((clientX-r.left)/r.width),y=clamp((clientY-r.top)/r.height);target.style.setProperty('--zs-pointer-x',String(x*2-1));target.style.setProperty('--zs-pointer-y',String(y*2-1));target.style.setProperty('--zs-pointer-xp',String(x*100)+'%');target.style.setProperty('--zs-pointer-yp',String(y*100)+'%');target.setAttribute('data-zs-pointer-active','true')}pending.clear()};
 for(const target of targets){const owner=target.parentElement;if(!owner)continue;const move=e=>{if(!enable()||e.pointerType==='touch'||!Number.isFinite(e.clientX)||!Number.isFinite(e.clientY))return;pending.set(target,{owner,clientX:e.clientX,clientY:e.clientY});if(!scheduled)scheduled=window.requestAnimationFrame(flush)};const end=()=>reset(target);owner.addEventListener('pointermove',move,{passive:true});owner.addEventListener('pointerleave',end);owner.addEventListener('pointercancel',end);clean.push(()=>{owner.removeEventListener('pointermove',move);owner.removeEventListener('pointerleave',end);owner.removeEventListener('pointercancel',end);end()})} const resetAll=()=>{for(const t of targets)reset(t)};const change=()=>{if(!enable())resetAll()};document.addEventListener('visibilitychange',change);window.addEventListener('blur',resetAll);fine.addEventListener?.('change',change);reduced.addEventListener?.('change',change);root.setAttribute('data-zs-pointer-ready','true');
 const pagehide=e=>{resetAll();if(e.persisted)return;for(const dispose of clean)dispose();root.removeAttribute('data-zs-pointer-ready');document.removeEventListener('visibilitychange',change);window.removeEventListener('blur',resetAll);fine.removeEventListener?.('change',change);reduced.removeEventListener?.('change',change);window.removeEventListener('pagehide',pagehide)};window.addEventListener('pagehide',pagehide);
}

