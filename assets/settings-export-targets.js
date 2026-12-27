/* Export naming and native Web Components target. Authored model identities,
 * HTML fragment anchors, runtime semantic classes and local routes stay stable. */
const select=(key,label,defaultValue,options)=>Object.freeze({key,label,type:'select',default:defaultValue,options:Object.freeze(options.map(x=>Object.freeze(x)))});
export const EXPORT_TARGET_SETTINGS=Object.freeze([
 Object.freeze({id:'S144',label:'CSS naming strategy',description:'Choose generated indexed, readable BEM, stable scoped hash or native atomic utility declarations. Semantic runtime classes and HTML anchor IDs remain unchanged.',status:'available',controls:Object.freeze([select('strategy','Generated CSS names','indexed',[['indexed','Indexed'],['bem','Readable BEM'],['scoped-hash','Scoped hash'],['utility','Native atomic utilities']])])}),
 Object.freeze({id:'S145',label:'Export format',description:'Vanilla static HTML/CSS/JS; native Web Components; editable React/Vite source (requires dependencies/build, not compiled by ZeroScript); or local PHP/MariaDB forms starter (explicit form bindings and separately configured local database, no hosted backend). React and PHP do not support static offline cache.',status:'available',controls:Object.freeze([select('format','Package format','vanilla',[['vanilla','Vanilla HTML / CSS / JS'],['web-components','Native Web Components'],['react-vite','React / Vite editable source (build required)'],['php-mariadb','Local PHP / MariaDB forms starter']])])})
]);
const STRATEGIES=new Set(['indexed','bem','scoped-hash','utility']);
export const cssNamingStrategy=settings=>STRATEGIES.has(settings?.S144?.strategy)?settings.S144.strategy:'indexed';
export const exportTargetFormat=settings=>['web-components','react-vite','php-mariadb'].includes(settings?.S145?.format)?settings.S145.format:'vanilla';
function token(v,max=42){return String(v??'').normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,max).replace(/-+$/,'')||'item'}
function hash(value){let h=14695981039346656037n;for(const char of String(value)){h^=BigInt(char.codePointAt(0));h=BigInt.asUintN(64,h*1099511628211n)}return h.toString(16).padStart(16,'0')}
const pageKey=r=>String(r?.page?.id||r?.stem||r?.i||'page');
export function pageCssClass(record,settings){const mode=cssNamingStrategy(settings),id=hash(pageKey(record));if(mode==='bem')return 'zs-b-'+token(record.stem||record.page?.name,18)+'-'+id;if(mode==='scoped-hash')return 'zs-hp-'+id;if(mode==='utility')return 'zs-up-'+id;return 'zs-page-'+record.i;}
export function nodeClassPlan(record,elements,settings){const mode=cssNamingStrategy(settings),page=record.pageClass||pageCssClass(record,settings),used=new Set,map=new Map;for(const [i,e]of elements.entries()){const key=typeof e.id==='string'&&e.id?e.id:'generated-'+i;if(map.has(key))throw Error('Duplicate authored element identity');let base;const h=hash(pageKey(record)+'\u001f'+key);if(mode==='bem')base=page+'__'+token(e.type,12)+'-'+token(e.name||e.type,16)+'-'+h;else if(mode==='scoped-hash')base=page+'__'+h;else if(mode==='utility')base=page+'__'+h;else base='zs-p'+record.i+'-e'+i;let cls=base,n=2;while(used.has(cls))cls=base+'-'+n++;used.add(cls);map.set(key,cls);}return map}
// Each atom has the source declaration's ordinal. Sorting by scope and ordinal
// preserves shorthand/longhand order for each element, even when declarations
// are shared by many elements. Caller emits these before responsive overrides.
export function createUtilityCompiler(){const byKey=new Map,byClass=new Map;function add(scope,declarations){if(!['geometry','content'].includes(scope)||!declarations||typeof declarations!=='object'||Array.isArray(declarations))throw Error('Invalid trusted utility declarations');const result=[];let rank=0;for(const [property,raw]of Object.entries(declarations)){if(raw===undefined||raw===null||raw==='')continue;const value=String(raw);if(!/^(?:--[A-Za-z0-9_-]+|[a-z-]+)$/.test(property)||/[{};\u0000-\u001f\u007f]/.test(value))throw Error('Untrusted CSS declaration in utility compiler');const key=JSON.stringify([scope,rank,property,value]),known=byKey.get(key);if(known){result.push(known.className);rank++;continue}const prefix=scope==='geometry'?'g':'c',base='zs-u-'+prefix+'-'+token(property,24)+'-'+rank.toString(36)+'-'+hash(key);let className=base,n=2;while(byClass.has(className)&&byClass.get(className)!==key)className=base+'-'+n++;const entry={scope,rank,property,value,className};byKey.set(key,entry);byClass.set(className,key);result.push(className);rank++;}return result;}
 const rules=()=>[...byKey.values()].sort((a,b)=>(a.scope===b.scope?0:a.scope==='geometry'?-1:1)||a.rank-b.rank||a.className.localeCompare(b.className));return{add,css:()=>rules().map(r=>'.'+r.className+'{'+r.property+':'+r.value+';}').join('\n'),rules:()=>rules().map(r=>({...r}))};}
export const COMPONENT_TAG='zs-site-element';
export const COMPONENT_CSS='zs-site-element.zs-node{display:block;min-width:0}';
// Web Components are real registered elements. Light DOM remains semantic and
// accessible without JavaScript; a real open ShadowRoot slots that content,
// preserving existing document-level CSS, route anchors and visitor behavior.
export const COMPONENT_RUNTIME=`/* ZeroScript native Web Components target. No external dependencies. */
(() => {
 "use strict";
 if(!globalThis.customElements||typeof HTMLElement!=='function'||customElements.get('zs-site-element'))return;
 const editableTextTypes=new Set(['heading','text','button','link','badge']);
 class ZeroScriptSiteElement extends HTMLElement {
  static get observedAttributes(){return ['data-zs-text'];}
  connectedCallback(){if(!this.shadowRoot&&typeof this.attachShadow==='function'){const shadow=this.attachShadow({mode:'open'});shadow.append(document.createElement('slot'));}const value=this.getAttribute('data-zs-text');if(value!==null)this.setText(value);}
  get elementId(){return this.dataset.zsElement||'';}
  get elementType(){return this.dataset.zsType||'';}
  get contentElement(){return this.querySelector(':scope > .zs-content, :scope > .zs-motion > .zs-content');}
  get text(){return editableTextTypes.has(this.elementType)?this.contentElement?.textContent??'':'';}
  set text(value){this.setText(value);}
  setText(value){const node=this.contentElement;if(!node||!editableTextTypes.has(this.elementType)||typeof value!=='string')return false;const next=value.slice(0,20000);if(node.textContent===next)return true;node.textContent=next;this.dispatchEvent(new CustomEvent('zs-content-change',{bubbles:true,detail:{elementId:this.elementId,elementType:this.elementType}}));return true;}
  get visible(){return !this.hidden;}
  set visible(value){this.setVisible(value);}
  setVisible(value){if(typeof value!=='boolean')return false;this.hidden=!value;return true;}
  attributeChangedCallback(name,oldValue,newValue){if(name==='data-zs-text'&&newValue!==null&&newValue!==oldValue)this.setText(newValue);}
 }
 customElements.define('zs-site-element',ZeroScriptSiteElement);
})();
`;
export const COMPONENT_README=`# Native Web Components package

Open index.html with any modern browser. Static semantic content, CSS and navigation remain available without JavaScript. The local components.js upgrades each <zs-site-element> to a registered native custom element with an open ShadowRoot slot. It retains its authored light-DOM content so existing global CSS, native controls, local anchors and site-wide behavior remain intact. No CDN, build tool, framework or backend is required.

## Component API

Use document.querySelector('zs-site-element[data-zs-element="..."]') to access a generated component host. Its read-only elementId and elementType reflect the original author identity. contentElement returns the real semantic child. For heading, text, button, link and badge components, setText('New literal text') or assign .text; updates are text-only and emit a bubbling zs-content-change event. Set .visible = false or call setVisible(false) to hide the component, true to restore it. Unsupported text types return false without modifying content. The optional data-zs-text attribute provides declarative text updates for supported leaf types. Use normal DOM/CSS editing for other semantics.

This is a native Web Components export, not Tailwind, SCSS, React or a full-stack application. CSS is intentionally shared rather than hidden from the authored semantic light DOM.
`;
export function webComponentsPackage(settings){const enabled=exportTargetFormat(settings)==='web-components';return{enabled,tag:enabled?COMPONENT_TAG:'div',css:enabled?COMPONENT_CSS:'',files:enabled?new Map([['components.js',COMPONENT_RUNTIME],['COMPONENTS.md',COMPONENT_README]]):new Map,scriptFile:enabled?'components.js':''};}