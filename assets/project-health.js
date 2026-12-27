import {assetReferences} from './project-asset-library.js';
import {inspectEmbeddedImage} from './embedded-media-slot.js';
import {inspectEmbeddedVideo} from './embedded-video-slot.js';
const size=value=>typeof value==='string'?new TextEncoder().encode(value).byteLength:value?.byteLength??0;
export function estimatePageHealth(project,pageId){
 const page=project?.pages?.find(p=>p.id===pageId);if(!page)throw Error('No active page.');
 const refs=assetReferences(project),memo=new Map(),all=new Set(),local=new Set(),relative=new Set(),unknown=new Set();let projectBytes=0,pageBytes=0,invalid=0;
 for(const r of refs){const key=String(r.video)+':'+r.value,isPage=r.scope==='page'&&r.pageId===pageId;if(!r.value.startsWith('data:')){if(isPage)relative.add(key);continue;}let bytes=memo.get(key);if(bytes===undefined){try{bytes=(r.video?inspectEmbeddedVideo(r.value):inspectEmbeddedImage(r.value)).bytes.length;}catch{bytes=null;}memo.set(key,bytes);}
  if(bytes===null){if(isPage)unknown.add(key);invalid++;continue;}if(!all.has(key)){all.add(key);projectBytes+=bytes;}if(isPage&&!local.has(key)){local.add(key);pageBytes+=bytes;}
 }
 const rootIds=new Set(page.elements.filter(e=>!e.parentId&&e.y<800&&e.y+e.h>0).map(e=>e.id));
 const largeRoots=new Set(refs.filter(r=>r.scope==='page'&&r.pageId===pageId&&rootIds.has(r.nodeId)&&(memo.get(String(r.video)+':'+r.value)||0)>=250*1024).map(r=>r.nodeId));
 const warnings=[];if(largeRoots.size)warnings.push(largeRoots.size+' root media layer(s) in the first 800 authored pixels contain an embedded asset of at least 250 KiB. Potential loading risk; responsive actual viewport and chosen format may differ.');
 if(relative.size||unknown.size)warnings.push('Some media bytes are unknown; the estimate excludes relative paths and invalid or unsupported data. No files are fetched.');
 if(project.settings?.S054?.enabled)warnings.push('A local font is enabled; font loading behavior can affect text rendering or layout. This does not measure CLS.');
 if(project.settings?.S140?.enabled)warnings.push('Authored export JavaScript may create additional requests or layout changes. Its runtime is not executed for this estimate.');
 if(project.settings?.S071?.enabled||project.settings?.S123?.enabled||project.settings?.S124?.enabled)warnings.push('Export may generate responsive/optimized media derivatives; their bytes are not estimated until actual export.');
 if(project.settings?.S111?.enabled||project.settings?.S112?.enabled)warnings.push('Shared header/footer projections can add rendered layers and assets; authored page metrics exclude those projected copies.');
 if(!warnings.length)warnings.push('No warnings from these limited rules. This is not a guarantee of performance or visual stability.');
 return {pageId,pageName:page.name,authoredLayers:page.elements.length,projectLayers:project.pages.reduce((n,p)=>n+p.elements.length,0),pageEmbeddedBytes:pageBytes,projectEmbeddedBytes:projectBytes,pageUniqueMedia:local.size,projectUniqueMedia:all.size,pageRelativeUnknown:relative.size,pageInvalidUnknown:unknown.size,invalidReferences:invalid,mediaRequestCandidates:local.size+relative.size,mediaRequestRange:[0,local.size+relative.size],warnings};
}
/* Count actual generated DOM URL attributes against final packaged files. No
 * resource requests, script execution, browser mounting, or extra compilation. */
export function summarizeExportPackage(files,blob,docs,{target='static'}={}){
 const bytes=[...files.values()].reduce((n,v)=>n+size(v),0);
 const paths=new Set(files.keys()),resolve=value=>{if(typeof value!=='string')return null;const p=value.trim().replace(/^\.\//,'');return paths.has(p)?p:paths.has('public/'+p)?'public/'+p:null;};
 const pages=docs.map(({file,dom})=>{const resources=new Set();let resourceAttributes=0;for(const n of dom.querySelectorAll('link[href],script[src],img[src],img[srcset],video[src],video[poster],audio[src],source[src],source[srcset],track[src]'))for(const attr of ['href','src','poster','srcset']){const value=n.getAttribute(attr);if(!value)continue;const parts=attr==='srcset'?value.split(',').map(x=>x.trim().split(/\s+/)[0]):[value];for(const p of parts){const path=resolve(p);if(path){resources.add(path);resourceAttributes++;}}}return {file,elementCount:dom.querySelectorAll('*').length,packagedResourceAttributes:resourceAttributes,uniquePackagedDomResources:resources.size,htmlBytes:files.has(file)?size(files.get(file)):null};});
 return {target,files:files.size,uncompressedBytes:bytes,zipBytes:blob.size,compiledPages:pages,scope:target==='react'?'Generated design DOM before React source transformation; exported HTML shell bytes only. React build not run.':'Generated static DOM before visitor scripts run. URL counts exclude CSS URLs and dynamic requests.'};
}
export const formatHealthBytes=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KiB':(n/1048576).toFixed(2)+' MiB';
