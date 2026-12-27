/* Actual contextual native-widget motions. CSS state selectors or bounded
 * WAAPI after existing native widget events; never replaces widget behavior. */
const rows=[
 [50,'Tooltip micro pop',['tooltip'],'Actual visible native tooltip hint scales into view.'],
 [156,'Dual-image crossfade',['hover-image-swap'],'Actual indexed alternate photo crossfade on existing hover/focus or native toggle.'],
 [196,'Disclosure chevron rotate',['accordion','menu-disclosure','popover','read-more'],'Real details open state rotates a rendered chevron.'],
 [280,'Accordion grid expand',['accordion'],'Native details-content grid row expansion and collapse when supported.'],
 [281,'Tab content cross-slide',['tabs'],'Actual selected panel changes, outgoing inert text snapshot and incoming panel animate.'],
 [282,'Tab shared pill glide',['tabs'],'A real measured highlight moves behind the actual selected tab button.'],
 [283,'Filter gallery FLIP',['image-gallery'],'Surviving real gallery figures animate their measured layout deltas after filtering.'],
 [284,'Modal pop and backdrop fade',['local-dialog'],'Actual modal open and backdrop fade.'],
 [285,'Drawer edge slide',['local-dialog'],'Actual right-edge native drawer open.'],
 [286,'Bottom sheet spring rise',['local-dialog'],'Actual bottom sheet opening spring (no swipe-damping claim).'],
 [288,'Menu unfurl',['menu-disclosure'],'Actual menu disclosure opens with scale and opacity.']
];
export const CONTEXT_MOTION_SPECS=Object.freeze(rows.map(([ref,label,types,description])=>Object.freeze({id:'m'+String(ref).padStart(3,'0'),sourceRef:'M'+String(ref).padStart(3,'0'),label,types:Object.freeze(types),description,category:'context',trigger:'context',mode:'context-v6',duration:320,delay:0,iterations:1,repeatable:false,easing:ref===286?'soft-spring':'ease-out',minDuration:100,make:()=>''})));
const table=new Map(CONTEXT_MOTION_SPECS.map(s=>[s.id,s]));
const bound=(v,d,min,max)=>typeof v==='number'&&Number.isFinite(v)?Math.max(min,Math.min(max,v)):d;
const ease={linear:'linear',ease:'ease','ease-in':'ease-in','ease-out':'ease-out','ease-in-out':'ease-in-out',spring:'cubic-bezier(.2,1.35,.45,1)','soft-spring':'cubic-bezier(.22,.8,.26,1)'};
export function contextMotionCanApply(element,preset){const s=table.get(preset?.id||preset);if(!s||!s.types.includes(element?.type))return false;const c=element.content||{};if(s.id==='m283')return c.variant==='filter';if(s.id==='m284')return !c.placement||c.placement==='modal';if(s.id==='m285')return c.placement==='drawer';if(s.id==='m286')return c.placement==='bottom';return true}
export function contextMotionAttributes(element,preset){if(!contextMotionCanApply(element,preset))return{};return{'data-zs-context-motion':preset.id,'data-zs-context-duration':String(bound(preset.duration,320,100,1500)),'data-zs-context-intensity':String(bound(preset.intensity,100,10,200)),'data-zs-context-easing':Object.hasOwn(ease,preset.easing)?preset.easing:'ease-out'}}
export function contextMotionPresetCss(cls,preset){
 if(!/^zs-[a-zA-Z0-9_-]{1,100}$/.test(cls))throw Error('Invalid owner');const s=table.get(preset?.id);if(!s)return '';
 const owner='.'+cls+'-motion[data-zs-context-motion="'+s.id+'"]',active='html:not([data-zs-force-reduce=true]) '+owner,ms=bound(preset.duration,320,100,1500),i=bound(preset.intensity,100,10,200)/100,e=Object.hasOwn(ease,preset.easing)?ease[preset.easing]:'ease-out',name='zs-context-'+cls,media='@media screen and (prefers-reduced-motion:no-preference){';
 const staticSwap='html[data-zs-force-reduce=true] '+owner+' .zs-mw-swap-alt{transition:none!important}';
 if(s.id==='m050')return media+'@keyframes '+name+'{from{scale:'+Math.max(.7,1-.06*i)+';opacity:0}to{scale:1;opacity:1}}'+active+' .zs-lw-tooltip:is(:hover,:focus-within) .zs-lw-hint{transform-origin:top left;animation:'+name+' '+ms+'ms '+e+'}}';
 if(s.id==='m156')return staticSwap+media+active+' .zs-mw-swap-alt{transition:opacity '+ms+'ms '+e+'}}';
 if(s.id==='m196')return media+active+' details>summary{list-style:none}'+active+' details>summary::-webkit-details-marker{display:none}'+active+' details>summary::after{content:"";display:inline-block;width:.45em;height:.45em;border-right:2px solid currentColor;border-bottom:2px solid currentColor;rotate:45deg;margin-inline-start:.8em;transition:rotate '+ms+'ms '+e+'}'+active+' details[open]>summary::after{rotate:225deg}}';
 if(s.id==='m280')return media+'@supports (transition-behavior:allow-discrete) and selector(details::details-content){'+active+' .zs-extra-accordion details::details-content{display:grid;grid-template-rows:0fr;overflow:hidden;transition:grid-template-rows '+ms+'ms '+e+',content-visibility '+ms+'ms allow-discrete}'+active+' .zs-extra-accordion details>p{min-height:0;overflow:hidden}'+active+' .zs-extra-accordion details[open]::details-content{grid-template-rows:1fr}}}';
 if(s.id==='m281')return owner+' .zs-lw-tabs{position:relative}'+owner+' .zs-context-ghost{position:absolute;pointer-events:none;z-index:2;margin:0!important;overflow:hidden}';
 if(s.id==='m282')return 'html[data-zs-force-reduce=true] '+owner+' .zs-context-pill{display:none!important}html[data-zs-force-reduce=true] '+owner+' .zs-lw-tab-list[data-zs-pill-ready=true] [aria-selected=true]{background:#176f78!important}@media(prefers-reduced-motion:reduce){'+owner+' .zs-context-pill{display:none!important}'+owner+' .zs-lw-tab-list[data-zs-pill-ready=true] [aria-selected=true]{background:#176f78!important}}'+owner+' .zs-lw-tab-list[data-zs-pill-ready=true]{position:relative}'+owner+' .zs-context-pill{position:absolute;left:0;top:0;background:#176f78;border-radius:8px;pointer-events:none;z-index:0}'+owner+' .zs-lw-tab-list[data-zs-pill-ready=true] button{position:relative;z-index:1}'+owner+' .zs-lw-tab-list[data-zs-pill-ready=true] [aria-selected=true]{background:transparent;color:#fff}'+media+active+' .zs-context-pill{transition:transform '+ms+'ms '+e+',width '+ms+'ms '+e+',height '+ms+'ms '+e+'}}';
 if(s.id==='m283')return '';
 if(s.id==='m284')return media+'@keyframes '+name+'{from{opacity:0;translate:0 '+(12*i)+'px;scale:'+Math.max(.8,1-.06*i)+'}to{opacity:1;translate:0 0;scale:1}}@keyframes '+name+'-backdrop{from{opacity:0}to{opacity:1}}'+active+' [data-placement=modal] dialog[open]{animation:'+name+' '+ms+'ms '+e+'}'+active+' [data-placement=modal] dialog[open]::backdrop{animation:'+name+'-backdrop '+ms+'ms '+e+'}}';
 if(s.id==='m285')return media+'@keyframes '+name+'{from{translate:100% 0}to{translate:0 0}}'+active+' [data-placement=drawer] dialog[open]{animation:'+name+' '+ms+'ms '+e+'}}';
 if(s.id==='m286')return media+'@keyframes '+name+'{0%{translate:0 100%}65%{translate:0 '+(-8*i)+'px}84%{translate:0 '+(3*i)+'px}100%{translate:0 0}}'+active+' [data-placement=bottom] dialog[open]{animation:'+name+' '+ms+'ms '+e+'}}';
 if(s.id==='m288')return media+'@keyframes '+name+'{from{scale:1 '+Math.max(.65,1-.15*i)+';opacity:0}to{scale:1;opacity:1}}'+active+' .zs-lw-menu[open]>nav{transform-origin:top;animation:'+name+' '+ms+'ms '+e+'}}';
 return '';
}
export function contextMotionRuntime(){return '('+attach.toString()+')();'}
function attach(){
 'use strict';if(document.__zsContextMotion)return;const root=document.documentElement,owners=Array.from(document.querySelectorAll('[data-zs-context-motion]'));if(!owners.length)return;document.__zsContextMotion=true;
 const reduced=window.matchMedia('(prefers-reduced-motion:reduce)'),enabled=(owner=null)=>!reduced.matches&&!document.hidden&&root.getAttribute('data-zs-force-reduce')!=='true'&&!owner?.closest?.('[hidden]'),clean=[],cancelers=[],resync=[];
 const ease={linear:'linear',ease:'ease','ease-in':'ease-in','ease-out':'ease-out','ease-in-out':'ease-in-out',spring:'cubic-bezier(.2,1.35,.45,1)','soft-spring':'cubic-bezier(.22,.8,.26,1)'};
 const all=(r,s)=>Array.from(r.querySelectorAll(s)),animation=(node,frames,options)=>typeof node.animate==='function'?node.animate(frames,options):null;
 for(const owner of owners){
  const kind=owner.dataset.zsContextMotion,ms=Math.max(100,Math.min(1500,Number(owner.dataset.zsContextDuration)||320)),intensity=Math.max(10,Math.min(200,Number(owner.dataset.zsContextIntensity)||100))/100,options={duration:ms,easing:ease[owner.dataset.zsContextEasing]||'ease-out',fill:'none'};
  if(!['m281','m282','m283'].includes(kind))continue;
  if(kind==='m281'){
   const widget=owner.querySelector('.zs-lw-tabs');if(!widget)continue;let ghosts=[],anims=[],generation=0,pending=0;
   const clear=()=>{generation++;if(pending){clearTimeout(pending);pending=0;}for(const a of anims)a?.cancel();anims=[];for(const g of ghosts)g.remove();ghosts=[]};
   const capture=e=>{const b=e.target.closest?.('[role=tab]');if(!b||!widget.contains(b)||!enabled(owner)||typeof b.animate!=='function'||(e.type==='keydown'&&!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(e.key)))return;
    const old=widget.querySelector('.zs-lw-tab-panel:not([hidden])');if(!old)return;clear();const ticket=generation,box=old.getBoundingClientRect(),host=widget.getBoundingClientRect(),prior=all(widget,'[role=tab]').indexOf(widget.querySelector('[aria-selected=true]'));
    pending=setTimeout(()=>{pending=0;if(ticket!==generation||!enabled(owner))return;const next=widget.querySelector('.zs-lw-tab-panel:not([hidden])');if(!next||next===old||box.width<=0||box.height<=0)return;const idx=all(widget,'[role=tab]').indexOf(widget.querySelector('[aria-selected=true]')),sign=idx>=prior?1:-1,distance=28*intensity;
     const ghost=old.cloneNode(true);ghost.removeAttribute('hidden');ghost.removeAttribute('id');ghost.removeAttribute('role');ghost.removeAttribute('aria-labelledby');ghost.setAttribute('aria-hidden','true');ghost.setAttribute('inert','');for(const child of all(ghost,'[id]'))child.removeAttribute('id');ghost.classList.add('zs-context-ghost');Object.assign(ghost.style,{left:(box.left-host.left+widget.scrollLeft-widget.clientLeft)+'px',top:(box.top-host.top+widget.scrollTop-widget.clientTop)+'px',width:box.width+'px',height:box.height+'px'});widget.append(ghost);ghosts.push(ghost);
     anims=[animation(ghost,[{transform:'translateX(0px)',opacity:1},{transform:'translateX('+(-sign*distance)+'px)',opacity:0}],options),animation(next,[{transform:'translateX('+(sign*distance)+'px)',opacity:0},{transform:'translateX(0px)',opacity:1}],options)];Promise.allSettled(anims.filter(Boolean).map(a=>a.finished)).then(()=>{if(ticket===generation)clear()});
    });
   };
   widget.addEventListener('click',capture,true);widget.addEventListener('keydown',capture,true);clean.push(()=>{widget.removeEventListener('click',capture,true);widget.removeEventListener('keydown',capture,true);clear()});cancelers.push(clear);
  }
  if(kind==='m282'){
   const list=owner.querySelector('.zs-lw-tab-list');if(!list)continue;const pill=document.createElement('span');pill.className='zs-context-pill';pill.setAttribute('aria-hidden','true');let initialized=false;
   const hide=()=>{list.removeAttribute('data-zs-pill-ready');pill.remove();initialized=false};
   const update=()=>{if(!enabled(owner)){hide();return}const button=list.querySelector('[aria-selected=true]');if(!button||list.hidden)return;const b=button.getBoundingClientRect(),r=list.getBoundingClientRect();if(b.width<=0||b.height<=0){hide();return}if(!pill.isConnected)list.prepend(pill);const geometry={width:b.width+'px',height:b.height+'px',transform:'translate('+(b.left-r.left+list.scrollLeft-list.clientLeft)+'px,'+(b.top-r.top+list.scrollTop-list.clientTop)+'px)'};if(!initialized){pill.style.transition='none';Object.assign(pill.style,geometry);pill.getBoundingClientRect();pill.style.removeProperty('transition');initialized=true}else Object.assign(pill.style,geometry);list.setAttribute('data-zs-pill-ready','true')};
   if(typeof window.MutationObserver==='function'){const mutation=new window.MutationObserver(update);for(const button of all(list,'button'))mutation.observe(button,{attributes:true,attributeFilter:['aria-selected']});clean.push(()=>mutation.disconnect())}
   if(typeof window.ResizeObserver==='function'){const resize=new window.ResizeObserver(update);resize.observe(list);for(const b of all(list,'button'))resize.observe(b);clean.push(()=>resize.disconnect())}window.addEventListener('resize',update);clean.push(()=>{window.removeEventListener('resize',update);hide()});cancelers.push(hide);resync.push(update);update();
  }
  if(kind==='m283'){
   const widget=owner.querySelector('[data-mw-type=image-gallery][data-variant=filter]');if(!widget)continue;let anims=[],generation=0,pending=0;const clear=()=>{generation++;if(pending){clearTimeout(pending);pending=0;}for(const a of anims)a?.cancel();anims=[]};
   const capture=e=>{if(!e.target.closest?.('[data-mw-action=filter]')||!enabled(owner))return;clear();const ticket=generation,figures=all(widget,'.zs-mw-gallery figure'),old=new Map(figures.filter(f=>!f.hidden).map(f=>[f,f.getBoundingClientRect()]));pending=setTimeout(()=>{pending=0;if(ticket!==generation||!enabled(owner))return;for(const f of figures){if(f.hidden)continue;const prior=old.get(f),next=f.getBoundingClientRect();if(!prior){anims.push(animation(f,[{opacity:0,scale:Math.max(.85,1-.05*intensity)},{opacity:1,scale:1}],options));continue}const dx=prior.left-next.left,dy=prior.top-next.top;if(Math.abs(dx)+Math.abs(dy)>.5)anims.push(animation(f,[{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'translate(0px,0px)'}],options))}Promise.allSettled(anims.filter(Boolean).map(a=>a.finished)).then(()=>{if(ticket===generation)clear()})})};
   widget.addEventListener('click',capture,true);clean.push(()=>{widget.removeEventListener('click',capture,true);clear()});cancelers.push(clear);
  }
 }
 const change=()=>{if(!enabled()){for(const cancel of cancelers)cancel()}else for(const update of resync)update()};
 const pageChange=()=>{for(const cancel of cancelers)cancel();if(enabled())for(const update of resync)update()};
 if(typeof window.MutationObserver==='function'){const preference=new window.MutationObserver(change);preference.observe(root,{attributes:true,attributeFilter:['data-zs-force-reduce']});clean.push(()=>preference.disconnect());const pages=new Set(owners.map(o=>o.closest?.('main')).filter(Boolean));if(pages.size){const observer=new window.MutationObserver(pageChange);for(const page of pages)observer.observe(page,{attributes:true,attributeFilter:['hidden']});clean.push(()=>observer.disconnect())}}
 document.addEventListener('visibilitychange',change);reduced.addEventListener?.('change',change);
 const hide=e=>{for(const cancel of cancelers)cancel();if(e.persisted)return;for(const dispose of clean)dispose();document.removeEventListener('visibilitychange',change);reduced.removeEventListener?.('change',change);window.removeEventListener('pagehide',hide);window.removeEventListener('pageshow',change)};window.addEventListener('pagehide',hide);window.addEventListener('pageshow',change);
}


