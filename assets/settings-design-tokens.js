/* ZeroScript global reset, live color-token bindings and named stacking tiers.
 * Isolated settings routes. Never mutate authored color or raw z-order.
 */
import {customColorTokens,isNamedColorToken} from './brand-palette.js';
const checkbox=(key,label,defaultValue=false)=>({key,label,type:'checkbox',default:defaultValue});
const choice=(key,label,options,defaultValue)=>({key,label,type:'select',options:options.map(x=>typeof x==='string'?{value:x,label:x}:x),default:defaultValue});
const color=(key,label,defaultValue)=>({key,label,type:'color',default:defaultValue});
const number=(key,label,min,max,step,defaultValue)=>({key,label,type:'number',min,max,step,default:defaultValue});
const entry=(id,label,description,controls)=>Object.freeze({id,label,description,status:'available',controls:Object.freeze([checkbox('enabled','Enable'),...controls])});
export const COLOR_TOKEN_IDS=Object.freeze(['primary','secondary','accent','surface','background','text','muted','border']);
const defaults=Object.freeze({primary:'#2ec4b6',secondary:'#465dc2',accent:'#f4b942',surface:'#f4f6f9',background:'#ffffff',text:'#17212d',muted:'#64748b',border:'#cbd5e1'});
export const COLOR_BINDING_PROPERTIES=Object.freeze(['background','color','borderColor']);
const propertyCss=Object.freeze({background:'background',color:'color',borderColor:'border-color'});
export const Z_TIER_IDS=Object.freeze(['base','sticky','dropdown','drawer','modal','toast']);
const COLOR=/^#[0-9a-f]{6}$/i;
const safeColor=(v,f)=>typeof v==='string'&&COLOR.test(v)?v.toLowerCase():f;
const finite=(v,f)=>typeof v==='number'&&Number.isFinite(v)?v:typeof v==='string'&&/^-?\d+(?:\.\d+)?$/.test(v.trim())&&Number.isFinite(Number(v))?Number(v):f;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const record=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const settingsOf=p=>record(p?.settings||p);
const tokenDef=(p)=>record(settingsOf(p).S055);
const tierDef=(p)=>record(settingsOf(p).S058);
const isColorToken=v=>typeof v==='string'&&(COLOR_TOKEN_IDS.includes(v)||isNamedColorToken(v));
const isColorProperty=v=>typeof v==='string'&&COLOR_BINDING_PROPERTIES.includes(v);
const isTier=v=>typeof v==='string'&&Z_TIER_IDS.includes(v);
const tokenVar=t=>'--zs-color-'+t;
export const DESIGN_TOKEN_SETTINGS=Object.freeze([
 entry('S052','CSS reset mode','Choose a real baseline stylesheet: modern reset, normalization, or no supplemental reset. Essential authored builder geometry remains intact in all modes.',[
  choice('mode','Reset mode',[{value:'modern',label:'Modern reset'},{value:'normalize',label:'Normalize'},{value:'zero',label:'No supplemental reset'}],'modern')
 ]),
 entry('S055','Linked color token palette','Edit central palette values and explicitly link element background, text or border colors. Linked properties update live; unlinking restores the original manually authored value.',[
  ...COLOR_TOKEN_IDS.map(id=>color(id,id[0].toUpperCase()+id.slice(1),defaults[id])),
  checkbox('autoBindNew','Link common color roles on new elements')
 ]),
 entry('S058','Stacking tier scale','Assign actual layers to base, sticky, dropdown, drawer, modal or toast tiers. Tiers reserve z-index bands without changing authored positions, raw z-order, or stack/grid flow. Native nested stacking contexts still apply.',[
  number('bandSize','Layer band size',2000001,10000000,1,4000000)
 ])
]);
const MODERN_RESET=`/* ZeroScript modern baseline reset; essential site layout is compiled after this. */
:where(html){line-height:1.5;-webkit-text-size-adjust:100%;tab-size:4}
:where(body){margin:0}
:where(*,*::before,*::after){box-sizing:border-box}
:where(h1,h2,h3,h4,h5,h6,p,figure,blockquote,dl,dd){margin:0}
:where(button,input,optgroup,select,textarea){font:inherit}
:where(img,picture,svg,video,canvas){display:block;max-width:100%}
:where(textarea:not([rows])){min-height:0}
:where(:target){scroll-margin-block:0.75rem}
`;
const NORMALIZE_RESET=`/* ZeroScript cross-browser normalization baseline; no copied third-party stylesheet. */
:where(html){line-height:1.15;-webkit-text-size-adjust:100%;tab-size:4}
:where(body){margin:0}
:where(main){display:block}
:where(pre,code,kbd,samp){font-family:monospace,monospace;font-size:1em}
:where(abbr[title]){text-decoration:underline dotted}
:where(b,strong){font-weight:bolder}
:where(small){font-size:80%}
:where(sub,sup){font-size:75%;line-height:0;position:relative;vertical-align:baseline}
:where(sub){bottom:-.25em}
:where(sup){top:-.5em}
:where(button,input,optgroup,select,textarea){font-family:inherit;font-size:100%;line-height:1.15;margin:0}
:where(button,select){text-transform:none}
:where([type=checkbox],[type=radio]){box-sizing:border-box;padding:0}
:where([type=number])::-webkit-inner-spin-button,:where([type=number])::-webkit-outer-spin-button{height:auto}
:where([type=search]){-webkit-appearance:textfield;outline-offset:-2px}
:where(progress){vertical-align:baseline}
:where(summary){display:list-item}
`;
/** Prepend before the essential authored-layout stylesheet, never after it. */
export function designResetPrelude(project){
 const s=record(settingsOf(project).S052);if(s.enabled!==true)return '';
 if(s.mode==='normalize')return NORMALIZE_RESET;
 if(s.mode==='zero')return '';
 return MODERN_RESET;
}
export function globalColorPalette(project){const s=tokenDef(project),out={};for(const id of COLOR_TOKEN_IDS)out[id]=safeColor(s[id],defaults[id]);return {...out,...customColorTokens(project)};}
export function validateColorTokenProject(project){const extra=customColorTokens(project),valid=new Set([...COLOR_TOKEN_IDS,...Object.keys(extra)]);const check=node=>{if(node?.colorBindings===undefined)return;const v=node.colorBindings;if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Invalid color token bindings.');for(const [prop,token]of Object.entries(v))if(!isColorProperty(prop)||!valid.has(token))throw Error('Unknown or invalid color token binding.');};for(const pg of project.pages||[])for(const node of pg.elements||[])check(node);for(const def of project.componentDefinitions||[])for(const node of def.nodes||[])check(node);for(const inst of project.componentInstances||[])for(const patch of Object.values(inst.overrides||{}))check(patch);return true;}
export function normalizedColorBindings(element){
 const source=record(element?.colorBindings),out={};for(const prop of COLOR_BINDING_PROPERTIES){if(isColorToken(source[prop]))out[prop]=source[prop];}return out;
}
/** Keep raw style and effect data unchanged; explicit bindings are their own layer. */
export function bindColorToken(element,property,tokenId,project=null){
 if(!isColorProperty(property)||!isColorToken(tokenId)||(!COLOR_TOKEN_IDS.includes(tokenId)&&!Object.hasOwn(customColorTokens(project),tokenId)))throw Error('Unsupported color token binding');
 return {...element,colorBindings:{...normalizedColorBindings(element),[property]:tokenId}};
}
export function unlinkColorToken(element,property){
 if(!isColorProperty(property))throw Error('Unsupported color property');
 const bindings=normalizedColorBindings(element);delete bindings[property];return {...element,colorBindings:bindings};
}
export function resolveGlobalDesignStyle(element,project){
 const style={...record(element?.style)};
 if(tokenDef(project).enabled!==true)return style;
 const palette=globalColorPalette(project),bindings=normalizedColorBindings(element);
 for(const [property,token] of Object.entries(bindings))if(Object.hasOwn(palette,token))style[property]=palette[token];
 return style;
}
/** Exports a fixed known CSS-variable reference after normal typed CSS sanitization.
 * The authored CSS variable selector is emitted by designTokenSettingsOutput.
 */
export function linkedColorCss(element,project){
 if(tokenDef(project).enabled!==true)return {};
 const palette=globalColorPalette(project),out={};for(const [property,token] of Object.entries(normalizedColorBindings(element)))if(Object.hasOwn(palette,token))out[propertyCss[property]]='var('+tokenVar(token)+')';
 return out;
}
/** Only call for newly created elements, never during loading or migration.
 * Manual pre-existing links take priority; unknown types stay unchanged.
 */
export function withDefaultColorBindings(element,project){
 const s=tokenDef(project);if(s.enabled!==true||s.autoBindNew!==true)return {...element};
 const map={
  heading:{color:'text'},text:{color:'text'},list:{color:'text'},quote:{color:'text'},
  button:{background:'primary',color:'text'},link:{color:'primary'},shape:{background:'accent'},
  divider:{background:'border'},container:{background:'surface',color:'text',borderColor:'border'},
  card:{background:'surface',color:'text',borderColor:'border'},input:{color:'text'},textarea:{color:'text'}
 };
 return {...element,colorBindings:{...(map[element.type]||{}),...normalizedColorBindings(element)}};
}
export function assignZTier(element,tier){
 if(!isTier(tier))throw Error('Unsupported stacking tier');
 return {...element,zTier:tier};
}
export function unassignZTier(element){
 const next={...element};delete next.zTier;return next;
}
export function stackingBandSize(project){return Math.round(clamp(finite(tierDef(project).bandSize,4000000),2000001,10000000));}
export function resolveGlobalZIndex(element,project){
 const raw=Math.round(clamp(finite(element?.z,0),-1000000,1000000));
 if(tierDef(project).enabled!==true||!isTier(element?.zTier))return raw;
 return raw+Z_TIER_IDS.indexOf(element.zTier)*stackingBandSize(project);
}
/** High paint order for editor-only guides and ghost; never exported. */
export const DESIGN_EDITOR_OVERLAY_Z=Object.freeze({guide:2147480000,ghost:2147480001});
/** Comparator for free-board paint/layer order only. Stable DOM ties use original order.
 * Stack/grid child flow should continue sorting by raw authored z, not tier.
 */
export function compareGlobalZ(a,b,project){return resolveGlobalZIndex(a,project)-resolveGlobalZIndex(b,project);}
export function designTokenSettingsOutput(ctx={}){
 const p=ctx.settings?{...(ctx.project||{}),settings:ctx.settings}:ctx.project||{},preludeCss=designResetPrelude(p);let css='';
 if(tokenDef(p).enabled===true){const palette=globalColorPalette(p);css=':root{'+Object.keys(palette).map(id=>tokenVar(id)+':'+palette[id]+';').join('')+'}';}
 return {preludeCss,head:'',css,before:'',after:'',script:'',headScript:'',files:new Map(),htmlAttrs:{}};
}
