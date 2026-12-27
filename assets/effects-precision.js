/* Compact final local native effect batch; generated DOM/CSS only. */
import {expansionSettings} from './effects-expansion.js';
const n=(key,label,min,max,step,defaultValue)=>({key,label,type:'number',min,max,step,default:defaultValue}),c=(key,label,defaultValue)=>({key,label,type:'color',default:defaultValue}),pick=(key,label,values,defaultValue)=>({key,label,type:'select',options:values.map(v=>({value:v,label:v})),default:defaultValue});
const r=x=>Math.round(x*10000)/10000,px=x=>r(x)+'px',rgba=(hex,a)=>'rgba('+[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)).join(',')+','+r(a)+')',shade=(hex,a)=>'#'+[1,3,5].map(i=>{const x=parseInt(hex.slice(i,i+2),16);return Math.round(a<0?x*(1+a):x+(255-x)*a).toString(16).padStart(2,'0')}).join('');
const surface=['shape','container','card','button','callout','feature-card','pricing-card'],decor=['shape','image'],text=['heading','text','link','quote'],media=['image','video'];
const p=(id,label,description,types,controls,sourceIds,buildStyle=()=>({}),kind=id)=>{const limits=id==='contour-extrusion-shadow'?{minWidth:32,minHeight:32,maxWidth:1024,maxHeight:1024,maxArea:262144}:id==='torn-paper-divider'?{minHeight:20}:{};const v={id,label,description,types,controls,sourceIds,buildStyle,kind,...limits};return Object.freeze({...v,style:Object.freeze(buildStyle(expansionSettings(v)))});};
const b=(id,label,description,controls,sourceIds,buildBackground)=>{const v={id,label,description,controls,sourceIds,buildBackground};return Object.freeze({...v,value:buildBackground(expansionSettings(v))});};
export const PRECISION_EFFECT_PRESETS=Object.freeze([
p('channel-curve-grade','RGB channel curve grade','Actual independent RGB tone curves with strength control; does not map colors into a two-tone image.',media,[pick('grade','Grade',['teal-orange','coral','forest'],'teal-orange'),n('strength','Strength (%)',10,100,1,75)],['E015','E020','E021']),
p('contour-extrusion-shadow','Long contour shadow','Actual alpha-following stacked 1px offsets behind an authored image or shape; no square backdrop. Limited to 32px+ decorative objects up to 1024px per dimension and 262144 square pixels; allow unclipped space around object.',decor,[c('color','Shadow','#203247'),n('depth','Depth',4,16,1,12),pick('direction','Direction',['down-right','down-left'],'down-right'),n('alpha','Opacity',.15,1,.05,.85)],['E066']),
p('soft-sculpture','Soft surface sculpture','Actual paired opposing outer shadows matched to the surface, adjustable depth and softness.',surface,[c('base','Surface','#dce5ec'),n('depth','Extrusion depth',1,15,1,7),n('blur','Shadow blur',2,30,1,15),n('light','Light strength',.05,.9,.05,.72),n('shade','Shade strength',.05,.9,.05,.28),n('radius','Corners',0,64,1,18)],['E126','E129','E133'],s=>({background:s.base,borderRadius:s.radius,borderWidth:0,boxShadow:px(-s.depth)+' '+px(-s.depth)+' '+px(s.blur)+' '+rgba('#ffffff',s.light)+','+px(s.depth)+' '+px(s.depth)+' '+px(s.blur)+' '+rgba(shade(s.base,-.55),s.shade)})),
p('convex-pill','Convex raised pill','Actual raised capsule with inner sheen and soft underside shadow.', ['shape','button'],[c('base','Pill','#a6d6e3'),n('depth','Puff depth',2,15,1,7),n('light','Light strength',.1,.9,.05,.65)],['E128'],s=>({background:'linear-gradient(180deg,'+shade(s.base,.28)+','+s.base+','+shade(s.base,-.08)+')',borderRadius:999,boxShadow:'inset 0 '+px(s.depth/2)+' '+px(s.depth)+' '+rgba('#ffffff',s.light)+',0 '+px(s.depth)+' '+px(s.depth*2)+' '+rgba(shade(s.base,-.6),.35)})),
p('uniform-radius','Uniform corners and capsule','Actual native border radius, no separate forced border color or shadow.',surface.concat(['image','badge','link']),[n('radius','Radius (px; 999 = capsule)',0,999,1,20)],['E226','E229'],s=>({borderRadius:s.radius})),
p('editable-gradient-lettering','Editable gradient lettering','True gradient clipped to letterforms, with configurable colors and angle.',text,[c('a','First color','#235e9b'),c('b','Second color','#2ec4b6'),c('c','Third color','#6366f1'),n('angle','Direction',0,360,1,120)],['E171'],s=>({background:'linear-gradient('+s.angle+'deg,'+s.a+','+s.b+' 50%,'+s.c+')',backgroundClip:'text',color:'transparent'})),
p('editable-hollow-lettering','Editable hollow lettering','Native transparent-center outlined text; select high-contrast outline for the authored backing.',text,[c('color','Stroke','#263c58'),n('width','Stroke width',.5,4,.5,1.5)],['E327'],s=>({color:'transparent',textStroke:px(s.width)+' '+s.color})),
p('fiber-paper','Directional paper fiber','Actual fine anisotropic SVG noise, gently tinted over a paper surface.',surface,[c('base','Paper','#f1e7d5'),c('ink','Fiber','#786d59'),n('amount','Texture alpha',.02,.3,.01,.12),n('frequency','Fiber density',.08,.6,.01,.3),n('seed','Seed',1,100,1,17)],['E191'],s=>({background:s.base}),'noise'),
p('frosted-grain','Frosted glass grain','Actual native backdrop blur and separately generated fine monochrome SVG grain, no physical refraction.',surface,[c('tint','Glass','#eaf6fa'),n('alpha','Glass alpha',.08,.65,.01,.22),n('blur','Backdrop blur',4,36,1,18),n('amount','Texture alpha',.02,.22,.01,.09),n('frequency','Grain density',.15,.9,.05,.65),n('seed','Seed',1,100,1,11)],['E112','E192'],s=>({background:rgba(s.tint,s.alpha),backdropFilter:'blur('+px(s.blur)+')',borderWidth:1,borderColor:rgba('#ffffff',.68)}),'noise'),
p('herringbone-svg','Chevron herringbone tile','Actual repeated SVG zigzag V-shaped lines in two staggered orientations.',surface,[c('color','Line','#857968'),n('size','Tile size',12,80,1,32),n('width','Stroke',.5,4,.5,1),n('alpha','Line opacity',.05,.8,.05,.25)],['E195']),
p('focus-double-halo','Double halo keyboard focus','Actual native focus-visible double ring with a clear colored gap; no fake action or forced focus.', ['button','link','input','textarea','select','checkbox','radio-group','range'],[c('ring','Outer ring','#1b7c70'),c('gapColor','Gap color','#ffffff'),n('width','Ring width',2,5,1,3),n('gap','Gap width',2,6,1,3)],['E215']),
p('native-invalid-shake','Invalid field shake','Finite shake on transition into actual native :user-invalid state after validation; repeated invalid clicks without a state change do not restart it. Reduced-motion users retain steady colored border. No pretend form submission.', ['input','textarea'],[c('color','Invalid border','#bd243b'),n('distance','Shake distance',2,10,1,5),n('duration','Duration (ms)',160,500,20,280)],['E494']),
p('torn-paper-divider','Torn-paper edge','Actual seeded irregular torn-paper SVG silhouette. Resize the divider to at least 20px tall before applying; no change to neighboring elements.', ['divider'],[c('color','Paper','#e9ddc6'),n('depth','Tear depth (%)',5,35,1,16),n('detail','Edge detail',12,48,1,28),n('seed','Seed',1,100,1,19)],['E460']),
p('mirror-photo-reflection','Mirror photo reflection','Actual flipped copy of the selected photo with faded alpha below it; image-only, requires unobstructed space below, not an arbitrary card reflection.', ['image'],[n('alpha','Reflection alpha',.1,.7,.05,.36),n('fade','Visible reflection (%)',15,80,1,42),n('gap','Gap (px)',0,20,1,3)],[])
]);
export const PRECISION_BACKGROUND_PRESETS=Object.freeze([
b('circular-spotlight','Circular spotlight gradient','Actual circular radial color gradient with editable center, starting radius and two colors.',[c('center','Center color','#7acfc2'),c('edge','Edge color','#15273b'),n('x','Center X (%)',0,100,1,50),n('y','Center Y (%)',0,100,1,42),n('spread','Center radius (%)',0,80,1,18)],['E153'],s=>'radial-gradient(circle at '+s.x+'% '+s.y+'%,'+s.center+' '+s.spread+'%,'+s.edge+' 100%)')
]);
const NS='http://www.w3.org/2000/svg';
const svg=(doc,tag,attrs={})=>{const x=doc.createElementNS(NS,tag);for(const [key,v]of Object.entries(attrs))x.setAttribute(key,String(v));return x},add=(doc,holder,tag,attrs)=>{const x=svg(doc,tag,attrs);holder.append(x);return x},styles=(node,props)=>{for(const [k,v]of Object.entries(props))node.style.setProperty(k,v)};
const visible=doc=>{const v=svg(doc,'svg',{'aria-hidden':'true',focusable:'false'});styles(v,{position:'absolute',inset:'0',width:'100%',height:'100%','pointer-events':'none',overflow:'hidden'});return v};
const hidden=doc=>{const v=svg(doc,'svg',{width:0,height:0,'aria-hidden':'true',focusable:'false'});styles(v,{position:'absolute',width:'0',height:'0','pointer-events':'none'});return v};
const curves={
 'teal-orange':[[0,.15,.48,.84,1],[.025,.29,.55,.72,.98],[.045,.31,.48,.65,.94]],
 coral:[[.015,.29,.59,.84,1],[0,.22,.47,.73,.96],[.01,.27,.54,.76,.99]],
 forest:[[0,.2,.43,.7,.96],[.015,.29,.57,.8,1],[0,.23,.47,.72,.95]]
};
const rgb=h=>[1,3,5].map(i=>r(parseInt(h.slice(i,i+2),16)/255));
const rng=seed=>()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
export function precisionVisitorOutput(preset,settings,selector,identifier,doc,wrapper,node){
 if(!PRECISION_EFFECT_PRESETS.includes(preset)||!/^\.zs-[A-Za-z0-9_-]{1,100}-content$/.test(selector)||!/^zsprec-p[0-9]+-e[0-9]+$/.test(identifier))return {css:'',overlay:null,defs:null};
 const s=expansionSettings(preset,settings),q=selector,k=preset.kind,id=identifier,out=(css='',extra={})=>({css,overlay:null,defs:null,...extra});
 if(k==='editable-gradient-lettering'||k==='editable-hollow-lettering'){const prop=k==='editable-gradient-lettering'?'background-clip:text':'-webkit-text-stroke:1px #000';return out('@supports not ('+prop+'){'+q+'{color:CanvasText!important;background:none!important;-webkit-text-stroke:0!important}}@media(forced-colors:active){'+q+'{color:CanvasText!important;background:none!important;-webkit-text-stroke:0!important}}');}
 if(k==='focus-double-halo'){const sel=q+':focus-visible,'+q+' :focus-visible';return out(sel+'{outline:'+px(s.width)+' solid '+s.ring+'!important;outline-offset:'+px(s.gap)+'!important;box-shadow:0 0 0 '+px(s.gap)+' '+s.gapColor+'!important}');}
 if(k==='native-invalid-shake'){const sel=q+' .zs-field-control:user-invalid',key=id+'-shake';return out(sel+'{border-color:'+s.color+'!important}@keyframes '+key+'{0%,100%{translate:none}20%,60%{translate:'+px(-s.distance)+' 0}40%,80%{translate:'+px(s.distance)+' 0}}@media(prefers-reduced-motion:no-preference){html:not([data-zs-force-reduce="true"]) '+sel+'{animation:'+key+' '+Math.round(s.duration)+'ms ease-out 1}}');}
 if(k==='mirror-photo-reflection'){if(node?.tagName!=='IMG'||typeof node.cloneNode!=='function'||!node.getAttribute('src'))return out();const copy=node.cloneNode(false),cl=id+'-reflection';copy.removeAttribute('id');copy.removeAttribute('tabindex');copy.removeAttribute('name');copy.setAttribute('alt','');copy.setAttribute('aria-hidden','true');copy.setAttribute('class',selector.slice(1)+' '+cl);styles(copy,{position:'absolute',left:'0',top:'calc(100% + '+px(s.gap)+')',width:'100%',height:'100%',transform:'scaleY(-1)','pointer-events':'none',opacity:String(s.alpha),'mask-image':'linear-gradient(to top,#000 0%,transparent '+s.fade+'%)'});return out('',{overlay:copy});}
 if(!doc?.createElementNS)return out();
 if(k==='channel-curve-grade'||k==='contour-extrusion-shadow'){
  const v=hidden(doc),defs=add(doc,v,'defs',{}),filter=add(doc,defs,'filter',{id,'color-interpolation-filters':'sRGB',...(k==='contour-extrusion-shadow'?{x:'-50%',y:'-50%',width:'200%',height:'200%'}:{})});
  if(k==='channel-curve-grade'){const t=add(doc,filter,'feComponentTransfer',{});for(const [i,ch]of ['R','G','B'].entries()){const table=curves[s.grade][i].map((a,j)=>r(j/4+(a-j/4)*s.strength/100));add(doc,t,'feFunc'+ch,{type:'table',tableValues:table.join(' ')})}}
  else {add(doc,filter,'feFlood',{'flood-color':s.color,'flood-opacity':s.alpha,result:'ink'});for(let i=1;i<=s.depth;i++){add(doc,filter,'feOffset',{in:'SourceAlpha',dx:(s.direction==='down-left'?-i:i),dy:i,result:'offset'+i});add(doc,filter,'feComposite',{in:'ink',in2:'offset'+i,operator:'in',result:'shadow'+i});}const merge=add(doc,filter,'feMerge',{});for(let i=s.depth;i>=1;i--)add(doc,merge,'feMergeNode',{in:'shadow'+i});add(doc,merge,'feMergeNode',{in:'SourceGraphic'});}
  return out(q+'{filter:url(#'+id+')} ',{defs:v});
 }
 if(k==='noise'){
  const v=visible(doc),defs=add(doc,v,'defs',{}),f=add(doc,defs,'filter',{id,x:0,y:0,width:'100%',height:'100%','color-interpolation-filters':'sRGB'}),fiber=preset.id==='fiber-paper',freq=fiber?r(s.frequency*.32)+' '+s.frequency:String(s.frequency);
  add(doc,f,'feTurbulence',{type:'fractalNoise',baseFrequency:freq,numOctaves:2,seed:Math.round(s.seed),stitchTiles:'stitch'});
  const color=rgb(s.ink||'#546a74');add(doc,f,'feColorMatrix',{type:'matrix',values:'0 0 0 0 '+color[0]+' 0 0 0 0 '+color[1]+' 0 0 0 0 '+color[2]+' .333 .333 .333 0 0'});add(doc,v,'rect',{width:'100%',height:'100%',filter:'url(#'+id+')',opacity:s.amount});return out('',{overlay:v});
 }
 if(k==='herringbone-svg'){
  const v=visible(doc),defs=add(doc,v,'defs',{}),t=s.size,pat=add(doc,defs,'pattern',{id,width:t*2,height:t,patternUnits:'userSpaceOnUse'});
  for(const offset of [0,t/2]){const a=offset;add(doc,pat,'path',{d:'M0 '+a+' L'+t/2+' '+(a+t/2)+' L'+t+' '+a+' L'+(t*1.5)+' '+(a+t/2)+' L'+(t*2)+' '+a,fill:'none',stroke:s.color,'stroke-width':s.width});}add(doc,v,'rect',{width:'100%',height:'100%',fill:'url(#'+id+')',opacity:s.alpha});return out('',{overlay:v});
 }
 if(k==='torn-paper-divider'){
  const v=visible(doc);v.setAttribute('viewBox','0 0 100 100');v.setAttribute('preserveAspectRatio','none');const random=rng(s.seed),pts=Array.from({length:s.detail+1},(_,i)=>r(i/s.detail*100)+','+r(100-s.depth*random()));add(doc,v,'polygon',{points:'0,0 100,0 '+pts.reverse().join(' '),fill:s.color});return out('',{overlay:v});
 }
 return out();
}
const base=Object.fromEntries(PRECISION_EFFECT_PRESETS.flatMap(p=>p.sourceIds.map(id=>[id,{presetId:p.id,settings:{}}])));
export const PRECISION_SOURCE_ROUTES=Object.freeze({...base,
 E015:{presetId:'channel-curve-grade',settings:{grade:'teal-orange',strength:75}},E020:{presetId:'channel-curve-grade',settings:{grade:'coral',strength:70}},E021:{presetId:'channel-curve-grade',settings:{grade:'forest',strength:65}},
 E126:{presetId:'soft-sculpture',settings:{base:'#dce5ec',depth:7,blur:15,light:.72,shade:.28,radius:18}},
 E129:{presetId:'soft-sculpture',settings:{base:'#e6e9ed',depth:2,blur:8,light:.35,shade:.12,radius:10}},
 E133:{presetId:'soft-sculpture',settings:{base:'#eee7d9',depth:1,blur:3,light:.85,shade:.15,radius:2},types:['shape','container','card']},
 E226:{presetId:'uniform-radius',settings:{radius:20}},E229:{presetId:'uniform-radius',settings:{radius:999}},
 E112:{presetId:'frosted-grain',settings:{tint:'#eaf6fa',alpha:.22,blur:20,frequency:.35,amount:.12,seed:11}},
 E192:{presetId:'frosted-grain',settings:{tint:'#e3f4fa',alpha:.18,blur:16,frequency:.85,amount:.06,seed:13}},
 E066:{presetId:'contour-extrusion-shadow',settings:{},minWidth:32,minHeight:32,maxWidth:1024,maxHeight:1024,maxArea:262144},
 E460:{presetId:'torn-paper-divider',settings:{},minHeight:20},
 E153:{presetId:'circular-spotlight',kind:'background',settings:{}}
});
export const PRECISION_PARTIAL_SOURCE_ROUTES=Object.freeze({E448:{presetId:'mirror-photo-reflection',settings:{},reason:'Actual image-only mirror reflection, not arbitrary cards/interactive content.'}});
/** Closed eligibility for source/store/export integration. Contour deliberately
 * requires a fixed, root-level canvas element because flow/stretch geometry
 * can exceed the filter raster budget. Every explicit responsive size checked. */
export function precisionCanApply(element,preset){
 if(!PRECISION_EFFECT_PRESETS.includes(preset)||!element||!preset.types.includes(element.type))return false;
 if(preset.id!=='contour-extrusion-shadow'&&preset.id!=='torn-paper-divider')return true;
 const finite=x=>typeof x==='number'&&Number.isFinite(x),get=(o,k,alias,fallback)=>Object.hasOwn(o,k)?o[k]:Object.hasOwn(o,alias)?o[alias]:fallback;
 const baseW=element.w,baseH=element.h,max=preset.maxWidth;
 if(preset.id==='contour-extrusion-shadow'&&(element.parentId||element.anchor==='stretch'))return false;
 function valid(value){const obj=value?.geometry||value||{},w=get(obj,'w','width',baseW),h=get(obj,'h','height',baseH),anchor=obj.anchor||value?.anchor||element.anchor;if(!finite(w)||!finite(h))return false;if(preset.minHeight&&h<preset.minHeight)return false;if(!max)return true;return anchor!=='stretch'&&w>=preset.minWidth&&w<=max&&h<=preset.maxHeight&&w*h<=preset.maxArea;}
 const patches=[...Object.values(element.overrides||{}),...Object.values(element.responsive||{}),...Object.values(element.responsiveOverrides||{})];if(!valid({})||!patches.every(valid))return false;if(max){const gs=patches.map(v=>v?.geometry||v||{}),width=Math.max(baseW,...gs.map(v=>get(v,'w','width',baseW))),height=Math.max(baseH,...gs.map(v=>get(v,'h','height',baseH)));if(width*height>preset.maxArea)return false;}return true;
}