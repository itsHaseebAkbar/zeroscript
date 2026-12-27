/* S128: choose complete independently emitted trusted runtime modules per
 * real exported route. Never tokenize/rewrite executable JavaScript. */
export const RUNTIME_PRUNING_SETTING=Object.freeze({id:'S128',label:'Unused JS module pruning',description:'Package only complete trusted runtime modules that a rendered page can use. Site-wide security, accessibility, privacy and other global behavior remain enabled; mixed shared modules remain intact.',status:'available',controls:[{key:'enabled',label:'Enable route runtime pruning',type:'checkbox',default:false}]});
export const runtimePruningEnabled=settings=>settings?.S128?.enabled===true;
const on=(s,id)=>s?.[id]?.enabled===true;
const bytes=v=>new TextEncoder().encode(v).length;
function needsModule(id,dom,s){
 const has=selector=>!!dom.querySelector(selector);
 // Test the exact generated markers, not element type guesses, to account
 // for linked/decorative/invalid images, hidden responsive sections, routes.
 switch(id){
 case'navigation':return has('a[data-zs-page-link]');
 case'entrance':return has('[data-zs-viewport-enter="true"]');
 case'widgets':return on(s,'S114')||on(s,'S120')||(on(s,'S118')&&has('img[data-zs-lightbox-image]'));
 case'design':return ['S061','S068','S074','S075'].some(k=>on(s,k))||((on(s,'S067')||on(s,'S073'))&&has('a[data-zs-page-link]'))||(on(s,'S072')&&has('img[src]'));
 // Global/future modules and unknown runtime dependencies are conservative.
 default:return true;
 }
}
export function compilePrunedRuntime({settings,pages,legacySharedScript}){
 if(!Array.isArray(pages)||!pages.length||pages.length>100||typeof legacySharedScript!=='string')throw Error('Invalid runtime pruning input');
 const seen=new Set(),sourceFiles=new Map(),files=new Map(),pageScripts=new Map(),reportPages=[];
 for(const p of pages){
  if(typeof p?.file!=='string'||!/^[a-zA-Z0-9_-]+\.html$/.test(p.file)||seen.has(p.file)||typeof p.dom?.querySelector!=='function'||!Array.isArray(p.modules))throw Error('Invalid rendered page for runtime pruning');
  seen.add(p.file);const kept=[],omitted=[],ids=new Set();
  for(const m of p.modules){
   if(typeof m?.id!=='string'||!m.id||ids.has(m.id)||typeof m.source!=='string')throw Error('Invalid or duplicate runtime module');
   ids.add(m.id);if(!m.source.trim())continue;
   if(needsModule(m.id,p.dom,settings))kept.push(m);else omitted.push(m);
  }
  // Keep exact source order and original module text; newline separates
  // complete IIFEs so pruning cannot splice executable statements together.
  const source=kept.map(m=>m.source).join('\n');
  let file=null;if(source){file=sourceFiles.get(source);if(!file){file='page-script-'+String(sourceFiles.size).padStart(3,'0')+'.js';sourceFiles.set(source,file);files.set(file,source)}}
  pageScripts.set(p.file,file);
  reportPages.push({file:p.file,script:file,before:bytes(legacySharedScript),after:bytes(source),kept:kept.map(m=>m.id),omitted:omitted.map(m=>({id:m.id,bytes:bytes(m.source)}))});
 }
 return {files,pageScripts,report:{originalSharedBytes:bytes(legacySharedScript),generatedTotalBytes:[...files.values()].reduce((sum,v)=>sum+bytes(v),0),pageDeliveredBytes:reportPages}};
}
