/* Editable React/Vite multi-page target from the trusted generated DOM.
 * No HTML-string injection into React; every recognized node is real JSX.
 * No dependency installation or build service. Static targets are separate.
 */
export const REACT_FORMAT='react-vite';
export function reactExportEnabled(settings){return settings?.S145?.format===REACT_FORMAT;}
const HTAGS=new Set('main section article aside header footer nav div span p h1 h2 h3 h4 h5 h6 a button img picture source video audio track figure figcaption hr ul ol li dl dt dd blockquote cite q pre code kbd samp small strong b em i u s mark sub sup time address table caption thead tbody tfoot tr th td colgroup col details summary label input textarea select option optgroup fieldset legend form output progress meter dialog canvas br wbr abbr data'.split(' '));
const STAGS=new Set('svg defs g path circle ellipse rect line polyline polygon text tspan textPath title desc linearGradient radialGradient stop clipPath mask filter feColorMatrix feComponentTransfer feFuncR feFuncG feFuncB feFuncA feOffset feBlend feComposite feTurbulence feDisplacementMap feGaussianBlur feFlood feMerge feMergeNode feDropShadow feMorphology feTile feImage use symbol pattern'.split(' '));
const VOID=new Set('img source track hr input br wbr col'.split(' '));
const BOOLEAN=new Set('allowfullscreen async autofocus autoplay checked controls default defer disabled formnovalidate hidden inert ismap itemscope loop multiple muted nomodule novalidate open playsinline readonly required reversed selected'.split(' '));
const HTML_NAMES=Object.freeze({class:'className',for:'htmlFor',tabindex:'tabIndex',readonly:'readOnly',maxlength:'maxLength',minlength:'minLength',autocomplete:'autoComplete',autofocus:'autoFocus',autoplay:'autoPlay',playsinline:'playsInline',acceptcharset:'acceptCharset',srcset:'srcSet',crossorigin:'crossOrigin',referrerpolicy:'referrerPolicy',fetchpriority:'fetchPriority',colspan:'colSpan',rowspan:'rowSpan',cellpadding:'cellPadding',cellspacing:'cellSpacing',formaction:'formAction',formenctype:'formEncType',formmethod:'formMethod',formnovalidate:'formNoValidate',formtarget:'formTarget',novalidate:'noValidate',allowfullscreen:'allowFullScreen',nomodule:'noModule',itemprop:'itemProp',itemtype:'itemType',itemscope:'itemScope',inputmode:'inputMode',enterkeyhint:'enterKeyHint',spellcheck:'spellCheck',contenteditable:'contentEditable',draggable:'draggable',datetime:'dateTime',usemap:'useMap',ismap:'isMap',charset:'charSet','http-equiv':'httpEquiv'});
const SVG_NAMES=Object.freeze({'class':'className','xlink:href':'xlinkHref','xml:space':'xmlSpace','xml:lang':'xmlLang','xmlns:xlink':'xmlnsXlink','color-interpolation-filters':'colorInterpolationFilters','stroke-width':'strokeWidth','stroke-linecap':'strokeLinecap','stroke-linejoin':'strokeLinejoin','stroke-dasharray':'strokeDasharray','stroke-dashoffset':'strokeDashoffset','fill-rule':'fillRule','clip-rule':'clipRule','clip-path':'clipPath','fill-opacity':'fillOpacity','stroke-opacity':'strokeOpacity','stop-color':'stopColor','stop-opacity':'stopOpacity','font-size':'fontSize','text-anchor':'textAnchor','dominant-baseline':'dominantBaseline','alignment-baseline':'alignmentBaseline','vector-effect':'vectorEffect'});
const ATTR=/^(?:[a-zA-Z_][a-zA-Z0-9_.:-]*|data-[a-zA-Z0-9_-]+|aria-[a-zA-Z0-9_-]+)$/;
const PROP=/^[A-Za-z_$][A-Za-z0-9_$]*$/;
const PATH=/^(?:[A-Za-z0-9][A-Za-z0-9_.-]*\/)*[A-Za-z0-9][A-Za-z0-9_.-]*$/;
const pagePath=/^[a-z0-9][a-z0-9_-]{0,100}\.html$/i;
const jsValue=v=>JSON.stringify(v).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
const camel=s=>s.replace(/-([a-z])/g,(_,x)=>x.toUpperCase());
const cssProp=s=>s.startsWith('--')?s:s.startsWith('-ms-')?'ms'+camel(s.slice(3)):s.startsWith('-')?camel(s):camel(s);
const safeLocal=s=>typeof s==='string'&&PATH.test(s)&&!s.split('/').some(x=>x==='.'||x==='..');
const safeHref=v=>typeof v==='string'&&!/[\u0000-\u0020\\<>]/.test(v)&&(/^(?:https?:\/\/|mailto:|tel:|#)/i.test(v)||safeLocal(v.split('#')[0]));
const safeResource=v=>typeof v==='string'&&(safeLocal(v)||/^#[A-Za-z0-9_-]+$/.test(v)||/^data:(?:image\/(?:png|jpeg|gif|webp)|video\/(?:mp4|webm)|audio\/(?:wav|mpeg|ogg));base64,[A-Za-z0-9+/=]+$/i.test(v));
function styleObject(node){
 const out={};for(let i=0;i<(node.style?.length||0);i++){const name=node.style.item?.(i)||node.style[i],value=node.style.getPropertyValue(name);if(!name||!value)continue;
  if(node.style.getPropertyPriority(name))throw Error('React export cannot preserve an inline !important declaration.');
  if(!/^(?:--[A-Za-z0-9_-]+|[a-z-]+)$/.test(name)||/[<>\u0000-\u001f]/.test(value)||/(?:javascript:|expression\s*\(|@import|https?:\/\/|file:|blob:|\/\/)/i.test(value))throw Error('Unsupported inline style in React export.');
  for(const m of value.matchAll(/url\(\s*["']?([^)"']+)["']?\s*\)/gi))if(!safeResource(m[1].trim()))throw Error('Unsupported inline resource style in React export.');
  out[cssProp(name)]=value;
 }return out;
}
function propName(name,svg){if(name.startsWith('data-')||name.startsWith('aria-'))return name;if(svg)return SVG_NAMES[name]||camel(name);return HTML_NAMES[name.toLowerCase()]||name;}
function elementProps(node,tag,svg){
 const props=new Map();
 for(const a of node.attributes||[]){const name=a.name,value=a.value,lower=name.toLowerCase();
  if(!ATTR.test(name)||/^on/i.test(name)||['dangerouslysetinnerhtml','innerhtml','ref','key','suppresshydrationwarning'].includes(lower))throw Error('Unsupported or executable attribute in React export: '+name);
  if(lower==='style'){const styles=styleObject(node);if(Object.keys(styles).length)props.set('style',styles);continue;}
  if(['value','checked'].includes(lower)&&tag==='input'||lower==='selected'&&tag==='option'||lower==='value'&&tag==='select'||lower==='value'&&tag==='textarea')continue;
  if(['src','poster','xlink:href'].includes(lower)&&/^data:image\/svg\+xml/i.test(value))throw Error('React export does not support inline SVG data. Disable S132 or use a packaged local SVG asset.');if(['src','poster','xlink:href'].includes(lower)&&!safeResource(value))throw Error('Unsupported media resource in React export.');
  if(lower==='href'&&!(svg?safeResource(value):safeHref(value)))throw Error('Unsupported link in React export.');
  if(lower==='srcset'){for(const part of value.split(',')){const resource=part.trim().split(/\s+/)[0];if(!safeLocal(resource))throw Error('Unsupported srcset resource in React export.');}}
  if(['action','formaction'].includes(lower)&&value!==''&&value!=='#'&&!safeLocal(value.split('?')[0]))throw Error('Unsupported form action in React export.');
  const key=propName(name,svg);if(!/^(?:[A-Za-z_$][A-Za-z0-9_$]*|data-[A-Za-z0-9_-]+|aria-[A-Za-z0-9_-]+)$/.test(key))throw Error('Unsupported React property: '+key);
  props.set(key,lower==='inert'?'':BOOLEAN.has(lower)?true:value);
 }
 if(tag==='input'){const type=String(node.type||node.getAttribute?.('type')||'text').toLowerCase();if(type==='checkbox'||type==='radio')props.set('defaultChecked',!!node.checked);if(type!=='password'&&type!=='file'&&typeof node.value==='string'&&node.value!=='')props.set('defaultValue',node.value);}
 if(tag==='textarea')props.set('defaultValue',typeof node.value==='string'?node.value:node.textContent||'');
 if(tag==='select'){const chosen=[...(node.options||[])].filter(x=>x.selected).map(x=>String(x.value));if(chosen.length)props.set('defaultValue',node.multiple?chosen:chosen[0]);}
 return props;
}
const jsxAttrs=props=>[...props].map(([key,value])=>' '+key+'={'+jsValue(value)+'}').join('');
function convert(node,ctx,depth=0){
 if(depth>128)throw Error('React JSX nesting exceeds 128 levels.');
 if(node.nodeType===3)return node.nodeValue?'{'+jsValue(node.nodeValue)+'}':'';
 if(node.nodeType===8)return '';
 if(node.nodeType!==1)throw Error('Unsupported DOM node in React export.');
 const tag=node.localName||String(node.tagName).toLowerCase(),svg=node.namespaceURI==='http://www.w3.org/2000/svg'||ctx.svg;
 if(tag==='script'||tag==='noscript')throw Error('Executable/noscript markup cannot be nested in React content.');
 if(!(svg?STAGS:HTAGS).has(tag))throw Error('Unsupported semantic tag in React export: '+tag);
 ctx.count.value++;if(ctx.count.value>30000)throw Error('React JSX node limit exceeded.');
 const attrs=jsxAttrs(elementProps(node,tag,svg));
 if(VOID.has(tag)||tag==='textarea')return '<'+tag+attrs+' />';
 const children=[...(node.childNodes||[])].map(n=>convert(n,{...ctx,svg},depth+1)).join('');
 return '<'+tag+attrs+'>'+children+'</'+tag+'>';
}
export function generatedNodeToJsx(node){return convert(node,{svg:false,count:{value:0}});}
function esc(v){return String(v).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function shellAttrs(node){let out='';for(const a of node.attributes||[]){if(!ATTR.test(a.name)||/^on/i.test(a.name)||a.name.toLowerCase()==='style')throw Error('Unsupported HTML shell attribute.');out+=' '+a.name+'="'+esc(a.value)+'"';}return out;}
function headFor(page,files){
 const doc=page.dom||page.doc,head=doc.head.cloneNode(true),visitor=page.script?.parentNode?(page.script.getAttribute('src')||''):'';
 if(visitor&&(!safeLocal(visitor)||!files.has(visitor)||visitor==='scripts/global-custom.js'))throw Error('Unsupported generated visitor runtime path.');
 for(const tag of [...head.querySelectorAll('script')]){const src=tag.getAttribute('src');
  if(src===visitor&&visitor){tag.remove();continue;}
  if(src==='site-head.js'&&files.has(src)){tag.setAttribute('src','/site-head.js');continue;}
  if(!src&&tag.getAttribute('type')==='application/ld+json')continue;
  throw Error('React export does not support custom or unknown head scripts.');
 }
 for(const link of [...head.querySelectorAll('link')]){
  const href=link.getAttribute('href')||'',rel=(link.getAttribute('rel')||'').toLowerCase();
  if(['stylesheet','icon','apple-touch-icon','manifest','preload','modulepreload'].includes(rel)&&href){
   if(/^data:image\/svg\+xml/i.test(href))throw Error('React export does not support inline SVG data head resources. Disable S132.');if(href.startsWith('data:')&&rel==='icon')continue;
   if(!safeLocal(href)||!files.has(href))throw Error('React export requires packaged local head resources: '+href);
   link.setAttribute('href','/'+href);
  }
 }
 return {head:head.outerHTML,visitor};
}
const BOOTSTRAP=`import React from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';

// Body is the intentional root: authored direct-child CSS, document landmarks,
// fixed overlays and generated visitor-runtime selectors retain their topology.
export function mount(Page, runtimePath) {
  const root = createRoot(document.body);
  flushSync(() => root.render(<Page />));
  if (!runtimePath) return;
  const url = new URL(runtimePath, document.baseURI);
  if (url.origin !== location.origin) throw new Error('Unexpected visitor runtime origin');
  const script = document.createElement('script');
  script.src = url.href;
  script.async = false;
  document.head.append(script);
}
`;
const PACKAGE=JSON.stringify({name:'zeroscript-react-export',version:'1.0.0',private:true,type:'module',scripts:{dev:'vite',build:'vite build',preview:'vite preview'},dependencies:{react:'^18.3.1','react-dom':'^18.3.1'},devDependencies:{vite:'^5.4.0'}},null,2)+'\n';
const README=`# Editable React / Vite export
This is a real multi-page React source project, not an HTML blob embedded in a component.
Each src/pages/*.jsx file contains the generated semantic JSX tree. src/bootstrap.jsx mounts the page and only then loads its generated local visitor runtime. CSS, media, early theme initialization and optional generated metadata remain editable public files. Local links keep the same HTML filenames; each is a distinct Vite entry, not an opaque single-page router.

Requirements: install Node.js/npm yourself, then run npm install, npm run dev or npm run build. npm run preview serves the built dist folder. The exported source does not bundle node_modules or contact a dependency service by itself. Use production build for strict CSP settings; Vite development hot reload may require additional local dev policy. This package uses React 18 and Vite 5-compatible dependency ranges, with no generated lockfile; npm install resolves and records them on your machine. Build verification requires these dependencies to be available.

The React entry requires JavaScript; no-JavaScript users see the explicit fallback notice, not the authored full React tree. Static Vanilla and Native Web Components remain separate no-build/no-JS choices. Custom arbitrary JavaScript and unsupported executable markup are refused for React export. Native fields retain default values and actual semantic controls; no backend is added. Authored source remains editable and the original ZeroScript project is unchanged.
`;
/** Integrate after generated styles/runtime/assets and compiled DOMs are finalized.
 * Does not mutate the existing files map or detached documents.
 */
export function reactPackage({documents,files,project,settings}={}){
 if(!reactExportEnabled(settings))return {enabled:false,files};
 if(!(files instanceof Map)||!Array.isArray(documents)||!documents.length||documents.length>100)throw Error('React export requires complete generated page documents.');
 if(settings?.S134?.enabled)throw Error('React export does not support static offline service-worker caching. Disable S134 before exporting.');if(settings?.S140?.enabled||files.has('scripts/global-custom.js'))throw Error('Disable author custom JavaScript before generating the React target.');
 const out=new Map(),pageFiles=new Set(),entries=[],notes=[];
 for(const page of documents){
  const file=page.file,doc=page.dom||page.doc;if(!pagePath.test(file)||pageFiles.has(file)||!doc?.body||!doc?.head)throw Error('Invalid React page document.');pageFiles.add(file);
  const i=entries.length,entry='src/pages/page-'+String(i).padStart(3,'0')+'.jsx',h=headFor(page,files),count={value:0},body=[],noscript=[];
  for(const child of [...doc.body.childNodes]){
   if(child.nodeType===1&&child.localName==='script'){if(h.visitor&&child.getAttribute('src')===h.visitor)continue;throw Error('React export does not support unknown body scripts.');}
   if(child.nodeType===1&&child.localName==='noscript'){noscript.push(child.outerHTML);continue;}
   body.push(convert(child,{svg:false,count}));
  }
  if(!count.value)throw Error('React page has no recognized semantic elements.');
  const jsx="import React from 'react';\nimport {mount} from '../bootstrap.jsx';\n\nexport default function Page(){\n  return (<>"+body.join('')+"</>);\n}\n\nmount(Page,"+jsValue(h.visitor)+");\n";
  out.set(entry,jsx);
  // Keep generated metadata/head source; entry is a module and runtime is loaded
  // only after React has mounted the actual semantic content tree.
  const shell='<!doctype html>\n<html'+shellAttrs(doc.documentElement)+'>'+h.head.replace(/<\/head>$/i,'<script type="module" src="/'+entry+'"></script></head>')+'<body'+shellAttrs(doc.body)+'>'+('<noscript><p>This React website requires JavaScript.</p></noscript>'+noscript.join(''))+'</body></html>\n';
  out.set(file,shell);entries.push({file,entry,nodes:count.value});
 }
 for(const [name,value]of files){
  if(pageFiles.has(name))continue;if(!safeLocal(name))throw Error('Invalid generated React package path.');
  if(name==='README.txt'||/report\.json$|^media-derivatives\.json$|\.md$/i.test(name)){out.set(name,value);continue;}
  out.set('public/'+name,value);
 }
 out.set('src/bootstrap.jsx',BOOTSTRAP);out.set('package.json',PACKAGE);
 const input=entries.map((e,i)=>'    page'+i+':resolve(root,'+jsValue(e.file)+')').join(',\n');
 out.set('vite.config.js',"import {defineConfig} from 'vite';\nimport {resolve} from 'node:path';\nimport {fileURLToPath} from 'node:url';\nconst root=fileURLToPath(new URL('.',import.meta.url));\nexport default defineConfig({base:'./',publicDir:'public',build:{rollupOptions:{input:{\n"+input+"\n}}}});\n");
 out.set('REACT.md',README);out.set('react-export-report.json',JSON.stringify({target:REACT_FORMAT,entries,build:'Requires user-installed dependencies; not built by exporter.',notes},null,2)+'\n');
 return {enabled:true,files:out,entries};
}
