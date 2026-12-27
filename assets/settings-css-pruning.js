/* S127: compile only actual page-local geometry/motion + known static widget
 * class dependencies. Never parse/prune authored CSS or dynamic setting CSS. */
import {EXTRA_ELEMENT_CSS} from './element-expansion.js';
export const CSS_PRUNING_SETTING=Object.freeze({id:'S127',label:'Unused CSS tree-shaking',description:'Export shared base styles with only used semantic widget selectors and an ordered stylesheet per page for its actual element geometry, responsive rules and keyframes. Preview remains complete.',status:'available',controls:[{key:'enabled',label:'Enable page-specific CSS pruning',type:'checkbox',default:false}]});
export const cssPruningEnabled=settings=>settings?.S127?.enabled===true;
const utf8=new TextEncoder(),bytes=v=>utf8.encode(v).length;
const joinUnique=values=>[...new Set(values.filter(Boolean))].join('\n');
function classInventory(dom){
 if(!dom||typeof dom.querySelectorAll!=='function')throw Error('CSS pruning requires actual rendered DOM');
 const found=new Set();
 const take=node=>{const v=node.getAttribute?.('class');if(typeof v==='string')for(const cls of v.split(/\s+/))if(cls)found.add(cls)};
 take(dom);for(const node of dom.querySelectorAll('[class]'))take(node);return found;
}
// Parse only the fixed semantic stylesheet, retaining entire source if the
// grammar is unfamiliar. All dynamic selectors with a present root survive.
function scan(source,callback){
 let quote='',comment=false,escape=false,depth=0,open=-1,start=0,paren=0,bracket=0;
 for(let i=0;i<source.length;i++){
  const ch=source[i],next=source[i+1];
  if(comment){if(ch==='*'&&next==='/'){comment=false;i++}continue}
  if(quote){if(escape){escape=false;continue}if(ch==='\\'){escape=true;continue}if(ch===quote)quote='';continue}
  if(ch==='/'&&next==='*'){comment=true;i++;continue}
  if(ch==='"'||ch==="'"){quote=ch;continue}
  if(ch==='('){paren++;continue}if(ch===')'){if(--paren<0)return false;continue}
  if(ch==='['){bracket++;continue}if(ch===']'){if(--bracket<0)return false;continue}
  if(paren||bracket)continue;
  if(ch==='{'&&depth++===0)open=i;
  else if(ch==='}') {if(depth<=0)return false;if(--depth===0){callback(source.slice(start,open),source.slice(open,i+1));start=i+1;open=-1;}}
 }
 return !quote&&!comment&&!depth&&!paren&&!bracket&&!source.slice(start).trim();
}
function selectorParts(text){
 const parts=[];let start=0,p=0,b=0,quote='',escaped=false;
 for(let i=0;i<text.length;i++){
  const ch=text[i];if(quote){if(escaped){escaped=false;continue}if(ch==='\\'){escaped=true;continue}if(ch===quote)quote='';continue}
  // Conservative: unexpected comment/escape at selector level means preserve.
  if(ch==='\\'||(ch==='/'&&text[i+1]==='*'))return null;
  if(ch==='"'||ch==="'"){quote=ch;continue}
  if(ch==='(')p++;else if(ch===')')p--;else if(ch==='[')b++;else if(ch===']')b--;
  if(p<0||b<0)return null;if(ch===','&&!p&&!b){parts.push(text.slice(start,i).trim());start=i+1;}
 }
 if(p||b||quote)return null;parts.push(text.slice(start).trim());return parts.every(Boolean)?parts:null;
}
function pruneSemanticCss(classes){
 const parts=[];let removedRules=0,removedSelectors=0;
 const ok=scan(EXTRA_ELEMENT_CSS,(selectors,body)=>{
  const list=selectorParts(selectors);
  if(!list||selectors.trim().startsWith('@')){parts.push(selectors+body);return}
  const kept=list.filter(sel=>{
   // The first positive class is mandatory for every selector branch.
   // Attribute/hover/focus/:is/:not state is NEVER evaluated against current
   // snapshot, and unknown selectors are always retained.
   const required=sel.match(/^\.(zs-extra(?:-[a-z0-9-]+)?)(?=$|[^a-zA-Z0-9_-])/i)?.[1];
   return !required||classes.has(required);
  });
  removedSelectors+=list.length-kept.length;
  if(!kept.length){removedRules++;return}
  parts.push(kept.length===list.length?selectors+body:kept.join(',')+body);
 });
 if(!ok)return {css:EXTRA_ELEMENT_CSS,removedRules:0,removedSelectors:0,conservativeFallback:true};
 return {css:parts.join('\n')+'\n',removedRules,removedSelectors,conservativeFallback:false};
}
/**
 * Inputs: exact trusted shared base CSS (without EXTRA_ELEMENT_CSS), and each
 * exporter's rendered page document/main, recorded local CSS and settings.
 * Preserve original cascade: shared prelude/base/extra -> page geometry/style
 * and animation -> all known settings tail. All paths at ZIP root so relative
 * packaged media/font references stay unchanged. Alias pages use source route's
 * link list, not additional CSS. Preview is unchanged.
 */
export function compilePrunedStyles({baseCss,pages}){
 if(typeof baseCss!=='string'||baseCss.includes(EXTRA_ELEMENT_CSS)||!Array.isArray(pages)||!pages.length||pages.length>100)throw Error('Invalid CSS pruning input');
 const classes=new Set,seen=new Set;
 for(const p of pages){
  if(typeof p?.file!=='string'||!/^[a-zA-Z0-9_-]+\.html$/.test(p.file)||seen.has(p.file)||typeof p.css!=='string'||typeof(p.preludeCss??'')!=='string'||typeof(p.settingsCss??'')!=='string')throw Error('Invalid compiled page input');
  seen.add(p.file);for(const c of classInventory(p.dom))classes.add(c);
 }
 const semantic=pruneSemanticCss(classes),prelude=joinUnique(pages.map(p=>p.preludeCss)),tail=joinUnique(pages.map(p=>p.settingsCss));
 const common=prelude+'\n'+baseCss+'\n'+semantic.css,files=new Map([['styles.css',common]]),pageStyles=new Map;
 if(tail)files.set('site-settings.css',tail+'\n');
 const baseline=prelude+'\n'+baseCss+'\n'+EXTRA_ELEMENT_CSS+'\n'+pages.map(p=>p.css).join('\n')+'\n'+tail+'\n';
 const baselineBytes=bytes(baseline),pageDeliveredBytes=[];
 for(let i=0;i<pages.length;i++){
  const p=pages[i],filename='page-'+String(i).padStart(3,'0')+'.css';
  files.set(filename,p.css+'\n');const links=['styles.css',filename,...(tail?['site-settings.css']:[])];pageStyles.set(p.file,links);
  pageDeliveredBytes.push({file:p.file,before:baselineBytes,after:links.reduce((sum,path)=>sum+bytes(files.get(path)),0)});
 }
 return {files,pageStyles,report:{originalSharedBytes:baselineBytes,generatedTotalBytes:[...files.values()].reduce((sum,v)=>sum+bytes(v),0),removedSemanticRules:semantic.removedRules,removedSemanticSelectors:semantic.removedSelectors,semanticConservativeFallback:semantic.conservativeFallback,pageDeliveredBytes}};
}

