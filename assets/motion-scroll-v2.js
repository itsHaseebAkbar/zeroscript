/* Reversible native CSS scroll timelines: stable outer element establishes
 * view progress, separate inner wrapper owns only visual transformation.
 * Unsupported browser, reduced-motion and printing remain static. */
const n=x=>String(Math.round(x*1000)/1000),a=i=>Math.max(.1,Math.min(2,(typeof i==='number'&&Number.isFinite(i)?i:100)/100)),px=x=>n(x)+'px',deg=x=>n(x)+'deg';
const key=(rows)=>rows.map(([t,p])=>t+'%{'+Object.entries(p).map(([k,v])=>k+':'+v).join(';')+'}').join('');
const s=(id,label,make,description)=>Object.freeze({id:'m'+String(id).padStart(3,'0'),sourceRef:'M'+String(id).padStart(3,'0'),label,description,category:'scrub',trigger:'scroll',mode:'animation',duration:1000,delay:0,iterations:1,repeatable:false,easing:'linear',minDuration:100,make});
const two=(prop,start,end)=>i=>key([[0,{[prop]:start(a(i))}],[100,{[prop]:end(a(i))}]]);
export const SCROLL_MOTION_SPECS=Object.freeze([
 s(101,'Vertical scroll parallax',two('translate',i=>'0 '+px(60*i),i=>'0 '+px(-60*i)),'Reversible local vertical drift through viewport.'),
 s(102,'Horizontal scroll drift',two('translate',i=>px(-65*i)+' 0',i=>px(65*i)+' 0'),'Reversible lateral drift through viewport.'),
 s(104,'Scroll scale scrub',two('scale',i=>n(1-.18*i),i=>n(1+.2*i)),'Scale follows element crossing the viewport.'),
 s(105,'Scroll rotate scrub',two('rotate',()=> '0deg',i=>deg(180*i)),'Rotation follows view progress.'),
 s(106,'Scroll opacity scrub',i=>key([[0,{opacity:n(Math.max(0,1-.7*a(i)))}],[50,{opacity:'1'}],[100,{opacity:n(Math.max(0,1-.7*a(i))) }]]),'Opacity increases and then recedes with scroll.'),
 s(107,'Scroll blur scrub',i=>key([[0,{filter:'blur('+px(8*a(i))+')'}],[50,{filter:'blur(0px)'}],[100,{filter:'blur('+px(8*a(i))+')'}]]),'Focus follows the viewport center.'),
 s(109,'Scroll corner radius morph',two('border-radius',()=> '0px',i=>px(36*i)),'Clipped visual wrapper rounds as scroll progresses.'),
 s(116,'Scroll hue shift',two('filter',()=> 'hue-rotate(0deg)',i=>'hue-rotate('+deg(180*i)+')'),'Hue is tied continuously to view progress.'),
 s(117,'Scroll brightness dim',two('filter',()=> 'brightness(1)',i=>'brightness('+n(Math.max(.25,1-.32*i))+')'),'Brightness decreases with view progress.'),
 s(118,'Scroll saturation pop',two('filter',i=>'saturate('+n(Math.max(0,1-i))+')',i=>'saturate('+n(1+.4*i)+')'),'Saturation increases with view progress.'),
 s(119,'Scroll perspective tilt',two('transform',i=>'perspective(900px) rotateX('+deg(30*i)+')',()=> 'perspective(900px) rotateX(0deg)'),'Perspective flattens into the screen.'),
 s(120,'Scroll perspective zoom',two('transform',i=>'perspective(900px) translateZ('+px(-150*i)+')',i=>'perspective(900px) translateZ('+px(60*i)+')'),'Depth moves toward the viewer.')
]);
const table=new Map(SCROLL_MOTION_SPECS.map(x=>[x.id,x]));
const easing={linear:'linear',ease:'ease','ease-in':'ease-in','ease-out':'ease-out','ease-in-out':'ease-in-out',spring:'cubic-bezier(.2,1.35,.45,1)','soft-spring':'cubic-bezier(.22,.8,.26,1)'};
export function scrollMotionPresetCss(cls,preset){
 if(!/^zs-[a-zA-Z0-9_-]{1,100}$/.test(cls))throw Error('Invalid motion owner class');
 const s=table.get(preset?.id);if(!s)return '';
 const id='--zs-view-'+cls,name='zs-scrub-'+cls,target='.'+cls+'-motion',ease=Object.hasOwn(easing,preset.easing)?easing[preset.easing]:'linear';
 return '@media screen and (prefers-reduced-motion:no-preference){@supports (animation-timeline:view()) and (view-timeline-name:--zs-view-test) and (animation-range:cover 0% cover 100%) and (animation-duration:auto){@keyframes '+name+'{'+s.make(preset.intensity)+'}html:not([data-zs-force-reduce=true]) .'+cls+'{view-timeline-name:'+id+';view-timeline-axis:block}html:not([data-zs-force-reduce=true]) '+target+'{'+(s.id==='m109'?'overflow:hidden;':'')+'animation-name:'+name+';animation-duration:auto;animation-timing-function:'+ease+';animation-iteration-count:1;animation-fill-mode:both;animation-timeline:'+id+';animation-range:cover 0% cover 100%}}}';
}


