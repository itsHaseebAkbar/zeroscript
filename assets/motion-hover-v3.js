/* Native state-driven visual wrapper motions. Hover/focus parity retained;
 * press uses actual active DOM state and releases naturally. No fake targets. */
const n=v=>String(Math.round(v*1000)/1000),a=i=>Math.max(.1,Math.min(2,i/100)),px=v=>n(v)+'px',deg=v=>n(v)+'deg';
const transitions=(ref,label,property,rest,active,desc,opts={})=>Object.freeze({id:'m'+String(ref).padStart(3,'0'),sourceRef:'M'+String(ref).padStart(3,'0'),label,description:desc,category:'hover',trigger:'hover-focus',mode:'transition',duration:280,delay:0,iterations:1,repeatable:false,easing:'ease-out',minDuration:100,property,rest,active,make:i=>'0%{'+property+':'+rest+'}100%{'+property+':'+active(i)+'}',...opts});
export const STATE_MOTION_SPECS=Object.freeze([
 transitions(151,'Lift with deepening shadow','transform','translateY(0px)',i=>'translateY('+px(-10*a(i))+')','Actual lift plus soft depth shadow; dedicated state compiler.',{mode:'state-v3'}),
 transitions(157,'Grayscale to vivid','filter','grayscale(1)',i=>'grayscale('+n(Math.max(0,1-a(i)))+')','Resting grayscale on motion wrapper, reveals authored color on hover/focus.'),
 transitions(168,'Lift with tinted glow','filter','drop-shadow(0 0 0 transparent)',i=>'drop-shadow(0 '+px(10*a(i))+' '+px(18*a(i))+' rgba(46,196,182,.6))','Actual lift with teal drop-shadow; dedicated state compiler.',{mode:'state-v3'}),
 transitions(174,'Sepia to sharp','filter','sepia(1)',i=>'sepia('+n(Math.max(0,1-a(i)))+')','Vintage sepia resting state resolves to authored image color.'),
 transitions(175,'Elevation sink','filter','drop-shadow(0 8px 12px rgba(0,0,0,.2))',i=>'drop-shadow(0 '+px(Math.max(0,8-6*a(i)))+' '+px(Math.max(0,12-10*a(i)))+' rgba(0,0,0,.2))','Collapses visual shadow and lowers card slightly.',{mode:'state-v3'}),
 transitions(185,'Tactile active press','scale','1',i=>n(1-.05*a(i)),'Native :active compression and spring release.',{trigger:'press',mode:'state-v3',duration:200,easing:'soft-spring'}),
 transitions(187,'Neon halo glow','filter','drop-shadow(0 0 0 transparent)',i=>'drop-shadow(0 0 '+px(16*a(i))+' rgba(46,196,182,.8))','Bloom of teal outer halo on actual hover/focus.')
]);
const by=new Map(STATE_MOTION_SPECS.map(x=>[x.id,x]));
const easings={linear:'linear',ease:'ease','ease-in':'ease-in','ease-out':'ease-out','ease-in-out':'ease-in-out',spring:'cubic-bezier(.2,1.35,.45,1)','soft-spring':'cubic-bezier(.22,.8,.26,1)'};
export function stateMotionPresetCss(cls,preset){
 if(!/^zs-[a-zA-Z0-9_-]{1,100}$/.test(cls))throw Error('Invalid owner');const m=by.get(preset?.id);if(!m)return '';
 const i=Math.max(10,Math.min(200,typeof preset.intensity==='number'&&Number.isFinite(preset.intensity)?preset.intensity:100)),ms=Math.max(100,Math.min(2500,typeof preset.duration==='number'&&Number.isFinite(preset.duration)?preset.duration:m.duration)),delay=Math.max(0,Math.min(1000,typeof preset.delay==='number'&&Number.isFinite(preset.delay)?preset.delay:0)),ease=Object.hasOwn(easings,preset.easing)?easings[preset.easing]:easings[m.easing];
 let rest=m.property+':'+m.rest,active=m.property+':'+m.active(i),properties=m.property;
 if(m.id==='m151'){rest='translate:0 0;filter:drop-shadow(0 0 0 transparent)';active='translate:0 '+px(-10*a(i))+';filter:drop-shadow(0 '+px(9*a(i))+' '+px(12*a(i))+' rgba(0,0,0,.22))';properties='translate,filter'}
 if(m.id==='m168'){rest+=';translate:0 0';active+=';translate:0 '+px(-7*a(i));properties='filter,translate'}
 if(m.id==='m175'){rest+=';translate:0 0';active+=';translate:0 '+px(3*a(i));properties='filter,translate'}
 const prefix='html:not([data-zs-force-reduce=true]) ',owner='.'+cls,target='.'+cls+'-motion',transition=properties.split(',').map(p=>p+' '+ms+'ms '+ease+' '+delay+'ms').join(',');
 const media='@media screen and (prefers-reduced-motion:no-preference)';
 const base=prefix+target+'{'+rest+';transition:'+transition+'}';
 if(m.trigger==='press')return media+'{'+base+prefix+owner+':active > '+target+'{'+active+'}}';
 return media+'{'+base+prefix+owner+':focus-within > '+target+'{'+active+'}}'+media+' and (hover:hover) and (pointer:fine){'+prefix+owner+':hover > '+target+'{'+active+'}}';
}
