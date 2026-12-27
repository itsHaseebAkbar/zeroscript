/* Bounded delegated fine-pointer visual effects. No pointer capture,
 * no interception of actions, and no persistent animation loop. */
import {expansionSettings} from './effects-expansion.js';
const n=(key,label,min,max,step,defaultValue)=>({key,label,type:'number',min,max,step,default:defaultValue});
const c=(key,label,defaultValue)=>({key,label,type:'color',default:defaultValue});
const p=(id,label,description,types,controls,sourceIds,kind)=>Object.freeze({id,label,description,types,controls,sourceIds,kind,buildStyle:()=>({}),style:Object.freeze({})});
const surface=['shape','card','container','button','callout','feature-card','pricing-card'];
export const POINTER_EFFECT_PRESETS=Object.freeze([
 p('pointer-spotlight','Pointer spotlight','Actual radial light pool follows the fine pointer inside selected surface.',surface,[c('color','Light','#2ec4b6'),n('radius','Radius',30,240,5,120),n('opacity','Opacity',.05,.8,.05,.3)],['E086','E280'],'spotlight'),
 p('pointer-border','Pointer border spotlight','Actual moving radial illumination restricted to a masked border ring.',surface,[c('color','Light','#2ec4b6'),n('radius','Radius',30,240,5,100),n('width','Ring width',1,6,1,2),n('opacity','Opacity',.1,1,.05,.75)],['E279'],'border'),
 p('pointer-tilt','Pointer perspective tilt','Actual perspective rotation based on pointer position, with optional opposing specular glare.',surface,[n('angle','Tilt angle',2,16,1,8),n('perspective','Perspective (px)',250,1200,25,650),c('glareColor','Glare color','#ffffff'),n('glare','Glare opacity',0,.65,.05,.25),n('radius','Glare radius',40,240,5,110)],['E281','E282'],'tilt'),
 p('pointer-magnetic','Magnetic action','Actual subtle action translation when a mouse enters a bounded nearby zone; keyboard focus resets movement.',['button','link'],[n('radius','Nearby radius',8,80,1,28),n('distance','Maximum movement',2,12,1,7)],['E305'],'magnetic'),
 p('pointer-image-pan','Pointer image parallax','Actual image shifts opposite the pointer inside its fixed clipped wrapper.',['image'],[n('distance','Shift (px)',2,20,1,8),n('zoom','Additional zoom (%)',4,25,1,12)],['E267'],'pan'),
 p('pointer-crosshair','Pointer crosshair','Actual faint horizontal/vertical coordinate lines track pointer inside selected surface.',surface,[c('color','Line','#2ec4b6'),n('opacity','Opacity',.05,.65,.05,.25),n('width','Line width',1,3,1,1)],['E422'],'crosshair'),
 p('pointer-hue-pool','Pointer hue pool','Actual radial pool hue changes with horizontal pointer position.',surface,[n('radius','Radius',35,240,5,120),n('opacity','Opacity',.05,.65,.05,.25),n('saturation','Saturation (%)',30,100,5,80)],['E425'],'hue')
]);
export const POINTER_SOURCE_ROUTES=Object.freeze({E086:{presetId:'pointer-spotlight',settings:{opacity:.18,radius:180}},E280:{presetId:'pointer-spotlight',settings:{opacity:.32,radius:100}},E279:{presetId:'pointer-border',settings:{}},E281:{presetId:'pointer-tilt',settings:{glare:0}},E282:{presetId:'pointer-tilt',settings:{glare:.35}},E305:{presetId:'pointer-magnetic',settings:{}},E267:{presetId:'pointer-image-pan',settings:{}},E422:{presetId:'pointer-crosshair',settings:{}},E425:{presetId:'pointer-hue-pool',settings:{}}});
const kinds=new Set(POINTER_EFFECT_PRESETS.map(p=>p.kind));
const rgba=(hex,a)=>'rgba('+[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)).join(',')+','+a+')';
/** Called only on actual generated visitor content/its wrapper. */
export function applyPointerEffectElement(node,preset,settings={},wrapper){
 if(!node?.setAttribute||!POINTER_EFFECT_PRESETS.includes(preset)||!kinds.has(preset.kind))return false;
 const s=expansionSettings(preset,settings),k=preset.kind;if(k==='pan'&&!wrapper?.setAttribute)return false;
 node.setAttribute('data-zs-pointer-effect',k);
 const prop=(key,value)=>node.style?.setProperty('--zs-ptr-'+key,String(value));
 if(k==='spotlight'||k==='border'||k==='crosshair'){prop('color',rgba(s.color,s.opacity));if(s.radius)prop('radius',s.radius+'px');if(s.width)prop('width',s.width+'px');}
 if(k==='tilt'){node.setAttribute('data-zs-pointer-angle',String(s.angle));prop('perspective',s.perspective+'px');prop('glare',rgba(s.glareColor,s.glare));prop('radius',s.radius+'px');}
 if(k==='magnetic'){node.setAttribute('data-zs-pointer-radius',String(s.radius));node.setAttribute('data-zs-pointer-distance',String(s.distance));}
 if(k==='pan'){wrapper.setAttribute('data-zs-pointer-clip','');node.setAttribute('data-zs-pointer-distance',String(s.distance));prop('zoom',1+s.zoom/100);}
 if(k==='hue'){prop('radius',s.radius+'px');prop('alpha',s.opacity);prop('saturation',s.saturation+'%');}
 return true;
}
const CSS=`
[data-zs-pointer-effect]{--zs-ptr-x:50%;--zs-ptr-y:50%;--zs-ptr-tx:0px;--zs-ptr-ty:0px;--zs-ptr-rx:0deg;--zs-ptr-ry:0deg;--zs-ptr-hue:170;position:relative}
[data-zs-pointer-effect="spotlight"]::after,[data-zs-pointer-effect="hue"]::after,[data-zs-pointer-effect="border"]::after,[data-zs-pointer-effect="crosshair"]::after,[data-zs-pointer-effect="tilt"]::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:0;transition:opacity 140ms ease;z-index:1}
[data-zs-pointer-effect="spotlight"]::after{background:radial-gradient(circle var(--zs-ptr-radius) at var(--zs-ptr-x) var(--zs-ptr-y),var(--zs-ptr-color),transparent)}
[data-zs-pointer-effect="hue"]::after{background:radial-gradient(circle var(--zs-ptr-radius) at var(--zs-ptr-x) var(--zs-ptr-y),hsl(var(--zs-ptr-hue) var(--zs-ptr-saturation) 54% / var(--zs-ptr-alpha)),transparent)}
@supports(mask-composite:exclude){[data-zs-pointer-effect="border"]::after{padding:var(--zs-ptr-width);background:radial-gradient(circle var(--zs-ptr-radius) at var(--zs-ptr-x) var(--zs-ptr-y),var(--zs-ptr-color),transparent);mask:linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0);mask-composite:exclude}}
[data-zs-pointer-effect="crosshair"]::after{background:linear-gradient(var(--zs-ptr-color),var(--zs-ptr-color)) var(--zs-ptr-x) 0 / var(--zs-ptr-width) 100% no-repeat,linear-gradient(var(--zs-ptr-color),var(--zs-ptr-color)) 0 var(--zs-ptr-y) / 100% var(--zs-ptr-width) no-repeat}
[data-zs-pointer-effect="tilt"]::after{background:radial-gradient(circle var(--zs-ptr-radius) at calc(100% - var(--zs-ptr-x)) calc(100% - var(--zs-ptr-y)),var(--zs-ptr-glare),transparent)}
[data-zs-pointer-effect="tilt"]{transform:perspective(var(--zs-ptr-perspective)) rotateX(var(--zs-ptr-rx)) rotateY(var(--zs-ptr-ry));transition:transform 140ms ease;transform-origin:center}
[data-zs-pointer-effect="magnetic"]{translate:var(--zs-ptr-tx) var(--zs-ptr-ty);transition:translate 100ms ease}
[data-zs-pointer-clip]{overflow:hidden}
[data-zs-pointer-effect="pan"]{transform:translate(var(--zs-ptr-tx),var(--zs-ptr-ty)) scale(1);transition:transform 150ms ease}
[data-zs-pointer-effect="pan"][data-zs-pointer-active]{transform:translate(var(--zs-ptr-tx),var(--zs-ptr-ty)) scale(var(--zs-ptr-zoom-active,var(--zs-ptr-zoom)))}
[data-zs-pointer-effect][data-zs-pointer-active]::after{opacity:1}
[data-zs-pointer-effect="magnetic"]:focus-visible{translate:none!important}
@media(prefers-reduced-motion:reduce),(hover:none),(pointer:coarse){[data-zs-pointer-effect]{transform:none!important;translate:none!important;transition:none!important}[data-zs-pointer-effect]::after{opacity:0!important;transition:none!important}}
html[data-zs-force-reduce="true"] [data-zs-pointer-effect]{transform:none!important;translate:none!important;transition:none!important}
html[data-zs-force-reduce="true"] [data-zs-pointer-effect]::after{opacity:0!important;transition:none!important}
`;
const RUNTIME=`(() => {
  "use strict";
  const doc=document,win=window,root=doc.documentElement;
  if(root.dataset.zsPointerEffectsBound)return;
  root.dataset.zsPointerEffectsBound="true";
  const fine=matchMedia("(hover:hover) and (pointer:fine)"),reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const allowed=()=>fine.matches&&!reduced.matches&&root.dataset.zsForceReduce!=="true";
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),finite=(v,f)=>Number.isFinite(Number(v))?Number(v):f;
  const nodes=new Set(),magnetic=[...doc.querySelectorAll('[data-zs-pointer-effect="magnetic"]')],visibleMagnetic=new Set(magnetic);let magneticObserver=null;if(typeof IntersectionObserver==="function"){magneticObserver=new IntersectionObserver(entries=>{for(const item of entries){if(item.isIntersecting)visibleMagnetic.add(item.target);else visibleMagnetic.delete(item.target);}},{rootMargin:"80px"});for(const el of magnetic)magneticObserver.observe(el);}
  let active=null,magnet=null,raf=0,last=null;
  const set=(el,k,v)=>el.style.setProperty("--zs-ptr-"+k,v);
  function reset(el){if(!el)return;el.removeAttribute("data-zs-pointer-active");for(const k of ["x","y","tx","ty","rx","ry","hue","zoom-active"])el.style.removeProperty("--zs-ptr-"+k);nodes.delete(el);}
  function stop(){if(raf)cancelAnimationFrame(raf);raf=0;last=null;for(const el of [...nodes])reset(el);active=null;magnet=null;}
  function point(el,x,y){const box=el.parentElement?.getBoundingClientRect()||el.getBoundingClientRect();if(box.width<=0||box.height<=0)return null;return {box,nx:clamp((x-box.left)/box.width,0,1),ny:clamp((y-box.top)/box.height,0,1)};}
  function update(el,p){const k=el.dataset.zsPointerEffect;nodes.add(el);el.setAttribute("data-zs-pointer-active","");set(el,"x",(p.nx*100).toFixed(2)+"%");set(el,"y",(p.ny*100).toFixed(2)+"%");
    if(k==="tilt"){const a=clamp(finite(el.dataset.zsPointerAngle,8),2,16);set(el,"rx",((.5-p.ny)*2*a).toFixed(2)+"deg");set(el,"ry",((p.nx-.5)*2*a).toFixed(2)+"deg");}
    if(k==="pan"){const minSize=Math.min(p.box.width,p.box.height),d=Math.min(clamp(finite(el.dataset.zsPointerDistance,8),2,20),minSize*.1),zoom=Math.max(finite(el.style.getPropertyValue("--zs-ptr-zoom"),1.12),1+2*d/minSize);set(el,"tx",((.5-p.nx)*2*d).toFixed(2)+"px");set(el,"ty",((.5-p.ny)*2*d).toFixed(2)+"px");set(el,"zoom-active",zoom.toFixed(3));}
    if(k==="hue")set(el,"hue",String(Math.round(20+p.nx*320)));
  }
  function frame(){raf=0;const e=last;if(!e||!allowed()){stop();return;}
    const hit=doc.elementFromPoint(e.x,e.y)?.closest?.("[data-zs-pointer-effect]");
    const chosen=hit&&hit.dataset.zsPointerEffect!=="magnetic"?hit:null;
    if(active!==chosen){reset(active);active=chosen;}if(active){const p=point(active,e.x,e.y);if(p)update(active,p);}
    let nearest=null,best=Infinity,rect=null;
    for(const el of visibleMagnetic){if(!el.isConnected||el.closest("[hidden]")||el.contains(doc.activeElement))continue;const b=el.parentElement?.getBoundingClientRect()||el.getBoundingClientRect();if(b.width<=0||b.height<=0)continue;const radius=clamp(finite(el.dataset.zsPointerRadius,28),8,80);const dx=Math.max(b.left-e.x,0,e.x-b.right),dy=Math.max(b.top-e.y,0,e.y-b.bottom),distance=Math.hypot(dx,dy);if(distance<=radius&&distance<best){nearest=el;best=distance;rect=b;}}
    if(magnet!==nearest){reset(magnet);magnet=nearest;}if(magnet&&rect){const d=clamp(finite(magnet.dataset.zsPointerDistance,7),2,12),radius=clamp(finite(magnet.dataset.zsPointerRadius,28),8,80),x=e.x-(rect.left+rect.width/2),y=e.y-(rect.top+rect.height/2),strength=1-clamp(best/radius,0,1);nodes.add(magnet);magnet.setAttribute("data-zs-pointer-active","");set(magnet,"tx",(clamp(x/Math.max(rect.width/2,1),-1,1)*d*strength).toFixed(2)+"px");set(magnet,"ty",(clamp(y/Math.max(rect.height/2,1),-1,1)*d*strength).toFixed(2)+"px");}
  }
  function move(e){if(e.pointerType!=="mouse"||!allowed()){stop();return;}last={x:e.clientX,y:e.clientY};if(!raf)raf=requestAnimationFrame(frame);}
  doc.addEventListener("pointermove",move,{passive:true});
  const visibility=()=>{if(doc.hidden)stop();};
  const focus=e=>{const hit=e.target.closest?.('[data-zs-pointer-effect="magnetic"]');if(hit){reset(hit);if(magnet===hit)magnet=null;}};
  doc.addEventListener("pointerleave",stop);win.addEventListener("blur",stop);doc.addEventListener("visibilitychange",visibility);doc.addEventListener("focusin",focus);
  const preference=()=>{if(!allowed())stop();};fine.addEventListener?.("change",preference);reduced.addEventListener?.("change",preference);
  function teardown(e){stop();if(e.persisted)return;magneticObserver?.disconnect();doc.removeEventListener("pointermove",move);doc.removeEventListener("pointerleave",stop);win.removeEventListener("blur",stop);doc.removeEventListener("visibilitychange",visibility);doc.removeEventListener("focusin",focus);fine.removeEventListener?.("change",preference);reduced.removeEventListener?.("change",preference);win.removeEventListener("pagehide",teardown);delete root.dataset.zsPointerEffectsBound;}
  win.addEventListener("pagehide",teardown);
})();`;
export function pointerEffectOutput(){return {css:CSS,script:RUNTIME};}
