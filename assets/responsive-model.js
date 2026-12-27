/* Isolated responsive model: authored base + explicit cascading breakpoint
 * deltas. Never mutate siblings or reparent on responsive resize. */
import {designBreakpoints} from './settings-design.js';
const clone=v=>typeof structuredClone==='function'?structuredClone(v):JSON.parse(JSON.stringify(v));
const G={x:[-1000000,1000000],y:[-1000000,1000000],w:[.01,100000],h:[.01,100000],rotation:[-360000,360000]};
const numericStyle={fontSize:[8,240],fontWeight:[100,900],borderWidth:[0,32],borderRadius:[0,500],padding:[0,160],gap:[0,160],opacity:[0,1],gridColumns:[1,12]};
const colorStyle=new Set(['background','color','borderColor']);
const choices={textAlign:['left','center','right','justify'],objectFit:['cover','contain','fill'],alignItems:['start','center','end','stretch','flex-start','flex-end'],justifyContent:['start','center','end','stretch','space-between','space-around','space-evenly','flex-start','flex-end'],direction:['row','column']};
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
const bounds=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
export function responsiveBreakpoints(project){
 const original=(Array.isArray(project?.breakpoints)?project.breakpoints:[]).filter(b=>/^[A-Za-z0-9_-]{1,120}$/.test(String(b?.id||b?.name||''))&&bounds(b?.maxWidth??b?.width,200,100000)),configured=designBreakpoints(project?.settings||{}),defaults=[{id:'widescreen',width:1920},{id:'desktop',width:1440},{id:'tablet',width:1024},{id:'mobile',width:480}],named=configured||defaults,all=[...original.filter(x=>!configured?.some(c=>c.id===(x?.id||x?.name))),...named.filter(c=>configured||!original.some(x=>c.id===(x?.id||x?.name)))];
 const seen=new Set;return all.map(b=>({id:String(b?.id||b?.name||''),width:b?.maxWidth??b?.width})).filter(b=>/^[A-Za-z0-9_-]{1,120}$/.test(b.id)&&!seen.has(b.id)&&bounds(b.width,200,100000)&&seen.add(b.id)).sort((a,b)=>b.width-a.width).slice(0,12);
}
export function validateResponsivePatch(patch,element){
 if(!obj(patch)||Object.keys(patch).some(k=>!['geometry','anchor','layout','visible','style'].includes(k)))throw Error('Unknown responsive override field.');
 const out={};
 if(Object.hasOwn(patch,'geometry')){if(!obj(patch.geometry))throw Error('Invalid responsive geometry.');out.geometry={};for(const [k,v] of Object.entries(patch.geometry)){if(!G[k]||!bounds(v,...G[k]))throw Error('Invalid responsive geometry '+k);out.geometry[k]=v;}}
 if(Object.hasOwn(patch,'anchor')){if(!['left','right','center','stretch'].includes(patch.anchor))throw Error('Invalid responsive anchor.');out.anchor=patch.anchor;}
 if(Object.hasOwn(patch,'layout')){if(element?.type!=='container'||!['free','stack','grid'].includes(patch.layout))throw Error('Only containers have responsive layout.');out.layout=patch.layout;}
 if(Object.hasOwn(patch,'visible')){if(typeof patch.visible!=='boolean')throw Error('Responsive visibility must be boolean.');out.visible=patch.visible;}
 if(Object.hasOwn(patch,'style')){if(!obj(patch.style))throw Error('Invalid responsive style.');out.style={};for(const [k,v]of Object.entries(patch.style)){if(numericStyle[k]?bounds(v,...numericStyle[k]):colorStyle.has(k)?typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v):choices[k]?.includes(v))out.style[k]=v;else throw Error('Invalid responsive style '+k);}}
 return out;
}
function legacyPatch(e,b){const raw=e?.overrides?.[b.id]||e?.responsive?.[b.id];if(!obj(raw))return null;const g=obj(raw.geometry)?raw.geometry:raw,geometry={};for(const k of Object.keys(G)){const v=g[k]??(k==='w'?g.width:k==='h'?g.height:undefined);if(bounds(v,...G[k]))geometry[k]=v;}const result={geometry};if(['left','right','center','stretch'].includes(raw.anchor))result.anchor=raw.anchor;if(e.type==='container'&&['free','stack','grid'].includes(raw.layout))result.layout=raw.layout;if(typeof raw.visible==='boolean')result.visible=raw.visible;if(obj(raw.style||raw.styles))result.style=raw.style||raw.styles;return result;}
export function effectiveResponsiveElement(element,breakpoints,viewportWidth){const e={...element,style:{...element.style}},matched=[];let visible=true;
 for(const b of breakpoints){if(viewportWidth>b.width)continue;const old=legacyPatch(element,b),fresh=element.responsiveOverrides?.[b.id],patch=fresh?{...old,...fresh,geometry:{...old?.geometry,...fresh.geometry},style:{...old?.style,...fresh.style}}:old;if(!patch)continue;matched.push(b.id);Object.assign(e,patch.geometry);if(patch.anchor!==undefined)e.anchor=patch.anchor;if(patch.layout!==undefined)e.layout=patch.layout;if(patch.visible!==undefined)visible=patch.visible;Object.assign(e.style,patch.style||{});if(e.colorBindings){e.colorBindings={...e.colorBindings};for(const key of Object.keys(patch.style||{}))delete e.colorBindings[key];}}
 return {element:e,visible,matched};
}
export function responsivePageProjection(project,pageId,width){const page=project.pages.find(p=>p.id===pageId);if(!page)throw Error('Missing page.');const breakpoints=responsiveBreakpoints(project),rows=page.elements.map(e=>effectiveResponsiveElement(e,breakpoints,width));const hidden=new Set(rows.filter(r=>!r.visible).map(r=>r.element.id));const map=new Map(rows.map(r=>[r.element.id,r.element]));for(const row of rows){let p=row.element,seen=new Set;while(p?.parentId&&!seen.has(p.id)){seen.add(p.id);if(hidden.has(p.parentId)){hidden.add(row.element.id);break;}p=map.get(p.parentId);}}
 return {page:{...page,elements:rows.map(r=>({...r.element,_responsiveHidden:hidden.has(r.element.id)}))},breakpoints,hidden};
}
export function applyResponsiveOverride(project,pageId,elementId,breakpointId,patch){
 if(!responsiveBreakpoints(project).some(b=>b.id===breakpointId))throw Error('Choose an existing breakpoint.');
 const next=clone(project),e=next.pages.find(p=>p.id===pageId)?.elements.find(n=>n.id===elementId);if(!e)throw Error('Missing element.');
 const safe=validateResponsivePatch(patch,e),previous=e.responsiveOverrides?.[breakpointId]||{},overrides={...(e.responsiveOverrides||{})};
 overrides[breakpointId]={...previous,...safe,geometry:{...(previous.geometry||{}),...(safe.geometry||{})},style:{...(previous.style||{}),...(safe.style||{})}};e.responsiveOverrides=overrides;return next;
}
export function resetResponsiveOverride(project,pageId,elementId,breakpointId){const next=clone(project),e=next.pages.find(p=>p.id===pageId)?.elements.find(n=>n.id===elementId);if(!e)throw Error('Missing element.');for(const key of ['responsiveOverrides'])if(e[key]){delete e[key][breakpointId];if(!Object.keys(e[key]).length)delete e[key];}return next;}
/** Return a conserved viewport-local box for the effective authored geometry. */
export function responsiveAnchorBox(e,actualParentWidth,authoredParentWidth){const delta=actualParentWidth-authoredParentWidth,g={x:e.x,y:e.y,w:e.w,h:e.h};if(e.anchor==='right')g.x+=delta;else if(e.anchor==='center')g.x+=delta/2;else if(e.anchor==='stretch')g.w=Math.max(.01,g.w+delta);return g;}
/** Preserve the opposite local rotated edge in parent axes. */
export function rotatedResizeOrigin(g,width,height,edge){const dw=width-g.w,dh=height-g.h,a=(g.rotation||0)*Math.PI/180,localX=edge.includes('e')?dw/2:edge.includes('w')?-dw/2:0,localY=edge.includes('s')?dh/2:edge.includes('n')?-dh/2:0;return{x:g.x+localX*Math.cos(a)-localY*Math.sin(a)-dw/2,y:g.y+localX*Math.sin(a)+localY*Math.cos(a)-dh/2};}