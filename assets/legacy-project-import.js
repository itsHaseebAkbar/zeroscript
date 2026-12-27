/* Read-only migration from old ZeroScript v0.10 VERSION=1 tree and Rust
 * schemaVersion=1 nested project/page JSON. No old code, filesystem or fetch. */
import {uid} from './model.js';
import {createElement,safeBackground,safeUrl} from './catalog.js';
import {verifyEmbeddedImageData,readEmbeddedImageFile,assertProjectSlotBudget} from './embedded-media-slot.js';
import {sha256Base64} from './sha256.js';
const MAX_INPUT=8*1024*1024,MAX_NODES=5000,MAX_DEPTH=40,MAX_LOSSES=2000,MAX_VALUES=150000;
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v),validId=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,120}$/.test(v)&&!['__proto__','prototype','constructor'].includes(v);
const finite=(v,a,b)=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b;
const text=(v,max=20000)=>typeof v==='string'?v.slice(0,max):'';
const px=v=>typeof v==='string'&&/^-?(?:\d+(?:\.\d+)?|\.\d+)(?:px)?$/.test(v)&&(/px$/.test(v)||Number(v)===0)?Number(v.replace(/px$/,'')):null;
const numeric=v=>typeof v==='string'&&/^-?(?:\d+(?:\.\d+)?|\.\d+)$/.test(v)?Number(v):null;
const stringKey=(v)=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,120}$/.test(v);
const allowed=(o,keys,label)=>{if(!obj(o)||Object.keys(o).some(k=>!keys.includes(k)))throw Error('Unknown '+label+' schema fields')};
const active=v=>obj(v)?Object.values(v).some(active):Array.isArray(v)?v.length>0:v!==null&&v!==undefined&&v!==''&&v!==false;
const safeName=(v,f)=>text(v,120).replace(/[\u0000-\u001f\u007f]/g,' ').trim()||f;
const slugOf=s=>String(s||'page').normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9_-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,70)||'page';
/* Strict parser detects duplicate keys before JSON.parse would silently
 * discard them. Bounded, lexical JSON only. */
export function parseLegacyJson(source){
 if(typeof source!=='string'||new TextEncoder().encode(source).length>MAX_INPUT)throw Error('Legacy JSON exceeds 8 MiB');
 let p=source.charCodeAt(0)===0xfeff?1:0,count=0;const ws=()=>{while(/[\x20\t\r\n]/.test(source[p]||'!'))p++};
 const fail=()=>{throw Error('Malformed legacy JSON at character '+p)},numberRe=/-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
 const str=()=>{if(source[p]!=='"')fail();const start=p++;while(p<source.length){const c=source[p++];if(c==='"'){const v=JSON.parse(source.slice(start,p));if(v.length>2*1024*1024||v.includes('\0'))throw Error('Legacy string exceeds bounds');return v}if(c==='\\'){p++;continue}if(c.charCodeAt(0)<32)fail()}return fail()};
 const value=depth=>{if(++count>MAX_VALUES||depth>MAX_DEPTH)throw Error('Legacy JSON nesting or value budget exceeded');ws();const c=source[p];
  if(c==='"')return str();if(c==='{'){p++;ws();const o=Object.create(null),seen=new Set;if(source[p]==='}'){p++;return o}while(p<source.length){ws();const k=str();if(seen.has(k)||['__proto__','prototype','constructor'].includes(k)||k.length>120||/[\x00-\x1f\x7f]/.test(k))throw Error('Duplicate or unsafe legacy JSON key');seen.add(k);ws();if(source[p++]!==':')fail();o[k]=value(depth+1);ws();const end=source[p++];if(end==='}')return o;if(end!==',')fail()}return fail()}
  if(c==='['){p++;ws();const a=[];if(source[p]===']'){p++;return a}while(p<source.length){if(a.length>=10000)throw Error('Legacy array exceeds bounds');a.push(value(depth+1));ws();const end=source[p++];if(end===']')return a;if(end!==',')fail()}return fail()}
  for(const [literal,v] of [['true',true],['false',false],['null',null]])if(source.startsWith(literal,p)){p+=literal.length;return v}
  numberRe.lastIndex=p;const m=numberRe.exec(source);if(m){p=numberRe.lastIndex;const n=Number(m[0]);if(!Number.isFinite(n)||Math.abs(n)>1e15)throw Error('Invalid legacy numeric value');return n}return fail();
 };
 const result=value(0);ws();if(p!==source.length)fail();return result;
}
const legacyProjectKeys=['version','name','pages','current','tokens','breakpoints','settings','palette','brand','insights','canvasMeta','classes','symbols','presets','theme','checkpoints'];
const rustProjectKeys=['schemaVersion','id','name','activePage','pages','tokens','siteSettings','assets','localDatasets','mediaAssets','breakpoints','revision'];
const legacyPageKeys=['id','name','slug','title','description','root'],rustPageKeys=['id','title','route','description','root'];
const legacyNodeKeys=['id','type','label','text','props','styles','classes','children'];
const rustNodeKeys=['id','kind','name','text','children','geometry','layout','styles','overrides','attrs','placementPolicy','recipeProvenance','paintBindings','motionProvenance','contextualEffect','interactionMotionProvenance','p7VectorEffect','p7MotionProvenance','paintBundles','semanticContent','thirdStructure','p9Structure','p12Repeater','mediaContent','p17Symbol'];
function identify(raw){
 if(!obj(raw))throw Error('Unknown legacy project format');
 if(Object.hasOwn(raw,'version')){if(raw.version!==1)throw Error('Unsupported future or unknown v0.10 project version');allowed(raw,legacyProjectKeys,'v0.10 project');if(!Array.isArray(raw.pages))throw Error('Legacy pages missing');return{format:'legacy-v1',pages:raw.pages,active:raw.current,name:raw.name,tokens:raw.tokens,breakpoints:raw.breakpoints,raw}}
 if(Object.hasOwn(raw,'schemaVersion')){if(raw.schemaVersion!==1)throw Error('Unsupported future or unknown Rust project schema');allowed(raw,rustProjectKeys,'Rust project');if(!Array.isArray(raw.pages)||raw.pages.some(p=>!p?.root?.kind))throw Error('Unknown Rust project structure (use normal web backup for flat pages)');return{format:'rust-v1',pages:raw.pages,active:raw.activePage,name:raw.name,tokens:raw.tokens,breakpoints:raw.breakpoints,raw}}
 if(raw.root?.type==='section'){allowed(raw,legacyPageKeys,'v0.10 single page');return{format:'legacy-page',pages:[raw],active:raw.id,name:raw.name||raw.title,tokens:{},breakpoints:{tablet:900,mobile:600},raw:{}}}
 if(raw.root?.kind==='section'){allowed(raw,rustPageKeys,'Rust single page');return{format:'rust-page',pages:[raw],active:raw.id,name:raw.title,tokens:{},breakpoints:[],raw:{}}}
 throw Error('Unknown legacy project or page format');
}
const legacyTypes={section:'container',container:'container',board:'container',stack:'container',grid:'container',header:'container',footer:'container',article:'container',nav:'container',form:'container',heading:'heading',text:'text',button:'button',image:'image',divider:'divider',spacer:'container',badge:'badge',input:'input',textarea:'textarea',submit:'button',list:'list',video:'video',progress:'progress'};
const rustTypes={section:'container',container:'container',box:'container',board:'container',stack:'container',grid:'container',heading:'heading',text:'text',button:'button',link:'link',image:'image',video:'video',divider:'divider',form:'container',input:'input',textarea:'textarea',list:'list',custom:'container'};
const geomKeys=new Set(['position','left','top','right','bottom','width','height','box-sizing','display','flex-direction','transform','z-index','grid-template-columns','isolation']);
function stylesOf(raw,tokens,loss,oldId,mode){const result={};if(!obj(raw))return result;
 const resolve=v=>{const m=typeof v==='string'&&v.match(/^var\(--([a-zA-Z0-9_-]+)\)$/);return m?tokens?.[m[1]]:v};
 const numbers={'font-size':['fontSize',8,240],'border-width':['borderWidth',0,32],'border-radius':['borderRadius',0,500],padding:['padding',0,160],gap:['gap',0,160]};
 const choices={'text-align':['textAlign',['left','right','center','justify']],'object-fit':['objectFit',['cover','contain','fill','none','scale-down']],'align-items':['alignItems',['start','center','end','stretch','flex-start','flex-end']],'justify-content':['justifyContent',['start','center','end','stretch','space-between','space-around','space-evenly','flex-start','flex-end']],'overflow':['overflow',['hidden','auto','visible','clip']],'border-style':['borderStyle',['none','solid','dashed','dotted','double']]};
 for(const [key,original] of Object.entries(raw)){if(geomKeys.has(key)||key==='visibility')continue;const v=resolve(original);let ok=false;
  if(typeof v!=='string'||v.length>1800||/[{}<>\\]|url\s*\(|expression\s*\(|@import|javascript:/i.test(v)){loss(oldId,'style-omitted',mode+': '+key+' unsupported');continue}
  if(key==='background'||key==='background-color'){const safe=safeBackground(v,'');if(safe){result.background=safe;ok=true}}
  else if(key==='color'||key==='border-color'){if(/^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v)||v==='transparent'||/^rgba?\([0-9.,% ]+\)$/.test(v)){result[key==='color'?'color':'borderColor']=v;ok=true}}
  else if(numbers[key]){const [field,min,max]=numbers[key],n=px(v);if(finite(n,min,max)){result[field]=n;ok=true}}
  else if(key==='font-weight'){const n=numeric(v);if(finite(n,100,900)){result.fontWeight=n;ok=true}}
  else if(key==='line-height'||key==='opacity'){const n=numeric(v),range=key==='opacity'?[0,1]:[.6,4];if(finite(n,...range)){result[key==='opacity'?'opacity':'lineHeight']=n;ok=true}}
  else if(key==='font-family'&&/^[A-Za-z0-9 ,'"_-]{1,160}$/.test(v)){result.fontFamily=v;ok=true}
  else if(choices[key]&&choices[key][1].includes(v)){result[choices[key][0]]=v;ok=true}
  else if(key==='border'){const m=v.match(/^(\d+(?:\.\d+)?)px\s+(solid|dashed|dotted)\s+(#[0-9a-f]{3,8})$/i);if(m&&finite(Number(m[1]),0,32)){result.borderWidth=Number(m[1]);result.borderStyle=m[2];result.borderColor=m[3];ok=true}else if(v==='0'||v==='none'){result.borderWidth=0;ok=true}}
  else if(key==='margin'&&px(v)===0)ok=true;
  if(!ok)loss(oldId,'style-omitted',mode+': '+key+' not representable');
 }
 return result;
}
function rotation(styles,loss,id,mode){const t=styles?.transform;if(!t||t==='none')return 0;const m=typeof t==='string'&&t.match(/^rotate\(\s*(-?\d+(?:\.\d+)?)deg\s*\)$/i);if(m&&finite(Number(m[1]),-3600,3600))return Number(m[1]);loss(id,'transform-omitted',mode+': only literal rotate(deg) supported');return 0}
const cssWord=v=>typeof v==='string'?v.trim().toLowerCase().replace(/\s*!important\s*$/,''):'';
function hidden(s,tokens){
 if(!obj(s))return false;const normalized=Object.create(null);for(const [raw,v] of Object.entries(s)){const k=raw.trim().toLowerCase();if(/[\\]|\/\*/.test(raw)||k==='all'||Object.hasOwn(normalized,k))return true;normalized[k]=v}
 const display=new Set(['block','inline','inline-block','flex','inline-flex','grid','inline-grid','table','inline-table','table-row','table-cell','table-caption','table-row-group','table-header-group','table-footer-group','list-item','flow-root','contents','ruby','block flow','block flex','block grid','inline flex','inline grid']);
 for(const key of ['display','visibility','content-visibility','opacity']){let v=normalized[key],seen=new Set;if(v===undefined)continue;while(typeof v==='string'&&/var\s*\(/i.test(v)){const m=v.trim().match(/^var\(\s*--([a-zA-Z0-9_-]+)\s*\)(?:\s*!important)?$/i);if(!m||seen.has(m[1])||seen.size>=16||typeof tokens?.[m[1]]!=='string')return true;seen.add(m[1]);v=tokens[m[1]]}
  const w=cssWord(v);if(typeof v!=='string'||/[\\]|\/\*/.test(w))return true;
  if(key==='display'&&!display.has(w)||key==='visibility'&&w!=='visible'||key==='content-visibility'&&!['visible','auto'].includes(w))return true;
  if(key==='opacity'){const n=w.match(/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?%?$/i)?Number(w.replace(/%$/,'')):NaN;if(!Number.isFinite(n)||n<=0)return true}
 }return false
}
function layout(node,map,rust,loss,id){if(rust){switch(node.layout){case'free':return'free';case'grid':return'grid';case'stack_row':return'stack';case'stack_column':return'stack';case'flow':loss(id,'layout-approximate','Flow mapped to vertical stack');return'stack';default:throw Error('Unknown Rust node layout')}}
 if(node.props?.layoutMode&& !['board','stack'].includes(node.props.layoutMode))throw Error('Unknown legacy layout mode');
 if(node.props?.layoutMode==='board'||node.type==='board')return'free';if(map.display==='block'){if(node.children?.length&&node.children.every(c=>c.styles?.base?.position==='absolute'))return'free';loss(id,'layout-approximate','Block flow mapped to vertical stack');return'stack'}
 if(node.type==='grid'||map.display==='grid')return'grid';return'stack'}
function dimensions(node,map,parent,rust,loss,id){if(rust){const g=node.geometry;if(!obj(g)||!finite(g.x,-100000,100000)||!finite(g.y,-100000,100000)||!finite(g.width,1,100000)||!finite(g.height,1,100000))throw Error('Invalid Rust geometry');return{x:g.x,y:g.y,w:g.width,h:g.height,estimatedHeight:false}}
 const board=parent?.layout==='free'&&(parent.isBoard||map.position==='absolute');const x=px(map.left),y=px(map.top),w=px(map.width),h=px(map.height);
 if(board&&(map.position!=='absolute'||!finite(x,-100000,100000)||!finite(y,-100000,100000)||!finite(w,1,100000)||!finite(h,1,100000)))throw Error('Legacy Board child lacks literal absolute pixel geometry');
 if(!board&&map.position==='absolute')loss(id,'geometry-estimated','Absolute position inside mixed flow cannot be reproduced in current flow parent');const width=finite(w,1,100000)?w:Math.max(1,parent?Math.min(parent.w,1440):1440),height=finite(h,1,100000)?h:null;
 if(height===null||!finite(w,1,100000))loss(id,'geometry-estimated','Flow/percentage/auto dimension estimated; review layout');
 return{x:board?x:0,y:board?y:0,w:width,h:height,estimatedHeight:height===null}
}
const b64=bytes=>{let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s)};
const hexDigest=async bytes=>{if(!globalThis.crypto?.subtle)throw Error('SHA-256 asset verification unavailable');return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(v=>v.toString(16).padStart(2,'0')).join('')};
export async function migrateLegacyProject({source,assetFiles=new Map(),decodeImage}={}){
 const sourceText=source instanceof Uint8Array?new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(source):source;if(typeof sourceText!=='string')throw Error('Choose a local legacy JSON file');
 if(!(assetFiles instanceof Map)||assetFiles.size>256)throw Error('Invalid selected local assets');
 let assetBudget=0;for(const [path,bytes] of assetFiles){if(typeof path!=='string'||!/^(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_. -]+\.(?:png|jpe?g|webp|gif)$/i.test(path)||path.split('/').some(x=>x==='.'||x==='..')||!(bytes instanceof Uint8Array)||bytes.length>1400000||(assetBudget+=bytes.length)>6*1024*1024)throw Error('Unsafe or oversized selected asset input')}
 const parsed=parseLegacyJson(sourceText),f=identify(parsed),rust=f.format.startsWith('rust'),losses=[],nodeMap=new Map,pageMap=new Map,oldIds=new Set,slugs=new Set,routeAliases=new Set,routeMap=new Map,links=[],assets=[],cache=new Map();let count=0,estimated=false;
 const loss=(id,code,detail)=>{if(losses.length>=MAX_LOSSES)throw Error('Migration loss report exceeds budget');const item={oldId:validId(id)?id:'project',code,detail:text(detail,200)};losses.push(item);if(code==='geometry-estimated'||code==='layout-approximate')estimated=true};
 const reserve=v=>{if(!validId(v)||oldIds.has(v))throw Error('Invalid or duplicate legacy identity');oldIds.add(v)};
 if(!Array.isArray(f.pages)||f.pages.length<1||f.pages.length>100)throw Error('Invalid legacy page count');
 const sourceRoute=p=>rust?p?.route:p?.slug;let rootIndex=f.pages.findIndex(p=>['','/'].includes(sourceRoute(p)));if(rootIndex<0)rootIndex=f.pages.findIndex(p=>typeof sourceRoute(p)==='string'&&['index','/index','index/','/index/'].includes(sourceRoute(p).toLowerCase()));
 if(rootIndex>0){f.pages=[f.pages[rootIndex],...f.pages.slice(0,rootIndex),...f.pages.slice(rootIndex+1)]}else if(rootIndex<0)loss('project','home-route-remapped','No explicit home route; first source page becomes the current web root');
 const stringMap=(map,label)=>{if(!obj(map)||Object.values(map).some(v=>typeof v!=='string'))throw Error('Malformed '+label)};
 const layouts=['free','grid','stack_row','stack_column','flow'];
 const geom=g=>{if(!obj(g)||!finite(g.x,-100000,100000)||!finite(g.y,-100000,100000)||!finite(g.width,1,100000)||!finite(g.height,1,100000))throw Error('Invalid Rust geometry')};
 function validateTree(raw,depth){if(depth>MAX_DEPTH||++count>MAX_NODES)throw Error('Legacy node/depth budget exceeded');allowed(raw,rust?rustNodeKeys:legacyNodeKeys,'legacy node');reserve(raw.id);
  if(typeof (rust?raw.kind:raw.type)!=='string'||!Array.isArray(raw.children)||!obj(raw.styles)||(!rust&&!obj(raw.props))||(rust&&raw.attrs!==undefined&&!obj(raw.attrs)))throw Error('Malformed legacy node');
  if(rust){geom(raw.geometry);if(!layouts.includes(raw.layout))throw Error('Unknown Rust node layout');stringMap(raw.styles,'Rust styles');if(raw.attrs!==undefined)stringMap(raw.attrs,'Rust attributes');if(raw.overrides!==undefined&&!obj(raw.overrides))throw Error('Malformed Rust overrides');for(const patch of Object.values(raw.overrides||{})){allowed(patch,['geometry','layout','styles','attrs','visible','placementPolicy'],'Rust override');if(patch.geometry!=null)geom(patch.geometry);if(patch.layout!=null&&!layouts.includes(patch.layout))throw Error('Unknown Rust responsive layout');if(patch.styles!==undefined)stringMap(patch.styles,'Rust responsive styles');if(patch.attrs!==undefined)stringMap(patch.attrs,'Rust responsive attributes');if(patch.visible!=null&&typeof patch.visible!=='boolean')throw Error('Malformed Rust override visibility')}}
  else{allowed(raw.styles,['base','tablet','mobile','hover','focus'],'v0.10 style mode');for(const map of Object.values(raw.styles))stringMap(map,'v0.10 styles');if(raw.classes!==undefined&&(!Array.isArray(raw.classes)||raw.classes.some(x=>typeof x!=='string')))throw Error('Malformed legacy classes')}
  for(const child of raw.children)validateTree(child,depth+1);
 }
 const breakpoints=[];if(rust){if(!Array.isArray(f.breakpoints||[]))throw Error('Invalid Rust breakpoint list');for(const b of f.breakpoints||[]){allowed(b,['id','name','maxWidth'],'Rust breakpoint');if(!validId(b.id)||!finite(b.maxWidth,200,7680)||breakpoints.some(x=>x.id===b.id||x.width===b.maxWidth))throw Error('Invalid Rust breakpoint');if(breakpoints.length<12)breakpoints.push({id:b.id,width:b.maxWidth});else loss('project','breakpoint-omitted','Extra breakpoint outside current web limit')}}
 else {if(!obj(f.breakpoints)||!finite(f.breakpoints.tablet,320,1920)||!finite(f.breakpoints.mobile,200,f.breakpoints.tablet-1))throw Error('Invalid v0.10 breakpoints');breakpoints.push({id:'tablet',width:f.breakpoints.tablet},{id:'mobile',width:f.breakpoints.mobile})}
 const project={schemaVersion:1,id:uid(),name:safeName(f.name,'Migrated website'),pages:[],activePageId:null,breakpoints};
 if(rust&&Object.hasOwn(f.raw,'id'))reserve(f.raw.id);for(const p of f.pages){allowed(p,rust?rustPageKeys:legacyPageKeys,'legacy page');reserve(p.id);if(!obj(p.root)||(rust?p.root.kind!=='section':p.root.type!=='section'))throw Error('Unsupported legacy page root');const route=rust?p.route:p.slug;if(typeof route!=='string'||!/^\/?[A-Za-z0-9_-]*(?:\/[A-Za-z0-9_-]+)*\/?$/.test(route)||routeMap.has(route))throw Error('Unsafe or duplicate legacy page route');const canonical=route.replace(/^\/+|\/+$/g,'').toLowerCase();if(routeAliases.has(canonical))throw Error('Ambiguous legacy page route alias');routeAliases.add(canonical);let slug=project.pages.length===0?'index':slugOf(route),base=slug;for(let n=2;slugs.has(slug);n++)slug=base+'-'+n;slugs.add(slug);const next={id:uid(),name:safeName(rust?p.title:p.name,'Page'),slug,width:1440,height:800,background:safeBackground(f.tokens?.background,'#ffffff'),elements:[]};project.pages.push(next);pageMap.set(p.id,next.id);routeMap.set(route,slug==='index'?'/':slug+'.html');routeMap.set('/'+route.replace(/^\/+|\/+$/g,''),slug==='index'?'/':slug+'.html');routeMap.set(route.replace(/^\/+|\/+$/g,''),slug==='index'?'/':slug+'.html');if(route.includes('/')&&route!=='/'&&route.replace(/^\//,'').includes('/'))loss(p.id,'route-flattened','Nested source route mapped to flat filename');if(active(p.description))loss(p.id,'metadata-omitted','Page description requires separate SEO review')}
 for(const p of f.pages)validateTree(p.root,0);project.activePageId=pageMap.get(f.active)||project.pages[0].id;if(f.active&&!pageMap.has(f.active))loss('project','active-page-reset','Original active route was not imported');
 for(const key of Object.keys(f.raw))if(!['version','schemaVersion','id','name','pages','current','activePage','tokens','breakpoints','assets','revision'].includes(key)&&active(f.raw[key]))loss('project','project-feature-omitted',key+' requires explicit current-format recreation');
 async function image(src,id){if(!src)return'';if(cache.has(src)){const item=cache.get(src);if(item.loss)item.loss.affectedIds.push(id);return item.data}try{
  let data,checked;if(typeof src!=='string')throw Error('Invalid asset reference');
  if(/^data:image\/(?:png|jpeg|gif|webp);base64,/.test(src)){data=src;checked=await verifyEmbeddedImageData(data,decodeImage?{decode:decodeImage}:{});}
  else {if(!assetFiles.has(src))throw Error('Source image not explicitly selected');const bytes=assetFiles.get(src);if(rust){const assetId=src.match(/^assets\/([a-f0-9]{64})\.png$/)?.[1],meta=assetId&&f.raw.assets?.[assetId];if(!meta||meta.id!==assetId||meta.path!==src||meta.mimeType!=='image/png'||meta.sizeBytes!==bytes.length||await hexDigest(bytes)!==assetId)throw Error('Registered Rust asset identity/hash mismatch')}
   data=await readEmbeddedImageFile({name:src,size:bytes.length,arrayBuffer:async()=>bytes.slice().buffer},decodeImage?{decode:decodeImage}:{});checked=await verifyEmbeddedImageData(data,decodeImage?{decode:decodeImage}:{});
   if(rust){const meta=f.raw.assets[src.slice(7,-4)];if(meta.width!==checked.width||meta.height!==checked.height)throw Error('Registered Rust asset dimensions mismatch')}
  }
  cache.set(src,{data});assets.push({oldId:id,mime:checked.mime,bytes:checked.bytes.length,width:checked.width,height:checked.height});return data;
 }catch{loss(id,'asset-omitted','Missing, invalid, unsafe or unverified local image; choose a supported asset in current editor');const item=losses[losses.length-1];item.affectedIds=[id];cache.set(src,{data:'',loss:item});return''}}
 async function walk(raw,page,parent,depth,index){
  const kind=rust?raw.kind:raw.type,base=rust?raw.styles||{}:raw.styles?.base||{};
  const classHidden=!rust&&Array.isArray(raw.classes)&&raw.classes.some(key=>{const def=f.raw.classes?.[key];return !obj(def)||Object.keys(def).some(mode=>!['base','tablet','mobile','hover','focus'].includes(mode))||Object.values(def).some(map=>!obj(map)||Object.values(map).some(v=>typeof v!=='string'))||['base','tablet','mobile'].some(mode=>hidden(def[mode],f.tokens))});
  const conditional=!rust&&active(raw.props?.condition);
  const unsupportedHidden=rust&&Object.entries(raw.overrides||{}).some(([key,p])=>!breakpoints.some(b=>b.id===key)&&(p.visible===false||hidden(p.styles,f.tokens)));
  if(hidden(base,f.tokens)||classHidden||conditional||unsupportedHidden){loss(raw.id,'hidden-subtree-omitted',classHidden?'Hidden or unresolved source class subtree not exposed':conditional?'Conditional source subtree not exposed':unsupportedHidden?'Hidden source breakpoint cannot be represented safely':'Base-hidden or unresolved visibility subtree is not exposed');return null}
  let type=(rust?rustTypes:legacyTypes)[kind];if(!type){loss(raw.id,'widget-omitted','Unsupported native widget type: '+text(kind,80));return null}
  if(raw.children.length&&type!=='container'){if(kind==='list'){type='container';loss(raw.id,'layout-approximate','Nested list mapped to editable container')}else throw Error('Unsupported child ownership under leaf')}
  if(['form','nav','custom','header','footer','article'].includes(kind))loss(raw.id,'semantic-approximate','Container retained; original shell/form semantics not recreated');
  if(rust){for(const key of Object.keys(raw.attrs||{}))if(!['href','src','alt','level','placeholder','name','type','value','required'].includes(key)&&active(raw.attrs[key]))loss(raw.id,'attribute-omitted',key+' not migrated');for(const key of rustNodeKeys)if(!['id','kind','name','text','children','geometry','layout','styles','overrides','attrs'].includes(key)&&active(raw[key]))loss(raw.id,'node-feature-omitted',key+' requires separate recreation')}
  else {if(active(raw.classes))loss(raw.id,'class-omitted','Legacy shared class bindings not migrated');for(const mode of ['hover','focus'])if(active(raw.styles?.[mode]))loss(raw.id,'state-style-omitted',mode+' states not migrated');for(const key of Object.keys(raw.props||{}))if(!['href','src','alt','level','layoutMode','stackDirection','placeholder','name','type','label','value','max'].includes(key)&&active(raw.props[key]))loss(raw.id,'property-omitted',key+' not migrated')}
  const g=dimensions(raw,base,parent,rust,loss,raw.id),style={...(type==='container'?{background:'transparent',borderWidth:0,padding:0,gap:0}:{}),...(safeBackground(f.tokens?.text,'')?{color:f.tokens.text}:{}),...stylesOf(base,f.tokens,loss,raw.id,'base')},attrs=rust?raw.attrs||{}:raw.props||{};
  const content={};if(['heading','text','button','link','badge','list'].includes(type))content.text=text(raw.text);if(type==='heading')content.level=Math.max(1,Math.min(6,Number(attrs.level)||2));if(type==='image'){content.src=await image(attrs.src,raw.id);content.alt=text(attrs.alt,1000)}if(type==='video'){content.src='';loss(raw.id,'media-omitted','Video media requires selection in current editor');}
  if(['button','link'].includes(type)){content.href='';if(attrs.href)links.push({oldId:raw.id,href:attrs.href,pageId:page.id})}
  if(['input','textarea'].includes(type)){content.label=text(attrs.label||attrs.name,200)||'Field';content.placeholder=text(attrs.placeholder,300);if(type==='input')content.inputType=['text','email','tel','number','password','url'].includes(attrs.type)?attrs.type:'text';if(attrs.required==='true'||attrs.required===true||attrs.required==='required')content.required=true}
  if(type==='progress'){content.label=text(attrs.label,200)||'Progress';content.value=Math.max(0,Number(attrs.value)||0);content.max=Math.max(1,Number(attrs.max)||100);if(content.value>content.max)content.value=content.max}
  const layoutMode=type==='container'?layout(raw,base,rust,loss,raw.id):undefined,dir=rust?raw.layout==='stack_row'?'row':'column':raw.props?.stackDirection||base['flex-direction']||'column';
  if(layoutMode==='stack')style.direction=dir==='row'?'row':'column';
  if(layoutMode==='grid'){const m=String(base['grid-template-columns']||'').match(/^repeat\(\s*(\d+)\s*,/);style.gridColumns=m?Math.max(1,Math.min(12,Number(m[1]))):2;if(!m)loss(raw.id,'layout-approximate','Grid columns estimated')}
  const node=createElement(type,{id:uid(),name:safeName(rust?raw.name:raw.label,kind),parentId:parent?.id||null,x:g.x,y:g.y,w:g.w,h:g.h??(type==='container'?140:type==='image'?180:60),z:Math.round(Math.max(0,Math.min(100000,numeric(base['z-index'])??index))),rotation:rotation(base,loss,raw.id,'base'),anchor:'left',...(layoutMode?{layout:layoutMode}:{}),style,content});
  nodeMap.set(raw.id,{id:node.id,pageId:page.id,node});page.elements.push(node);
  const responsive={};
  for(const b of breakpoints){const patch=rust?raw.overrides?.[b.id]:raw.styles?.[b.id];if(!obj(patch))continue;const map=rust?patch.styles||{}:patch,geometry={},rs=stylesOf(map,f.tokens,loss,raw.id,b.id);
   if(rust&&patch.geometry){const q=patch.geometry;if(!finite(q.x,-100000,100000)||!finite(q.y,-100000,100000)||!finite(q.width,1,100000)||!finite(q.height,1,100000))throw Error('Invalid Rust responsive geometry');Object.assign(geometry,{x:q.x,y:q.y,w:q.width,h:q.height})}
   else if(!rust)for(const [key,target] of Object.entries({left:'x',top:'y',width:'w',height:'h'})){if(map[key]!==undefined){const val=px(map[key]);if(finite(val,['w','h'].includes(target)?1:-100000,100000))geometry[target]=val;else loss(raw.id,'responsive-omitted',b.id+': nonliteral '+key)}}
   if(map.transform!==undefined)geometry.rotation=rotation(map,loss,raw.id,b.id);
   // Current responsive model accepts only these exact typed fields.
   const allowedStyle={};for(const [key,v] of Object.entries(rs)){if(['fontSize','fontWeight','borderWidth','borderRadius','padding','gap','opacity','gridColumns','textAlign','objectFit','alignItems','justifyContent','direction'].includes(key)||['background','color','borderColor'].includes(key)&&/^#[0-9a-f]{6}$/i.test(v))allowedStyle[key]=v;else loss(raw.id,'responsive-style-omitted',b.id+': '+key)}
   const next={};if(Object.keys(geometry).length)next.geometry=geometry;if(Object.keys(allowedStyle).length)next.style=allowedStyle;if(rust&&typeof patch.visible==='boolean')next.visible=patch.visible;if(hidden(map,f.tokens))next.visible=false;if(rust&&patch.layout&&type==='container')next.layout=patch.layout==='free'?'free':patch.layout==='grid'?'grid':'stack';if(rust&&(active(patch.attrs)||active(patch.placementPolicy)))loss(raw.id,'responsive-feature-omitted',b.id+': attributes or constraints not migrated');if(Object.keys(next).length)responsive[b.id]=next;
  }
  if(Object.keys(responsive).length)node.responsiveOverrides=responsive;
  const childContext={id:node.id,w:node.w,layout:node.layout,isBoard:!rust&&(kind==='board'||raw.props?.layoutMode==='board')};let flow=0,max=0;
  for(const [j,child] of raw.children.entries()){const result=await walk(child,page,childContext,depth+1,j);if(result){flow+=result.h+(node.style.gap||0);max=Math.max(max,result.y+result.h)}}
  if(g.estimatedHeight&&type==='container')node.h=Math.max(60,Math.min(100000,layoutMode==='stack'&&dir!=='row'?flow+(node.style.padding||0)*2:Math.max(max,120)+(node.style.padding||0)*2));
  return node;
 }
 for(let i=0;i<f.pages.length;i++){const p=f.pages[i],page=project.pages[i],root=await walk(p.root,page,null,0,0);if(!root)throw Error('Legacy page root cannot be migrated');page.width=Math.max(1,Math.min(100000,root.w+Math.max(0,root.x)));page.height=Math.max(1,Math.min(100000,root.h+Math.max(0,root.y)));if(!rust&&(!p.root.styles?.base?.width||p.root.styles.base.width==='100%'))root.anchor='stretch';}
 for(const l of links){const current=nodeMap.get(l.oldId);if(!current)continue;let value='';if(typeof l.href==='string'){if(l.href.startsWith('#')){if(l.href==='#')value='#';else{const target=nodeMap.get(l.href.slice(1));if(target?.pageId===l.pageId)value='#'+target.id}}
  else if(routeMap.has(l.href))value=routeMap.get(l.href);else if(routeMap.has(l.href.replace(/\.html$/,'')))value=routeMap.get(l.href.replace(/\.html$/,''));else if(/^(https?:\/\/|mailto:|tel:)/i.test(l.href))value=safeUrl(l.href)}
  if(!value)loss(l.oldId,'link-omitted','Unsupported, missing or ambiguous local destination');current.node.content.href=value;
 }
 assertProjectSlotBudget(project);return{project,report:{format:f.format,sourceSha256Base64:sha256Base64(sourceText),sourceBytes:new TextEncoder().encode(sourceText).length,requiresReview:true,sourceWritten:false,geometryEstimated:estimated,pageMappings:Object.fromEntries(pageMap),nodeMappings:Object.fromEntries([...nodeMap].map(([k,v])=>[k,v.id])),assets,losses}};
}







