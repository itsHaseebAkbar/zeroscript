/* Shared static-site performance settings. No third-party requests, editor workers,
 * claimed compression, or arbitrary source rewriting. The exporter supplies its
 * actual route index and bundled asset paths. */
const check=(key,label,defaultValue=false)=>({key,label,type:'checkbox',default:defaultValue});
const number=(key,label,defaultValue,min,max,step=1)=>({key,label,type:'number',default:defaultValue,min,max,step});
const text=(key,label,defaultValue='',maxLength=128)=>({key,label,type:'text',default:defaultValue,maxLength});
const available=(id,label,description,controls)=>({id,label,description,status:'available',controls});
const unsupported=(id,label,reason)=>({id,label,description:reason,status:'unsupported',reason,controls:[]});
export const PERFORMANCE_SETTINGS=Object.freeze([
 available('S121','Auto-Lazy Load Images','Lazy-load images whose authored top is below the chosen cutoff; the selected critical image remains eager.',[check('enabled','Enable lazy loading'),number('threshold','Authored vertical cutoff (CSS px)',800,200,4000,50)]),
 available('S122','Preload Critical Hero Image','Select an authored image by its element ID, or leave blank for the first valid image per page. Export emits a real image preload and high fetch priority.',[check('enabled','Preload critical image'),text('elementId','Image element ID (optional)')]),
 unsupported('S123','Auto WebP / AVIF Conversion','A real image transcoding pipeline is required; the current exporter preserves original local bytes.'),
 unsupported('S124','Responsive srcset Generation','Requires real resized, separately packaged image variants and width descriptors.'),
 available('S125','Deferred JS Execution','Place static scripts in the head with defer, or at the end of the body. Both preserve DOM availability.',[check('enabled','Defer script from the head',true)]),
 unsupported('S126','Inline Critical Above-Fold CSS','Reliable critical CSS requires breakpoint-aware extraction; no approximate duplicated full stylesheet.'),
 unsupported('S127','Unused CSS Tree-Shaking','Generated geometry is already per element; selective shared-style pruning needs a validated dependency graph.'),
 unsupported('S128','Unused JS Module Pruning','The current local runtime is monolithic rather than independently resolved widget modules.'),
 unsupported('S129','HTML / CSS / JS Minification','Requires a real safe syntax-aware minifier; whitespace stripping could alter authored text or scripts.'),
 available('S130','Remove HTML Comments on Build','Remove actual HTML comment nodes from exported pages. Author text and script strings are not altered.',[check('enabled','Remove HTML comments on export')]),
 unsupported('S131','Disable Emoji Polyfill Scripts','No emoji polyfill is shipped or requested by the existing exporter; native emoji is already the fixed default.'),
 unsupported('S132','Inline Small SVG Optimization','Requires an actual indexed SVG sanitizer and optimizer; unsafe SVG input remains unsupported.'),
 unsupported('S133','DNS Prefetch & Preconnect','The local-first exporter has no authorized remote font/API dependencies; it does not issue speculative external DNS/network requests.'),
 available('S134','Offline Service Worker (PWA)','Optional standalone static-export cache scoped to that site on HTTPS or localhost. Requires one successful online/served visit. No editor/Preview registration; no file:// support.',[check('enabled','Cache standalone exported website')]),
 available('S135','Static Search Index Generator','Emit a local search-index.json of actual authored, visible textual content and page routes. This creates an index, not a search widget.',[check('enabled','Generate search index')])
]);
const settingsFor=(s,id)=>s&&Object.hasOwn(s,id)&&s[id]&&typeof s[id]==='object'&&!Array.isArray(s[id])?s[id]:{};
const on=(s,id,fallback=false)=>typeof settingsFor(s,id).enabled==='boolean'?settingsFor(s,id).enabled:fallback;
const bounded=(v,d,min,max)=>typeof v==='number'&&Number.isFinite(v)?Math.min(max,Math.max(min,Math.round(v))):d;
const esc=s=>String(s).replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v]));
const safePath=v=>typeof v==='string'&&v.length<=1024&&/^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_. -]+)*\.[A-Za-z0-9]+$/.test(v)&&!v.split('/').some(x=>x==='.'||x==='..');
import {decodeCanonicalSvgData,SAFE_SVG_PREFIX} from './settings-svg.js';
const safeVector=v=>{if(typeof v!=='string')return false;if(/^assets\/media-[0-9]+\.svg$/.test(v))return true;if(!v.startsWith(SAFE_SVG_PREFIX))return false;try{decodeCanonicalSvgData(v);return true}catch{return false}};
const localImage=v=>safeVector(v)||typeof v==='string'&&v.length<=2200000&&((safePath(v)&&/\.(png|jpe?g|webp|gif)$/i.test(v))||/^data:image\/(?:png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(v));
const images=page=>(page?.elements||[]).filter(e=>['image','figure'].includes(e?.type)&&localImage(e?.content?.src));
export function criticalImage(page,settings){if(!on(settings,'S122'))return null;const candidates=images(page),cfg=settingsFor(settings,'S122'),id=typeof cfg.elementId==='string'?cfg.elementId.trim():'';return id?candidates.find(e=>e.id===id)||null:candidates[0]||null;}
function authoredTop(page,e){const byId=new Map((page?.elements||[]).map(n=>[n.id,n])),seen=new Set();let y=0;for(let n=e;n&&!seen.has(n.id);n=byId.get(n.parentId)){seen.add(n.id);if(typeof n.y==='number'&&Number.isFinite(n.y))y+=n.y;}return y;}
export function applyPerformanceElement(node,element,ctx){if(!node||!element||!['image','figure'].includes(element.type)||!localImage(element.content?.src))return;const img=String(node.tagName).toUpperCase()==='IMG'?node:node.querySelector?.('img');if(!img)return;const s=ctx?.settings,critical=criticalImage(ctx?.page,s);if(critical?.id===element.id){img.setAttribute('loading','eager');img.setAttribute('fetchpriority','high');return;}if(on(s,'S121')){const threshold=bounded(settingsFor(s,'S121').threshold,800,200,4000);if(authoredTop(ctx.page,element)>=threshold){img.setAttribute('loading','lazy');img.setAttribute('decoding','async');}else{img.setAttribute('loading','eager');}}}
export function performanceScriptPlacement(settings){return on(settings,'S125',true)?'head-defer':'body-end';}
const OFFLINE_REGISTRATION=`(() => {\n  if (!document.querySelector('meta[name="zs-standalone-offline"][content="enabled"]')) return;\n  if (!('serviceWorker' in navigator) || !window.isSecureContext || !/^https?:$/.test(location.protocol) || /\\.php(?:$|\\/)/i.test(location.pathname)) return;\n  const scope = new URL('./', location.href);\n  const worker = new URL('service-worker.js', scope);\n  if (scope.origin !== location.origin || worker.origin !== location.origin) return;\n  navigator.serviceWorker.register(worker.href, {scope:scope.href}).catch(error => console.warn('ZeroScript offline cache could not be enabled.', error));\n})();`;
const OFFLINE_DISABLE=`(() => {\n  if (!document.querySelector('meta[name="zs-standalone-offline"][content="disabled"]') || !('serviceWorker' in navigator) || !('caches' in window) || !window.isSecureContext || !/^https?:$/.test(location.protocol) || /\\.php(?:$|\\/)/i.test(location.pathname)) return;\n  const scope = new URL('./', location.href), worker = new URL('service-worker.js', scope);\n  if (scope.origin !== location.origin || worker.origin !== location.origin) return;\n  const prefix = 'zeroscript-offline-v1:' + encodeURIComponent(scope.href) + ':';\n  caches.keys().then(async keys => {\n    const owned = keys.filter(key => key.startsWith(prefix));\n    if (!owned.length) return;\n    const registration = await navigator.serviceWorker.getRegistration(scope.href);\n    if (registration && registration.scope === scope.href && [registration.active,registration.waiting,registration.installing].filter(Boolean).every(value => value.scriptURL === worker.href)) await registration.unregister();\n    await Promise.all(owned.map(key => caches.delete(key)));\n  }).catch(error => console.warn('ZeroScript offline cache cleanup could not finish.', error));\n})();`;
export function performanceSettingsOutput(ctx){const out={head:'',css:'',before:'',after:'',script:'',files:new Map(),htmlAttrs:{}};const s=ctx?.settings,critical=criticalImage(ctx?.page,s);if(critical){const src=critical.content.src; // Avoid duplicating large embedded data in HTML; export has packaged paths.
 if(safePath(src))out.head+='<link rel="preload" as="image" href="'+esc(src)+'" fetchpriority="high">\n';}
 if(ctx?.mode==='export'&&on(s,'S134')){out.head+='<meta name="zs-standalone-offline" content="enabled">\n';out.script=OFFLINE_REGISTRATION;}else if(ctx?.mode==='export'&&typeof settingsFor(s,'S134').enabled==='boolean'&&settingsFor(s,'S134').enabled===false){out.head+='<meta name="zs-standalone-offline" content="disabled">\n';out.script=OFFLINE_DISABLE;}
 return out;}
// DOM removal, not regex: comments embedded in visible text/script strings remain intact.
export function removePerformanceHtmlComments(doc,settings){if(!on(settings,'S130')||!doc?.createTreeWalker)return 0;const iterator=doc.createTreeWalker(doc,128),found=[];let node;while((node=iterator.nextNode()))found.push(node);for(const comment of found)comment.remove();return found.length;}
const contentKeys=['title','text','caption','label','valueText','headers','itemsText'];
const searchable=new Set(['heading','text','button','link','list','card','quote','code-block','definition-list','data-table','figure','badge','alert','progress','meter','rating','statistic','pricing-card','testimonial','feature-card','callout','accordion','breadcrumbs','navigation','checklist','timeline','steps','bar-chart','address']);
const compact=v=>typeof v==='string'?v.replace(/\s+/g,' ').trim():'';
export function performanceSearchIndex(project,index){if(!Array.isArray(index?.pages))throw Error('Search requires the exporter route index');return {schemaVersion:1,pages:index.pages.map(r=>{if(!safePath(r?.file)||!/\.html$/i.test(r.file))throw Error('Invalid search route');const parts=[];for(const e of r.page?.elements||[]){if(!searchable.has(e?.type))continue;for(const k of contentKeys){const t=compact(e.content?.[k]);if(t)parts.push(t.slice(0,4000));if(parts.length>=1000)break;}if(parts.length>=1000)break;}return {title:compact(r.page?.name).slice(0,255)||'Page',url:r.file,text:parts.join(' ').slice(0,100000)};})};}
function packageFingerprint(files,names){let h=2166136261;const add=n=>{h=Math.imul(h^n,16777619)>>>0};for(const key of names){for(let i=0;i<key.length;i++)add(key.charCodeAt(i));const v=files.get(key);if(typeof v==='string'){for(let i=0;i<v.length;i++)add(v.charCodeAt(i));}else if(v instanceof Uint8Array){for(let i=0;i<v.length;i++)add(v[i]);}else throw Error('Unsupported offline package file');add(0);}return h.toString(16).padStart(8,'0');}
export function performanceServiceWorker(files){const names=[...files.keys()].filter(k=>safePath(k)&&/\.(html|css|js|json|png|jpe?g|webp|gif|mp4|webm|woff2?)$/i.test(k)&&k!=='service-worker.js').sort();if(!names.includes('index.html'))throw Error('Offline export requires index.html');const fingerprint=packageFingerprint(files,names);return `/* ZeroScript: optional scoped static offline cache. */
const PREFIX = 'zeroscript-offline-v1:' + encodeURIComponent(self.registration.scope) + ':';
const CACHE = PREFIX + ${JSON.stringify(fingerprint)};
const FILES = ${JSON.stringify(names)};
const ALLOWED = new Set(FILES.map(file => new URL(file, self.registration.scope).href));
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll([...ALLOWED]))));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key))))));
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || event.request.headers.has('Range')) return;
  let key = event.request.url;
  const scopeRoot = new URL('./', self.registration.scope).href;
  if (key === scopeRoot) key = new URL('index.html', scopeRoot).href;
  if (!ALLOWED.has(key)) return;
  // Never cache a remote origin, request with a query, or an unlisted route.
  // Network first so a redeployed site can disable or update offline support.
  event.respondWith(fetch(event.request).catch(async () => (await (await caches.open(CACHE)).match(key)) || Response.error()));
});\n`;}
/** Mutates and returns the exporter's actual file Map after all normal files are created. */
export function performancePackage(files,ctx){if(!(files instanceof Map))throw Error('Export files must be a Map');if(ctx?.mode&&ctx.mode!=='export')return files;const s=ctx?.settings;if(on(s,'S135'))files.set('search-index.json',JSON.stringify(performanceSearchIndex(ctx.project,ctx.index),null,2)+'\n');if(on(s,'S130')&&typeof DOMParser==='function'){for(const [name,html]of files){if(!/\.html$/i.test(name)||typeof html!=='string')continue;const doc=new DOMParser().parseFromString(html,'text/html');if(removePerformanceHtmlComments(doc,s))files.set(name,'<!doctype html>\n'+doc.documentElement.outerHTML);}}if(on(s,'S134'))files.set('service-worker.js',performanceServiceWorker(files));return files;}

