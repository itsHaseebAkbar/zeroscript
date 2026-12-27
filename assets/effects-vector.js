/* Safe native SVG filters and vector overlays. All DOM is generated from
 * bounded typed settings, never user-supplied SVG or URL fragments. */
import {expansionSettings} from './effects-expansion.js';
const ns='http://www.w3.org/2000/svg';
const n=(key,label,min,max,step,defaultValue)=>({key,label,type:'number',min,max,step,default:defaultValue});
const c=(key,label,defaultValue)=>({key,label,type:'color',default:defaultValue});
const pick=(key,label,values,defaultValue)=>({key,label,type:'select',options:values.map(v=>({value:v,label:v})),default:defaultValue});
const r=x=>Math.round(x*10000)/10000;
const rgb=hex=>[1,3,5].map(i=>r(parseInt(hex.slice(i,i+2),16)/255));
const media=['image','video','figure'];
const surfaces=['shape','card','container','image','figure'];
const transparent=()=>({background:'transparent'});
const p=(id,label,description,types,controls,sourceIds,buildStyle,kind)=>{const v={id,label,description,types,controls,sourceIds,buildStyle,kind};return Object.freeze({...v,style:Object.freeze(buildStyle(expansionSettings(v)))});};
export const VECTOR_EFFECT_PRESETS=Object.freeze([
 p('svg-duotone','True SVG duotone','Maps actual image luminance to two authored colors, continuously or as two-ink threshold.',media,[c('dark','Shadow','#12335a'),c('light','Highlight','#f6e6b8'),pick('mode','Mapping',['continuous','ink'],'continuous')],['E013','E019','E435'],()=>({}),'duotone'),
 p('svg-thermal','SVG tonal heatmap','Maps actual luminance through three editable thermal colors.',media,[c('dark','Low tone','#421e89'),c('middle','Mid tone','#e62f76'),c('light','High tone','#ffd34f')],['E436'],()=>({}),'thermal'),
 p('svg-channel-split','SVG channel split','Actual offset RGB channels or red/cyan anaglyph from image pixels.',media,[pick('mode','Channels',['rgb','anaglyph'],'rgb'),n('offset','Channel offset (px)',1,12,.5,3)],['E426','E443'],()=>({}),'split'),
 p('svg-film-grain','SVG static film grain','Real fractal SVG noise blended over authored pixels, preserving source alpha.',surfaces,[n('frequency','Grain frequency',.12,.9,.02,.55),n('octaves','Detail',1,3,1,2),n('amount','Noise opacity',.02,.4,.02,.16),n('seed','Seed',1,100,1,17)],['E176'],()=>({}),'grain'),
 p('svg-hover-wobble','SVG hover ripple','Actual turbulence displacement on hover; keyboard focus where native control exists; disabled for reduced motion.',surfaces,[n('frequency','Ripple frequency',.01,.12,.005,.035),n('strength','Displacement (px)',1,16,1,6),n('seed','Seed',1,100,1,11)],['E430'],()=>({}),'wobble'),
 p('vector-divider','Vector divider shapes','Actual layered SVG divider geometry. Adjust the element height to expand the divider.',['divider'],[pick('shape','Shape',['waves','double-slant','arch','mountains','sawtooth','cloud','notch','spine'],'waves'),c('primary','Primary fill','#2ec4b6'),c('secondary','Secondary fill','#183950'),n('opacity','Secondary opacity',.05,1,.05,.4)],['E454','E455','E456','E457','E458','E459','E461','E462'],transparent,'divider'),
 p('vector-gradient-ring','Gradient vector ring','Actual circular SVG stroke with two editable gradient stops.',['shape'],[c('a','First stroke','#2ec4b6'),c('b','Second stroke','#6366f1'),n('width','Stroke width',1,18,1,6),n('angle','Gradient angle',0,360,1,45)],['E475'],transparent,'ring')
]);
const node=(doc,tag,attrs={})=>{const el=doc.createElementNS(ns,tag);for(const [k,v]of Object.entries(attrs))el.setAttribute(k,String(v));return el;};
const add=(parent,doc,tag,attrs={})=>{const el=node(doc,tag,attrs);parent.append(el);return el;};
const identity='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0';
const luma='0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0 0 0 1 0';
function tones(f,doc,colors,mode){
 add(f,doc,'feColorMatrix',{in:'SourceGraphic',type:'matrix',values:luma,result:'luminance'});
 const tr=add(f,doc,'feComponentTransfer',{in:'luminance'}),rgbColors=colors.map(rgb);
 ['R','G','B'].forEach((channel,i)=>add(tr,doc,'feFunc'+channel,{type:mode==='ink'?'discrete':'table',tableValues:rgbColors.map(x=>x[i]).join(' ')}));
 add(tr,doc,'feFuncA',{type:'identity'});
}
const matrix=(rr,gg,bb)=>[rr,0,0,0,0,0,gg,0,0,0,0,0,bb,0,0,0,0,0,1,0].join(' ');
function split(f,doc,s){
 const channels=s.mode==='anaglyph'?[[1,0,0,-1],[0,1,1,1]]:[[1,0,0,-1],[0,1,0,0],[0,0,1,1]];
 channels.forEach(([a,b,c,d],i)=>{add(f,doc,'feColorMatrix',{in:'SourceGraphic',type:'matrix',values:matrix(a,b,c),result:'c'+i});add(f,doc,'feOffset',{in:'c'+i,dx:r(s.offset*d),dy:0,result:'o'+i});});
 add(f,doc,'feBlend',{in:'o0',in2:'o1',mode:'screen',result:'combined'});if(channels.length===3)add(f,doc,'feBlend',{in:'combined',in2:'o2',mode:'screen'});
}
const paths={
 waves:['M0 40 Q125 5 250 45 T500 45 T750 45 T1000 45 L1000 100 L0 100 Z','M0 65 Q130 100 250 63 T500 63 T750 63 T1000 63 L1000 100 L0 100 Z'],
 'double-slant':['M0 0 L1000 75 L1000 100 L0 100 Z','M0 78 L1000 10 L1000 100 L0 100 Z'],
 arch:['M0 100 Q500 -95 1000 100 Z','M0 100 Q500 -45 1000 100 Z'],
 mountains:['M0 85 L160 15 L290 69 L420 5 L560 62 L710 18 L850 70 L1000 12 L1000 100 L0 100 Z','M0 95 L180 60 L310 85 L470 44 L610 77 L770 53 L1000 87 L1000 100 L0 100 Z'],
 sawtooth:['M0 60 '+Array.from({length:10},(_,i)=>'L'+(i*100+50)+' 12 L'+(i*100+100)+' 60').join(' ')+' L1000 100 L0 100 Z','M0 80 '+Array.from({length:10},(_,i)=>'L'+(i*100+50)+' 47 L'+(i*100+100)+' 80').join(' ')+' L1000 100 L0 100 Z'],
 cloud:['M0 60 '+Array.from({length:10},(_,i)=>'Q'+(i*100+50)+' -15 '+(i*100+100)+' 60').join(' ')+' L1000 100 L0 100 Z','M0 80 '+Array.from({length:10},(_,i)=>'Q'+(i*100+50)+' 35 '+(i*100+100)+' 80').join(' ')+' L1000 100 L0 100 Z'],
 notch:['M0 0 H1000 V12 H585 L500 90 L415 12 H0 Z','M0 0 H1000 V20 H570 L500 75 L430 20 H0 Z'],
 spine:['M0 0 Q250 0 500 65 Q750 0 1000 0 L1000 100 L0 100 Z','M0 0 Q250 25 500 82 Q750 25 1000 0 L1000 23 Q750 40 500 98 Q250 40 0 23 Z']
};
export function vectorEffectDefinition(preset,settings,identifier,doc,selector=null){
 if(!VECTOR_EFFECT_PRESETS.includes(preset)||!/^zsfx-p[0-9]+-e[0-9]+$/.test(identifier)||!doc?.createElementNS)return null;
 const s=expansionSettings(preset,settings),className=identifier.replace('zsfx-','zs-')+'-content',q=selector||'.'+className;if(!/^\.zs-[A-Za-z0-9_-]{1,100}-content$/.test(q))return null;
 if(preset.kind==='divider'||preset.kind==='ring'){
  const svg=node(doc,'svg',{viewBox:preset.kind==='divider'?'0 0 1000 100':'0 0 100 100',preserveAspectRatio:preset.kind==='divider'?'none':'xMidYMid meet','aria-hidden':'true',focusable:'false',class:'zs-vector-effect-overlay'});
  if(preset.kind==='divider'){const shape=paths[s.shape];add(svg,doc,'path',{d:shape[0],fill:s.secondary,opacity:s.opacity});add(svg,doc,'path',{d:shape[1],fill:s.primary});}
  else{const defs=add(svg,doc,'defs'),a=s.angle*Math.PI/180,x=r((Math.cos(a)+1)*50),y=r((Math.sin(a)+1)*50),grad=add(defs,doc,'linearGradient',{id:identifier,x1:(100-x)+'%',y1:(100-y)+'%',x2:x+'%',y2:y+'%'});add(grad,doc,'stop',{offset:'0%','stop-color':s.a});add(grad,doc,'stop',{offset:'100%','stop-color':s.b});add(svg,doc,'circle',{cx:50,cy:50,r:r(49-s.width/2),fill:'none',stroke:'url(#'+identifier+')','stroke-width':s.width});}
  return {defs:null,overlay:svg,css:'.zs-vector-effect-overlay{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;overflow:visible}',id:identifier};
 }
 const svg=node(doc,'svg',{xmlns:ns,width:0,height:0,'aria-hidden':'true',focusable:'false',class:'zs-vector-effect-defs'}),defs=add(svg,doc,'defs'),f=add(defs,doc,'filter',{id:identifier,x:'-20%',y:'-20%',width:'140%',height:'140%','color-interpolation-filters':'sRGB'});
 if(preset.kind==='duotone')tones(f,doc,[s.dark,s.light],s.mode);
 else if(preset.kind==='thermal')tones(f,doc,[s.dark,s.middle,s.light],'continuous');
 else if(preset.kind==='split')split(f,doc,s);
 else if(preset.kind==='grain'){
  add(f,doc,'feTurbulence',{type:'fractalNoise',baseFrequency:s.frequency,numOctaves:Math.round(s.octaves),seed:Math.round(s.seed),stitchTiles:'stitch',result:'grain'});
  add(f,doc,'feColorMatrix',{in:'grain',type:'matrix',values:'0.3333 0.3333 0.3334 0 0 0.3333 0.3333 0.3334 0 0 0.3333 0.3333 0.3334 0 0 0 0 0 '+s.amount+' 0',result:'softgrain'});
  add(f,doc,'feBlend',{in:'SourceGraphic',in2:'softgrain',mode:'soft-light',result:'blended'});add(f,doc,'feComposite',{in:'blended',in2:'SourceAlpha',operator:'in'});
 }else if(preset.kind==='wobble'){
  add(f,doc,'feTurbulence',{type:'fractalNoise',baseFrequency:s.frequency,numOctaves:2,seed:Math.round(s.seed),result:'ripple'});
  add(f,doc,'feDisplacementMap',{in:'SourceGraphic',in2:'ripple',scale:s.strength,xChannelSelector:'R',yChannelSelector:'G'});
 }
 const base='.zs-vector-effect-defs{position:absolute;width:0;height:0;overflow:hidden;pointer-events:none}',filter='filter:url(#'+identifier+');';
 const css=base+(preset.kind==='wobble'?'@media(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference){html:not([data-zs-force-reduce="true"]) '+q+':hover{'+filter+'}}@media(prefers-reduced-motion:no-preference){html:not([data-zs-force-reduce="true"]) '+q+':focus-within{'+filter+'}}':q+'{'+filter+'}');
 return {defs:svg,overlay:null,css,id:identifier};
}
export const VECTOR_SOURCE_ROUTES=Object.freeze({
 E013:{presetId:'svg-duotone',settings:{mode:'continuous'}},E019:{presetId:'svg-duotone',settings:{mode:'continuous',dark:'#12345a',light:'#d8eef8'}},E435:{presetId:'svg-duotone',settings:{mode:'ink',dark:'#121212',light:'#f7dd99'}},E436:{presetId:'svg-thermal',settings:{}},E426:{presetId:'svg-channel-split',settings:{mode:'rgb'}},E443:{presetId:'svg-channel-split',settings:{mode:'anaglyph'}},E176:{presetId:'svg-film-grain',settings:{}},E430:{presetId:'svg-hover-wobble',settings:{}},
 ...Object.fromEntries(Object.entries({E454:'waves',E455:'double-slant',E456:'arch',E457:'mountains',E458:'sawtooth',E459:'cloud',E461:'notch',E462:'spine'}).map(([id,shape])=>[id,{presetId:'vector-divider',settings:{shape}}])),
 E475:{presetId:'vector-gradient-ring',settings:{}}
});
