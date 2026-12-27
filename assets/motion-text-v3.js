/* True semantic text segmentation. Original accessible copy remains intact;
 * only visually presented grapheme/word spans animate. */
const n=v=>String(Math.round(v*1000)/1000),a=i=>Math.max(.1,Math.min(2,(typeof i==='number'&&Number.isFinite(i)?i:100)/100));
const specs=[
 [201,'Word-by-word mask rise','word',i=>'0%{transform:translateY('+n(100*a(i))+'%);opacity:0}100%{transform:translateY(0%);opacity:1}',true],
 [202,'Grapheme stagger reveal','grapheme',i=>'0%{translate:0 '+n(18*a(i))+'px;opacity:0}100%{translate:0 0;opacity:1}',false],
 [209,'Text focus wave','grapheme',i=>'0%{filter:blur('+n(8*a(i))+'px);opacity:0}100%{filter:blur(0px);opacity:1}',false],
 [225,'Diagonal text wave','grapheme',i=>'0%{translate:0 0;rotate:0deg}45%{translate:0 '+n(-10*a(i))+'px;rotate:'+n(5*a(i))+'deg}100%{translate:0 0;rotate:0deg}',false]
];
export const TEXT_MOTION_SPECS=Object.freeze(specs.map(([ref,label,unit,make,masked])=>Object.freeze({id:'m'+String(ref).padStart(3,'0'),sourceRef:'M'+String(ref).padStart(3,'0'),label,description:'Actual '+unit+' segmentation with sequential motion; only short plain heading/text, retains accessible original.',category:ref===225?'attention':'entrance',trigger:'load',mode:'text-v3',duration:600,delay:0,iterations:1,repeatable:false,easing:'ease-out',minDuration:200,make,unit,masked})));
const table=new Map(TEXT_MOTION_SPECS.map(x=>[x.id,x]));
export function textMotionSegments(text,preset){
 const m=table.get(preset?.id);if(!m||typeof text!=='string'||text.length>1200||!text.trim())return null;
 let parts;if(m.unit==='word')parts=text.split(/(\s+)/u).filter(Boolean);else{if(typeof Intl.Segmenter!=='function'||Array.from(text).some(ch=>/\p{Letter}/u.test(ch)&&!/\p{Script=Latin}|\p{Script=Greek}|\p{Script=Cyrillic}|\p{Script=Han}|\p{Script=Hiragana}|\p{Script=Katakana}/u.test(ch)))return null;parts=Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text),v=>v.segment)}
 const count=parts.filter(x=>!/^\s+$/u.test(x)).length;if(!count||count>120)return null;
 let index=0;return parts.map(text=>/^\s+$/u.test(text)?{text,index:null}:{text,index:index++});
}
export function applyTextMotionMarkup(node,preset){
 const m=table.get(preset?.id);if(!m||!node||!/^H[1-6]$|^P$/.test(node.tagName)||node.children.length)return false;
 const text=node.textContent,parts=textMotionSegments(text,preset);if(!parts)return false;const doc=node.ownerDocument;
 const original=doc.createElement('span');original.className='zs-kinetic-original';original.textContent=text;
 const visual=doc.createElement('span');visual.className='zs-kinetic-visual';visual.setAttribute('aria-hidden','true');
 for(const part of parts){if(part.index===null){visual.append(doc.createTextNode(part.text));continue}const unit=doc.createElement('span');unit.className='zs-kinetic-unit';const segment=doc.createElement('span');segment.className='zs-kinetic-part';segment.style.setProperty('--zs-kinetic-index',String(part.index));segment.textContent=part.text;unit.append(segment);visual.append(unit)}
 node.replaceChildren(original,visual);return true;
}
const easing={linear:'linear',ease:'ease','ease-in':'ease-in','ease-out':'ease-out','ease-in-out':'ease-in-out',spring:'cubic-bezier(.2,1.35,.45,1)','soft-spring':'cubic-bezier(.22,.8,.26,1)'};
export function textMotionPresetCss(cls,preset){
 if(!/^zs-[a-zA-Z0-9_-]{1,100}$/.test(cls))throw Error('Invalid motion owner');const m=table.get(preset?.id);if(!m)return '';
 const owner='.'+cls+'-motion',part=owner+' .zs-kinetic-part',duration=Math.max(200,Math.min(2000,typeof preset.duration==='number'?preset.duration:600)),delay=Math.max(0,Math.min(2000,typeof preset.delay==='number'?preset.delay:0)),stagger=Math.max(0,Math.min(m.unit==='word'?55:28,Math.floor((5000-duration-delay)/120))),ease=Object.hasOwn(easing,preset.easing)?easing[preset.easing]:'ease-out',name='zs-kinetic-'+cls;
 const enabled='html:not([data-zs-force-reduce=true]) '+owner;
 const active=enabled+':not([data-zs-viewport-enter="true"]),'+enabled+'[data-zs-visible-enter="true"]';
 const selectors=active.split(',').map(x=>x+' .zs-kinetic-original').join(','),visual=active.split(',').map(x=>x+' .zs-kinetic-visual').join(','),animated=active.split(',').map(x=>x+' .zs-kinetic-part').join(',');
 return owner+' .zs-kinetic-original{position:static;width:auto;height:auto;overflow:visible;clip-path:none;white-space:inherit}'+owner+' .zs-kinetic-visual{display:none;white-space:inherit;user-select:none}'+owner+' .zs-kinetic-unit{display:inline-block;'+(m.masked?'overflow:hidden;vertical-align:bottom;':'')+'}'+part+'{display:inline-block}'+
 '@media screen and (prefers-reduced-motion:no-preference){@keyframes '+name+'{'+m.make(preset.intensity)+'}'+selectors+'{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}'+visual+'{display:inline}'+animated+'{animation:'+name+' '+duration+'ms '+ease+' calc('+delay+'ms + var(--zs-kinetic-index,0) * '+stagger+'ms) backwards}}';
}
