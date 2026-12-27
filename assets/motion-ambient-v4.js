/* Native continuous ambient loops. A real visible visitor control is required
 * to start any indefinite motion; no JavaScript means static content. */
const a=i=>Math.max(.1,Math.min(2,(typeof i==='number'&&Number.isFinite(i)?i:100)/100)),n=v=>String(Math.round(v*1000)/1000),px=v=>n(v)+'px',deg=v=>n(v)+'deg';
const k=rows=>rows.map(([t,o])=>t+'%{'+Object.entries(o).map(([p,v])=>p+':'+v).join(';')+'}').join('');
const s=(ref,label,make,description,opts={})=>Object.freeze({id:'m'+String(ref).padStart(3,'0'),sourceRef:'M'+String(ref).padStart(3,'0'),label,description,category:'ambient',trigger:'ambient',mode:'animation',duration:3000,delay:0,iterations:1,repeatable:false,easing:'ease-in-out',minDuration:1000,make,...opts});
export const AMBIENT_MOTION_SPECS=Object.freeze([
 s(49,'Ken Burns ambient pan',i=>k([[0,{scale:'1.02',translate:'0 0'}],[50,{scale:n(1.02+.12*a(i)),translate:n(-2*a(i))+'% '+n(1.5*a(i))+'%'}],[100,{scale:'1.02',translate:'0 0'}]]),'Clipped image-only slow zoom and pan with continuous return.',{duration:5000,target:'image-inner'}),
 s(251,'Continuous levitation',i=>k([[0,{translate:'0 0'}],[25,{translate:'0 '+px(-12*a(i))}],[75,{translate:'0 '+px(6*a(i))}],[100,{translate:'0 0'}]]),'Continuous gentle vertical float.'),
 s(252,'Continuous double heartbeat',i=>k([[0,{scale:'1'}],[12,{scale:n(1+.13*a(i))}],[24,{scale:'1'}],[36,{scale:n(1+.08*a(i))}],[48,{scale:'1'}],[100,{scale:'1'}]]),'Two pulses followed by a long calm beat.',{duration:2200}),
 s(254,'Continuous opacity breath',i=>k([[0,{opacity:'1'}],[50,{opacity:n(Math.max(.6,1-.2*a(i)))}],[100,{opacity:'1'}]]),'Slow glow fade without flashing.',{duration:4000}),
 s(255,'Continuous ambient spin',i=>k([[0,{rotate:'0deg',scale:'1'}],[50,{rotate:'180deg',scale:n(1+.015*a(i))}],[100,{rotate:'360deg',scale:'1'}]]),'Continuous full turn with slight mid-turn scale; adjustable period.',{duration:5000,easing:'linear'}),
 s(256,'Suspended pendulum',i=>k([[0,{'transform-origin':'center top',rotate:'0deg'}],[25,{'transform-origin':'center top',rotate:deg(-8*a(i))}],[75,{'transform-origin':'center top',rotate:deg(8*a(i))}],[100,{'transform-origin':'center top',rotate:'0deg'}]]),'Continuous top-pivot pendulum arc.'),
 s(259,'Periodic attention wiggle',i=>k([[0,{rotate:'0deg'}],[12,{rotate:deg(-7*a(i))}],[22,{rotate:deg(6*a(i))}],[32,{rotate:deg(-3*a(i))}],[42,{rotate:'0deg'}],[100,{rotate:'0deg'}]]),'A brief wiggle with a longer resting period.',{duration:4200}),
 s(263,'Organic blob shape loop',i=>k([[0,{'border-radius':'50% 45% 43% 48% / 45% 50% 45% 48%'}],[50,{'border-radius':n(50-12*a(i))+'% '+n(45+9*a(i))+'% 48% 42% / 48% '+n(50-10*a(i))+'% 45% 50%'}],[100,{'border-radius':'50% 45% 43% 48% / 45% 50% 45% 48%'}]]),'Clipped visual shape morphs continuously; media or decorative leaf only.',{duration:5000,target:'clipped-leaf'})
]);
const map=new Map(AMBIENT_MOTION_SPECS.map(x=>[x.id,x]));
const easing={linear:'linear',ease:'ease','ease-in':'ease-in','ease-out':'ease-out','ease-in-out':'ease-in-out',spring:'cubic-bezier(.2,1.35,.45,1)','soft-spring':'cubic-bezier(.22,.8,.26,1)'};
export function ambientMotionAttributes(preset){return map.has(preset?.id)?{'data-zs-ambient':'true'}:{}}
export function ambientMotionPresetCss(cls,preset){
 if(!/^zs-[a-zA-Z0-9_-]{1,100}$/.test(cls))throw Error('Invalid motion owner');const m=map.get(preset?.id);if(!m)return '';
 const bounded=(v,d,min,max)=>typeof v==='number'&&Number.isFinite(v)?Math.max(min,Math.min(max,v)):d;
 const duration=bounded(preset.duration,m.duration,1000,5000),delay=bounded(preset.delay,0,0,5000),ease=Object.hasOwn(easing,preset.easing)?easing[preset.easing]:easing[m.easing],name='zs-ambient-'+cls,owner='.'+cls+'-motion[data-zs-ambient="true"]',target=owner+(m.target==='image-inner'?' > img.zs-content':''),prefix='html[data-zs-ambient-ready="true"]:not([data-zs-force-reduce=true]) ';
 const stop='html[data-zs-ambient-paused="true"] '+target+',html[data-zs-ambient-hidden="true"] '+target+',html[data-zs-ambient-ready="true"] '+owner+'[data-zs-ambient-visible="false"]'+(m.target==='image-inner'?' > img.zs-content':'')+'{animation-play-state:paused!important}';
 return '@media screen and (prefers-reduced-motion:no-preference){@keyframes '+name+'{'+m.make(preset.intensity)+'}'+(m.target?prefix+owner+'{overflow:hidden}':'')+prefix+target+'{animation:'+name+' '+duration+'ms '+ease+' '+delay+'ms infinite both}'+stop+'}';
}
export const AMBIENT_UI_CSS='.zs-ambient-control{position:fixed;left:12px;bottom:12px;z-index:2147482998;max-width:calc(100vw - 24px);background:#111827;color:#fff;border:1px solid #fff;border-radius:6px;padding:8px 12px;font:600 13px system-ui;cursor:pointer}.zs-ambient-control[data-slot=top-left]{top:12px;bottom:auto}.zs-ambient-control[data-slot=top-right]{top:12px;left:auto;right:12px;bottom:auto}.zs-ambient-control[data-slot=bottom-right]{left:auto;right:12px}.zs-ambient-control[data-slot=middle-left]{top:50%;bottom:auto;transform:translateY(-50%)}.zs-ambient-control[data-slot=middle-right]{top:50%;bottom:auto;left:auto;right:12px;transform:translateY(-50%)}.zs-ambient-control:focus-visible{outline:3px solid #2ec4b6;outline-offset:3px}.zs-ambient-control[hidden]{display:none!important}@media print,(prefers-reduced-motion:reduce){.zs-ambient-control{display:none!important}}';
export function ambientMotionRuntime(){
 return '('+attachAmbient.toString()+')();';
}
function attachAmbient(){
 'use strict';
 if(document.__zsAmbientAttached)return;
 const root=document.documentElement,targets=Array.from(document.querySelectorAll('[data-zs-ambient="true"]'));
 if(!targets.length)return;
 document.__zsAmbientAttached=true;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)'),button=document.createElement('button');button.type='button';button.className='zs-ambient-control';let paused=false;
 const blockers=()=>Array.from(document.querySelectorAll('.zs-a11y-tools,.zs-site-toast,[data-zs-announcement],[data-zs-privacy],[data-zs-age],dialog,[data-zs-back-to-top],.zs-back-to-top'));
 let blocked=false;
 const position=()=>{if(typeof button.getBoundingClientRect!=='function'||typeof window.innerWidth!=='number')return;
  const visible=blockers().filter(el=>!el.hidden&&(el.tagName!=='DIALOG'||el.open)&&!el.matches?.('.zs-site-toast:not(.is-visible)')).map(el=>el.getBoundingClientRect()).filter(r=>r.width>0&&r.height>0);
  const {width:w,height:h}=button.getBoundingClientRect(),W=window.innerWidth,H=window.innerHeight;const slots=[['bottom-left',12,H-h-12],['top-left',12,12],['top-right',W-w-12,12],['bottom-right',W-w-12,H-h-12],['middle-left',12,(H-h)/2],['middle-right',W-w-12,(H-h)/2]];
  const slot=slots.find(([,x,y])=>x>=0&&y>=0&&x+w<=W&&y+h<=H&&visible.every(r=>x+w+6<=r.left||x>=r.right+6||y+h+6<=r.top||y>=r.bottom+6));
  blocked=!slot;if(slot)button.setAttribute('data-slot',slot[0]);
 };
 const sync=()=>{const forced=root.getAttribute('data-zs-force-reduce')==='true';button.hidden=reduced.matches||forced;button.textContent=paused?'Resume animations':'Pause animations';button.setAttribute('aria-pressed',String(paused));position();button.hidden=reduced.matches||forced||blocked;root.setAttribute('data-zs-ambient-paused',String(paused));root.setAttribute('data-zs-ambient-hidden',String(document.hidden||blocked||forced));};
 button.addEventListener('click',()=>{paused=!paused;sync()});document.body.append(button);sync();
 let observer=null;if(typeof window.IntersectionObserver==='function'){observer=new window.IntersectionObserver(entries=>{for(const e of entries)e.target.setAttribute('data-zs-ambient-visible',String(e.isIntersecting&&e.intersectionRatio>0))});for(const t of targets){t.setAttribute('data-zs-ambient-visible','false');observer.observe(t)}}
 document.addEventListener('visibilitychange',sync);reduced.addEventListener?.('change',sync);window.addEventListener('resize',sync);let watcher=null;if(typeof window.MutationObserver==='function'){watcher=new window.MutationObserver(sync);watcher.observe(root,{attributes:true,attributeFilter:['data-zs-force-reduce']});for(const node of blockers())watcher.observe(node,{attributes:true,attributeFilter:['hidden','open','class','style']})}
 root.setAttribute('data-zs-ambient-ready','true');
 const onPageHide=event=>{if(event.persisted)return;observer?.disconnect();watcher?.disconnect();window.removeEventListener('resize',sync);document.removeEventListener('visibilitychange',sync);reduced.removeEventListener?.('change',sync);root.removeAttribute('data-zs-ambient-ready');button.remove();window.removeEventListener('pagehide',onPageHide)};window.addEventListener('pagehide',onPageHide);
}



