import {VISITOR_MOTION_SPECS,visitorMotionCanApply,visitorMotionPresetCss} from './motion-visitor-v11.js';
import {LINKED_EVENT_MOTION_SPECS,linkedEventMotionCanApply,linkedEventMotionPresetCss} from './motion-linked-events-v10.js';
import {REVEAL_MOTION_SPECS,revealMotionCanApply,revealMotionPresetCss} from './motion-reveals-v9.js';
import {CONTROL_MOTION_SPECS,controlMotionCanApply,controlMotionPresetCss} from './motion-controls-v8.js';
import {CONTEXT_MOTION_SPECS,contextMotionCanApply,contextMotionPresetCss} from './motion-context-v6.js';
import {EVENT_MOTION_SPECS,eventMotionCanApply,eventMotionPresetCss} from './motion-events-v7.js';
import {TEXT_MOTION_SPECS,textMotionSegments,textMotionPresetCss} from './motion-text-v3.js';
import {AMBIENT_MOTION_SPECS,ambientMotionPresetCss} from './motion-ambient-v4.js';
import {POINTER_MOTION_SPECS,pointerMotionPresetCss} from './motion-pointer-v5.js';
import {MASK_MOTION_SPECS} from './motion-mask-v5.js';
import {EXPANDED_MOTION_SPECS} from './motion-expansion-v2.js';
import {SCROLL_MOTION_SPECS,scrollMotionPresetCss} from './motion-scroll-v2.js';
import {STATE_MOTION_SPECS,stateMotionPresetCss} from './motion-hover-v3.js';
/* Closed ZeroScript motion library. All generated values are bounded numbers or
 * trusted CSS literals. Motion runs on a separate wrapper, never authored geometry
 * or the semantic content's opacity, filter, clip, rotation or layout. */
const freeze=o=>Object.freeze(o);
export const MOTION_EASINGS=freeze({
 linear:'linear',ease:'ease','ease-in':'ease-in','ease-out':'ease-out',
 'ease-in-out':'ease-in-out',spring:'cubic-bezier(.2,1.35,.45,1)',
 'soft-spring':'cubic-bezier(.22,.8,.26,1)'
});
const numeric=(v,fallback)=>typeof v==='number'&&Number.isFinite(v)?v:typeof v==='string'&&/^-?\d+(?:\.\d+)?$/.test(v)&&Number.isFinite(Number(v))?Number(v):fallback;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const bounded=(v,d,a,b)=>Math.round(clamp(numeric(v,d),a,b));
const n=v=>String(Math.round(v*1000)/1000);
const px=v=>n(v)+'px',deg=v=>n(v)+'deg',pct=v=>n(v)+'%';
const trans=(x=0,y=0)=>px(x)+' '+px(y),scale=(x,y=x)=>x===y?n(x):n(x)+' '+n(y);
const frames=rows=>rows.map(([at,props])=>pct(at)+'{'+Object.entries(props).map(([k,v])=>k+':'+v).join(';')+'}').join('');
const a=i=>i/100,fade=i=>n(clamp(1-a(i),0,1));
function spec(id,label,duration,description,category,make,opts={}){
 const {iterations=1,repeatable=false,trigger='load',easing=category==='entrance'?'ease-out':'ease-in-out',minDuration=100,mode='animation',...rest}=opts;
 return freeze({id,label,duration,delay:0,iterations,repeatable,description,category,trigger,easing,minDuration,mode,make,...rest});
}
function transition(id,label,duration,description,property,rest,active){
 return spec(id,label,duration,description,'hover',i=>frames([[0,{[property]:rest}],[100,{[property]:active(i)}]]),{
  trigger:'hover-focus',mode:'transition',easing:'ease-out',minDuration:100,property,rest,active
 });
}
const base=[
 spec('fade-in','Fade in',500,'Page-entry opacity reveal.','entrance',i=>frames([[0,{opacity:fade(i)}],[100,{opacity:'1'}]]),{easing:'ease'}),
 spec('slide-up','Slide up',650,'Content rises into its final position.','entrance',i=>frames([[0,{opacity:fade(i),translate:trans(0,28*a(i))}],[100,{opacity:'1',translate:trans()}]]),{easing:'ease'}),
 spec('slide-left','Slide from left',650,'Content enters from the left.','entrance',i=>frames([[0,{opacity:fade(i),translate:trans(-36*a(i),0)}],[100,{opacity:'1',translate:trans()}]]),{easing:'ease'}),
 spec('zoom-in','Zoom in',600,'Content grows smoothly to its normal size.','entrance',i=>frames([[0,{opacity:fade(i),scale:scale(clamp(1-.18*a(i),.55,1))}],[100,{opacity:'1',scale:'1'}]]),{easing:'ease'}),
 spec('blur-in','Blur to sharp',750,'A soft focus reveal resolves to clarity.','entrance',i=>frames([[0,{opacity:fade(i),filter:'blur('+px(8*a(i))+')'}],[100,{opacity:'1',filter:'blur(0px)'}]]),{easing:'ease'}),
 spec('float','Gentle float',1800,'A finite soft vertical levitation.','attention',i=>frames([[0,{translate:trans()}],[50,{translate:trans(0,-9*a(i))}],[100,{translate:trans()}]]),{iterations:2,repeatable:true,easing:'ease',minDuration:600}),
 spec('pulse','Pulse',1200,'Finite subtle scale emphasis.','attention',i=>frames([[0,{scale:'1'}],[50,{scale:scale(1+.045*a(i))}],[100,{scale:'1'}]]),{iterations:2,repeatable:true,easing:'ease',minDuration:500}),
 spec('swing','Pendulum',900,'Finite side-to-side rotation.','attention',i=>frames([[0,{rotate:'0deg'}],[25,{rotate:deg(3*a(i))}],[75,{rotate:deg(-3*a(i))}],[100,{rotate:'0deg'}]]),{iterations:2,repeatable:true,easing:'ease',minDuration:500})
];
const extra=[
 spec('slide-down','Slide from top',650,'A vertical entrance from above.','entrance',i=>frames([[0,{translate:trans(0,-34*a(i)),opacity:fade(i)}],[100,{translate:trans(),opacity:'1'}]])),
 spec('slide-right','Slide from right',650,'A horizontal entrance from the right.','entrance',i=>frames([[0,{translate:trans(42*a(i),0),opacity:fade(i)}],[100,{translate:trans(),opacity:'1'}]])),
 spec('zoom-out','Zoom out',700,'Oversized content settles to natural size.','entrance',i=>frames([[0,{scale:scale(1+.24*a(i)),opacity:fade(i)}],[100,{scale:'1',opacity:'1'}]])),
 spec('spring-rise','Spring rise',820,'Upward entrance with a small damped overshoot.','entrance',i=>frames([[0,{translate:trans(0,44*a(i)),opacity:fade(i)}],[57,{translate:trans(0,-9*a(i)),opacity:'1'}],[78,{translate:trans(0,3*a(i))}],[100,{translate:trans()}]]),{easing:'soft-spring'}),
 spec('scale-spring','Scale spring',760,'Scale-in entrance that overshoots then settles.','entrance',i=>frames([[0,{scale:scale(clamp(1-.3*a(i),.35,1)),opacity:fade(i)}],[58,{scale:scale(1+.105*a(i)),opacity:'1'}],[79,{scale:scale(1-.035*a(i))}],[100,{scale:'1'}]]),{easing:'soft-spring'}),
 spec('twist-in','Twist in',750,'Rotation and scale settle together.','entrance',i=>frames([[0,{rotate:deg(-23*a(i)),scale:scale(1-.14*a(i)),opacity:fade(i)}],[100,{rotate:'0deg',scale:'1',opacity:'1'}]])),
 spec('flip-x','Flip up',850,'Perspective rotation around a horizontal axis.','entrance',i=>frames([[0,{transform:'perspective(800px) rotateX('+deg(clamp(-68*a(i),-88,0))+')',opacity:fade(i)}],[100,{transform:'perspective(800px) rotateX(0deg)',opacity:'1'}]])),
 spec('flip-y','Flip across',850,'Perspective rotation around a vertical axis.','entrance',i=>frames([[0,{transform:'perspective(800px) rotateY('+deg(clamp(68*a(i),0,88))+')',opacity:fade(i)}],[100,{transform:'perspective(800px) rotateY(0deg)',opacity:'1'}]])),
 spec('masked-up','Masked reveal up',700,'Bottom-to-top clip reveal without shifting the box.','entrance',i=>frames([[0,{'clip-path':'inset('+pct(clamp(100*a(i),0,100))+' 0 0 0)'}],[100,{'clip-path':'inset(0 0 0 0)'}]])),
 spec('masked-left','Masked reveal across',700,'Left-to-right horizontal clip wipe.','entrance',i=>frames([[0,{'clip-path':'inset(0 '+pct(clamp(100*a(i),0,100))+' 0 0)'}],[100,{'clip-path':'inset(0 0 0 0)'}]])),
 spec('iris-open','Iris reveal',850,'Circular clip opens outward from center.','entrance',i=>frames([[0,{'clip-path':'circle('+pct(clamp(60*(1-a(i)),0,60))+' at 50% 50%)'}],[100,{'clip-path':'circle(150% at 50% 50%)'}]])),
 spec('diagonal-wipe','Diagonal wipe',850,'A slanted polygon wipes across the content.','entrance',i=>{const start=clamp(35*(1-a(i)),0,35);return frames([[0,{'clip-path':'polygon(0 0,'+pct(start)+' 0,0 '+pct(start)+',0 0)'}],[100,{'clip-path':'polygon(0 0,100% 0,100% 100%,0 100%)'}]])}),
 spec('blur-rise','Blur and rise',850,'Focus pulls sharp while moving upward.','entrance',i=>frames([[0,{translate:trans(0,24*a(i)),filter:'blur('+px(9*a(i))+')',opacity:fade(i)}],[100,{translate:trans(),filter:'blur(0px)',opacity:'1'}]])),
 spec('skew-reveal','Skew reveal',700,'A slanted entrance straightens into place.','entrance',i=>frames([[0,{transform:'skewX('+deg(clamp(-17*a(i),-34,0))+')',translate:trans(-20*a(i),0),opacity:fade(i)}],[100,{transform:'skewX(0deg)',translate:trans(),opacity:'1'}]])),
 spec('depth-in','Perspective arrival',850,'Perspective depth moves toward the plane.','entrance',i=>frames([[0,{transform:'perspective(900px) translateZ('+px(-180*a(i))+')',opacity:fade(i)}],[100,{transform:'perspective(900px) translateZ(0px)',opacity:'1'}]])),
 spec('bounce','Damped bounce',1000,'A finite upward jump with a smaller rebound.','attention',i=>frames([[0,{translate:trans()}],[22,{translate:trans(0,-32*a(i))}],[44,{translate:trans()}],[63,{translate:trans(0,-11*a(i))}],[82,{translate:trans()}],[100,{translate:trans()}]]),{minDuration:500}),
 spec('shake-x','Horizontal shake',650,'Short decaying horizontal attention oscillation.','attention',i=>frames([[0,{translate:trans()}],[14,{translate:trans(-11*a(i),0)}],[28,{translate:trans(11*a(i),0)}],[42,{translate:trans(-7*a(i),0)}],[56,{translate:trans(7*a(i),0)}],[70,{translate:trans(-3*a(i),0)}],[100,{translate:trans()}]]),{minDuration:400}),
 spec('shake-y','Vertical shake',700,'Short decaying vertical attention oscillation.','attention',i=>frames([[0,{translate:trans()}],[14,{translate:trans(0,-9*a(i))}],[28,{translate:trans(0,9*a(i))}],[42,{translate:trans(0,-6*a(i))}],[56,{translate:trans(0,6*a(i))}],[70,{translate:trans(0,-3*a(i))}],[100,{translate:trans()}]]),{minDuration:400}),
 spec('wobble','Angular wobble',900,'Finite alternating damped tilt with lateral drift.','attention',i=>frames([[0,{rotate:'0deg',translate:trans()}],[18,{rotate:deg(-8*a(i)),translate:trans(-6*a(i),0)}],[36,{rotate:deg(6*a(i)),translate:trans(4*a(i),0)}],[57,{rotate:deg(-3*a(i)),translate:trans(-2*a(i),0)}],[77,{rotate:deg(1.5*a(i)),translate:trans(1*a(i),0)}],[100,{rotate:'0deg',translate:trans()}]]),{minDuration:500}),
 spec('jelly','Elastic jelly',850,'Alternating horizontal stretch and vertical compression.','attention',i=>frames([[0,{scale:'1'}],[21,{scale:scale(1+.19*a(i),1-.12*a(i))}],[41,{scale:scale(1-.1*a(i),1+.15*a(i))}],[61,{scale:scale(1+.065*a(i),1-.05*a(i))}],[79,{scale:scale(1-.025*a(i),1+.04*a(i))}],[100,{scale:'1'}]]),{minDuration:500}),
 spec('heartbeat','Double beat',1100,'Two differently sized pulses within one beat.','attention',i=>frames([[0,{scale:'1'}],[14,{scale:scale(1+.13*a(i))}],[28,{scale:'1'}],[42,{scale:scale(1+.085*a(i))}],[57,{scale:'1'}],[100,{scale:'1'}]]),{iterations:2,repeatable:true,minDuration:700}),
 spec('spin-once','Finishing turn',1050,'A smooth single full turn with subtle mid-turn emphasis.','attention',i=>frames([[0,{rotate:'0deg',scale:'1'}],[50,{rotate:'180deg',scale:scale(1+.06*a(i))}],[100,{rotate:'360deg',scale:'1'}]]),{easing:'linear',minDuration:650}),
 spec('side-drift','Side drift',1800,'Finite gentle horizontal movement and return.','attention',i=>frames([[0,{translate:trans()}],[25,{translate:trans(14*a(i),0)}],[75,{translate:trans(-14*a(i),0)}],[100,{translate:trans()}]]),{iterations:2,repeatable:true,minDuration:750}),
 spec('fade-breathe','Opacity breathing',1800,'A finite gradual opacity wave, never a strobe.','attention',i=>frames([[0,{opacity:'1'}],[50,{opacity:n(clamp(1-.24*a(i),.55,.98))}],[100,{opacity:'1'}]]),{iterations:2,repeatable:true,minDuration:1000}),
 spec('tilt-3d','Perspective sway',1500,'A gentle 3D alternating tilt about the vertical axis.','attention',i=>frames([[0,{transform:'perspective(850px) rotateY(0deg)'}],[25,{transform:'perspective(850px) rotateY('+deg(11*a(i))+')'}],[75,{transform:'perspective(850px) rotateY('+deg(-11*a(i))+')'}],[100,{transform:'perspective(850px) rotateY(0deg)'}]]),{iterations:2,repeatable:true,minDuration:750}),
 transition('hover-lift','Hover lift',260,'Lifts whilst hovered or keyboard focus is within; smoothly returns.','translate','0px 0px',i=>trans(0,-8*a(i))),
 transition('hover-grow','Hover grow',280,'Grows whilst hovered or focused; smoothly returns.','scale','1',i=>scale(1+.065*a(i))),
 transition('hover-shrink','Hover shrink',240,'Subtly shrinks whilst hovered or focused.','scale','1',i=>scale(clamp(1-.055*a(i),.8,1))),
 transition('hover-tilt','Hover tilt',300,'Tilts whilst hovered or focused; smoothly resets.','rotate','0deg',i=>deg(4.5*a(i))),
 transition('hover-brighten','Hover brighten',270,'Brightness increases without overwriting the authored content filter.','filter','brightness(1)',i=>'brightness('+n(1+.24*a(i))+')'),
 spec('hover-nudge','Hover nudge',500,'One forward-and-return nudge on entering hover or focus.','hover',i=>frames([[0,{translate:trans()}],[45,{translate:trans(10*a(i),0)}],[100,{translate:trans()}]]),{trigger:'hover-focus',easing:'ease-out',minDuration:300}),
 spec('hover-pop','Hover pop',530,'One quick spring scale pulse on entering hover or focus.','hover',i=>frames([[0,{scale:'1'}],[37,{scale:scale(1+.12*a(i))}],[67,{scale:scale(1-.025*a(i))}],[100,{scale:'1'}]]),{trigger:'hover-focus',easing:'spring',minDuration:350})
];
const contextSpecs=[...CONTEXT_MOTION_SPECS,...EVENT_MOTION_SPECS,...CONTROL_MOTION_SPECS,...REVEAL_MOTION_SPECS,...LINKED_EVENT_MOTION_SPECS,...VISITOR_MOTION_SPECS],contextIds=new Set(contextSpecs.map(s=>s.id));export function motionCanApply(e,id,page=null){if(page&&['m022','m023'].includes(id)){const children=page.elements.filter(n=>n.parentId===e.id);const eligible=children.filter(n=>!n.hidden&&!n.motion&&!Number(n.rotation||0));if(eligible.length<2||eligible.length>12)return false;}return contextIds.has(id)?(CONTEXT_MOTION_SPECS.some(s=>s.id===id)?contextMotionCanApply(e,id):CONTROL_MOTION_SPECS.some(s=>s.id===id)?controlMotionCanApply(e,id):REVEAL_MOTION_SPECS.some(s=>s.id===id)?revealMotionCanApply(e,id):LINKED_EVENT_MOTION_SPECS.some(s=>s.id===id)?linkedEventMotionCanApply(e,id):VISITOR_MOTION_SPECS.some(s=>s.id===id)?visitorMotionCanApply(e,id):eventMotionCanApply(e,id)):(!targetTypes(id)||targetTypes(id).includes(e?.type));}
const targetTypes=id=>contextSpecs.find(s=>s.id===id)?.types||(TEXT_MOTION_SPECS.some(s=>s.id===id)?["heading","text"]:id==="m049"?["image"]:id==="m263"?["shape","image"]:id==="m184"?["button","link"]:id==="m159"?["card"]:["m163","m233","m240"].includes(id)?["card","image","figure","shape","container","button","link"]:["m157","m174"].includes(id)?["image","figure"]:id==="m185"?["button","link"]:id==="m109"?["image","video","figure","card"]:null);const expanded=[...extra,...EXPANDED_MOTION_SPECS,...SCROLL_MOTION_SPECS,...STATE_MOTION_SPECS,...TEXT_MOTION_SPECS,...AMBIENT_MOTION_SPECS,...POINTER_MOTION_SPECS,...MASK_MOTION_SPECS,...contextSpecs];const table=new Map([...base,...expanded].map(s=>[s.id,s]));
function find(value){const id=typeof value==='string'?value:value?.id;return typeof id==='string'?table.get(id)||null:null}
function publicPreset(s){return freeze({id:s.id,sourceRef:s.sourceRef||null,types:targetTypes(s.id),label:s.label,duration:s.duration,delay:s.delay,easing:s.easing,iterations:s.iterations,trigger:s.trigger,mode:s.mode,category:s.category,description:s.description,frames:s.make(100),controls:freeze({duration:!['m112','m122','m243'].includes(s.id)&&s.trigger!=='scroll',delay:!['scroll','pointer','context','event'].includes(s.trigger),easing:!['m112','m226','m227','m228','m229','m230','m242','m243','m250'].includes(s.id)&&s.trigger!=='pointer',intensity:!['m112','m156','m196','m280','m282','m285','m181','m194','m276','m295','m080','m088','m089','m090','m098','m099','m100','m122','m139','m145','m208','m211','m213','m217','m277','m243','m289','m298'].includes(s.id),iterations:s.repeatable,durationMin:s.minDuration,delayMax:['pointer','context','event'].includes(s.trigger)?0:s.mode==='text-v3'?2000:['hover-focus','press'].includes(s.trigger)?1000:5000})})}
export const ADDITIONAL_MOTION_PRESETS=freeze(extra.map(publicPreset));
export const EXPANDED_MOTION_PRESETS=freeze([...EXPANDED_MOTION_SPECS,...SCROLL_MOTION_SPECS,...STATE_MOTION_SPECS,...TEXT_MOTION_SPECS,...AMBIENT_MOTION_SPECS,...POINTER_MOTION_SPECS,...MASK_MOTION_SPECS,...contextSpecs].map(publicPreset));
export const BASE_MOTION_PRESETS=freeze(base.map(publicPreset));
export const ALL_MOTION_PRESETS=freeze([freeze({id:'none',label:'None',duration:0,delay:0,iterations:1,description:'Static content.',frames:'',trigger:'none',mode:'none',controls:freeze({})}),...BASE_MOTION_PRESETS,...ADDITIONAL_MOTION_PRESETS,...EXPANDED_MOTION_PRESETS]);
export function getMotionSettings(preset,settings={}){
 const s=find(preset);if(!s){if((typeof preset==='string'?preset:preset?.id)==='none')return null;throw Error('Unknown motion preset')}
 if(contextIds.has(s.id)){const c=publicPreset(s).controls;return{duration:c.duration?bounded(settings?.duration,s.duration,100,1500):s.duration,delay:0,easing:c.easing&&Object.hasOwn(MOTION_EASINGS,settings?.easing)?settings.easing:s.easing,intensity:c.intensity?bounded(settings?.intensity,100,10,200):100,iterations:1};}if(s.trigger==='scroll')return {duration:1000,delay:0,easing:typeof settings?.easing==='string'&&Object.hasOwn(MOTION_EASINGS,settings.easing)?settings.easing:s.easing,intensity:bounded(settings?.intensity,100,10,200),iterations:1};
 if(s.trigger==='pointer')return {duration:bounded(settings?.duration,s.duration,100,600),delay:0,easing:'ease-out',intensity:bounded(settings?.intensity,100,10,200),iterations:1};const repetitions=s.repeatable?bounded(settings?.iterations,s.iterations,1,3):s.iterations;
 const maxMs=Math.max(s.minDuration,Math.floor(5000/repetitions));
 const duration=bounded(settings?.duration,s.duration,s.minDuration,Math.min(maxMs,s.mode==='text-v3'?2000:['hover-focus','press'].includes(s.trigger)?2500:5000));
 const delay=bounded(settings?.delay,0,0,s.mode==='text-v3'?2000:['hover-focus','press'].includes(s.trigger)?1000:5000);
 const easing=typeof settings?.easing==='string'&&Object.hasOwn(MOTION_EASINGS,settings.easing)?settings.easing:s.easing;
 return {duration,delay,easing,intensity:bounded(settings?.intensity,100,10,200),iterations:repetitions};
}
export function resolveMotionPreset(preset,settings={}){
 const s=find(preset);if(!s)return null;
 const v=getMotionSettings(s,settings);
 return {...publicPreset(s),...v,easingCss:MOTION_EASINGS[v.easing],frames:s.make(v.intensity),...(s.mode==='transition'?{transitionProperty:s.property,restCss:s.property+':'+s.rest,activeCss:s.property+':'+s.active(v.intensity)}:{})};
}
export function applyMotion(e,id,settings={}){
 if(id==='none')return {...e,motion:null};
 if(TEXT_MOTION_SPECS.some(s=>s.id===id)&&!textMotionSegments(e.content?.text||'',{id}))throw Error('This text motion requires short supported plain text.');if(!motionCanApply(e,id))throw Error('Motion is not compatible with this element.');if(['m157','m174'].includes(id)&&/grayscale\(|sepia\(/.test(e.style?.filter||''))throw Error('Remove the conflicting authored grayscale/sepia effect first.');const v=getMotionSettings(id,settings);return {...e,motion:{id,...v}};
}
export function motionDefinition(value){return resolveMotionPreset(value,value||{})}
/** css identifiers originate in the native project exporter. Re-resolve only
 * the closed preset ID and bounded settings; never trust caller-provided frames. */
export function motionPresetCss(cls,resolved,{motionSelector='.'+cls+'-motion'}={}){
 if(typeof cls!=='string'||!/^zs-[a-zA-Z0-9_-]{1,100}$/.test(cls))throw Error('Invalid generated motion class');
 if(motionSelector!=='.'+cls+'-motion')throw Error('Motion must target its dedicated visual wrapper');
 const m=resolveMotionPreset(resolved,resolved||{});if(!m)return '';if(VISITOR_MOTION_SPECS.some(s=>s.id===m.id))return visitorMotionPresetCss(cls,m);if(LINKED_EVENT_MOTION_SPECS.some(s=>s.id===m.id))return linkedEventMotionPresetCss(cls,m);if(REVEAL_MOTION_SPECS.some(s=>s.id===m.id))return revealMotionPresetCss(cls,m);if(CONTROL_MOTION_SPECS.some(s=>s.id===m.id))return controlMotionPresetCss(cls,m);if(CONTEXT_MOTION_SPECS.some(s=>s.id===m.id))return contextMotionPresetCss(cls,m);if(EVENT_MOTION_SPECS.some(s=>s.id===m.id))return eventMotionPresetCss(cls,m);if(SCROLL_MOTION_SPECS.some(s=>s.id===m.id))return scrollMotionPresetCss(cls,m);if(STATE_MOTION_SPECS.some(s=>s.id===m.id))return stateMotionPresetCss(cls,m);if(TEXT_MOTION_SPECS.some(s=>s.id===m.id))return textMotionPresetCss(cls,m);if(AMBIENT_MOTION_SPECS.some(s=>s.id===m.id))return ambientMotionPresetCss(cls,m);if(POINTER_MOTION_SPECS.some(s=>s.id===m.id))return pointerMotionPresetCss(cls,m);
 const owner='.'+cls,target=motionSelector,media='@media screen and (prefers-reduced-motion: no-preference)',fine=media+' and (hover: hover) and (pointer: fine)';
 const name='zs-motion-'+cls,animation='animation:'+name+' '+m.duration+'ms '+m.easingCss+' '+m.delay+'ms '+m.iterations+' backwards;';
 if(m.trigger==='load')return media+'{@keyframes '+name+'{'+m.frames+'}'+target+'{'+animation+'}}';
 const hover=owner+':hover > '+target,focus=owner+':focus-within > '+target;
 if(m.mode==='transition'){
  const transition='transition:'+m.transitionProperty+' '+m.duration+'ms '+m.easingCss+' '+m.delay+'ms;';
  return media+'{'+target+'{'+m.restCss+';'+transition+'}'+focus+'{'+m.activeCss+';}}'+fine+'{'+hover+'{'+m.activeCss+';}}';
 }
 return media+'{@keyframes '+name+'{'+m.frames+'}'+focus+'{'+animation+'}}'+fine+'{'+hover+'{'+animation+'}}';
}
