/* ZeroScript local static-export raster derivatives.
 * Genuine PNG/JPEG decode, Canvas re-encode and width-specific files.
 * No network, AVIF, animated raster processing, or persistent model bloat.
 */
const checkbox=(key,label,defaultValue=false)=>({key,label,type:'checkbox',default:defaultValue});
const number=(key,label,min,max,step,defaultValue)=>({key,label,type:'number',min,max,step,default:defaultValue});
const setting=(id,label,description,controls)=>Object.freeze({id,label,description,status:'available',controls:Object.freeze([checkbox('enabled','Enable'),...controls])});
export const MEDIA_DERIVATIVE_SETTINGS=Object.freeze([
 setting('S071','Image blur-up placeholder','Static export only: create a real low-resolution PNG thumbnail for eligible local still PNG/JPEG uploads, then remove its overlay when the actual full image decodes. Already-loaded and unsupported images remain unchanged.',[number('thumbWidth','Thumbnail width (px)',16,96,1,32),number('blurPx','Thumbnail blur (px)',0,8,.5,3),number('fadeMs','Decode transition (ms)',0,700,25,250)]),
 setting('S123','Auto WebP conversion','Static export only: encode eligible local still PNG/JPEG images to actual WebP through Canvas. Original bytes remain in the ZIP and project; unsupported or animated input is preserved. AVIF is not generated.',[number('quality','WebP quality (%)',40,95,1,82),checkbox('onlySmaller','Use WebP only when smaller',true)]),
 setting('S124','Responsive srcset generation','Static export only: package actual smaller raster widths for eligible local still PNG/JPEG images and emit width-described srcset and conservative sizes. No upscaling or fabricated widths.',[number('small','Small width (px)',160,1600,1,320),number('medium','Medium width (px)',240,2400,1,640),number('large','Large width (px)',320,4096,1,1280),number('quality','JPEG/WebP quality (%)',45,95,1,82)])
]);
const LIMIT=Object.freeze({sourceBytes:20*1024*1024,dimension:8192,pixels:16777216,sources:64,files:200,derivativeBytes:24*1024*1024,totalBytes:80*1024*1024});
const rgb=bytes=>bytes instanceof Uint8Array?bytes:null;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const finite=(v,f)=>typeof v==='number'&&Number.isFinite(v)?v:typeof v==='string'&&/^\d+(?:\.\d+)?$/.test(v)&&Number.isFinite(Number(v))?Number(v):f;
const num=(v,a,b,f)=>Math.round(clamp(finite(v,f),a,b));
const record=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const copy=v=>typeof structuredClone==='function'?structuredClone(v):JSON.parse(JSON.stringify(v));
const opt=settings=>{const a=record(settings?.S071),b=record(settings?.S123),c=record(settings?.S124);return {blur:{enabled:a.enabled===true,width:num(a.thumbWidth,16,96,32),blur:clamp(finite(a.blurPx,3),0,8),fade:num(a.fadeMs,0,700,250)},webp:{enabled:b.enabled===true,quality:num(b.quality,40,95,82)/100,onlySmaller:b.onlySmaller!==false},responsive:{enabled:c.enabled===true,widths:[...new Set([num(c.small,160,1600,320),num(c.medium,240,2400,640),num(c.large,320,4096,1280)])].sort((x,y)=>x-y),quality:num(c.quality,45,95,82)/100}}};
const ascii=(b,i,n)=>String.fromCharCode(...b.subarray(i,i+n));
const allowedDims=(width,height)=>Number.isInteger(width)&&Number.isInteger(height)&&width>0&&height>0&&width<=LIMIT.dimension&&height<=LIMIT.dimension&&width*height<=LIMIT.pixels;
const ret=(width,height,format,animated=false)=>({width,height,format,animated,eligible:allowedDims(width,height)&&!animated});
/** Read actual raster container dimensions before requesting decode. */
export function inspectRaster(bytes,extension){
 const b=rgb(bytes);if(!b||b.length<12||b.length>LIMIT.sourceBytes)return null;
 const d=new DataView(b.buffer,b.byteOffset,b.byteLength),ext=extension==='jpeg'?'jpg':extension;
 if(ext==='png'){
  if(![137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v)||b.length<45||d.getUint32(8)!==13||ascii(b,12,4)!=='IHDR')return null;
  const width=d.getUint32(16),height=d.getUint32(20);let p=8,data=false,end=false,animated=false;
  while(p+12<=b.length){const n=d.getUint32(p),type=ascii(b,p+4,4),next=p+n+12;if(next>b.length)return null;if(type==='acTL')animated=true;if(type==='IDAT'&&n>0)data=true;if(type==='IEND'){end=n===0&&next===b.length;break;}p=next;}
  return data&&end?ret(width,height,'png',animated):null;
 }
 if(ext==='jpg'){
  if(b[0]!==255||b[1]!==216)return null;let p=2;const sof=new Set([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf]);
  while(p<b.length){if(b[p++]!==255)return null;while(p<b.length&&b[p]===255)p++;if(p>=b.length)return null;const m=b[p++];if(m===0xd9||m===0xda)return null;if(m===0x01||m>=0xd0&&m<=0xd7)continue;if(p+2>b.length)return null;const n=d.getUint16(p);if(n<2||p+n>b.length)return null;if(sof.has(m)){if(n<8)return null;return ret(d.getUint16(p+5),d.getUint16(p+3),'jpg');}p+=n;}
  return null;
 }
 if(ext==='webp'){
  if(b.length<24||ascii(b,0,4)!=='RIFF'||ascii(b,8,4)!=='WEBP'||d.getUint32(4,true)+8!==b.length)return null;let p=12,dimensions=null,frameDimensions=null,animated=false;
  while(p+8<=b.length){const type=ascii(b,p,4),n=d.getUint32(p+4,true),q=p+8,end=q+n;if(end>b.length)return null;
   if(type==='ANIM'||type==='ANMF')animated=true;
   if(type==='VP8X'&&n>=10){animated||=!!(b[q]&2);dimensions=[1+b[q+4]+(b[q+5]<<8)+(b[q+6]<<16),1+b[q+7]+(b[q+8]<<8)+(b[q+9]<<16)];}
   if(type==='VP8 '&&n>=10&&b[q+3]===0x9d&&b[q+4]===0x01&&b[q+5]===0x2a)frameDimensions=[d.getUint16(q+6,true)&0x3fff,d.getUint16(q+8,true)&0x3fff];
   if(type==='VP8L'&&n>=5&&b[q]===0x2f){const bits=d.getUint32(q+1,true);frameDimensions=[1+(bits&0x3fff),1+((bits>>>14)&0x3fff)];}
   p=end+(n&1);
  }
  if(animated)return dimensions?ret(...dimensions,'webp',true):null;
  if(!frameDimensions||p!==b.length||dimensions&&(dimensions[0]!==frameDimensions[0]||dimensions[1]!==frameDimensions[1]))return null;
  return ret(...frameDimensions,'webp');
 }
 return null;
}
const MIME=Object.freeze({png:'image/png',jpg:'image/jpeg',webp:'image/webp'});
const canonical=/^assets\/media-[0-9]{3,6}\.(png|jpg)$/;
const encodedPath=(src,suffix,ext)=>src.replace(/\.(png|jpg)$/,suffix+'.'+ext);
const bytesLength=v=>v instanceof Uint8Array?v.length:typeof v==='string'?new TextEncoder().encode(v).length:0;
function browserCodec(){
 return {
  async decode(bytes,format){if(typeof globalThis.createImageBitmap!=='function')throw Error('Local bitmap decoder is unavailable');return createImageBitmap(new Blob([bytes],{type:MIME[format]}));},
  async encode(bitmap,width,height,format,quality){
   if(!globalThis.document?.createElement)throw Error('Canvas encoder is unavailable');
   const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
   try{const ctx=canvas.getContext('2d',{alpha:format!=='jpg'});if(!ctx)throw Error('Canvas context is unavailable');
    if(format==='jpg'){ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);}
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(bitmap,0,0,width,height);
    const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Canvas could not encode raster')),MIME[format],quality));
    if(blob.type!==MIME[format])throw Error('Requested raster encoder is not supported');
    return {bytes:new Uint8Array(await blob.arrayBuffer()),format};
   }finally{canvas.width=1;canvas.height=1;}
  }
 };
}
function eligibleElement(e){return e&&['image','figure'].includes(e.type)&&typeof e.content?.src==='string';}
const resultInfo=(src,kind,status,detail)=>({source:src,kind,status,detail});
/** Input is the projected copy and canonical local byte map from packageAssets.
 * The returned project is another copy; original bytes remain in files and
 * original author model is never mutated. The mapping is transient, not saved.
 */
export async function prepareMediaDerivatives(project,files,settings={},options={}){
 const p=copy(project),derivatives=new Map(),report=[],cfg=opt(settings),codec=options.codec||browserCodec();
 if(!cfg.blur.enabled&&!cfg.webp.enabled&&!cfg.responsive.enabled)return {project:p,derivatives,report};
 let total=0,added=0,count=0,processed=0;for(const v of files.values())total+=bytesLength(v);
 const sources=new Set();for(const page of p.pages||[])for(const e of page.elements||[])if(eligibleElement(e)&&e.content.src)sources.add(e.content.src);
 for(const source of sources){
  const m=source.match(canonical);
  if(!m){report.push(resultInfo(source,'source','skipped','Only canonical packaged still PNG/JPEG images are eligible.'));continue;}
  const bytes=files.get(source),meta=inspectRaster(bytes,m[1]);
  if(!meta||!meta.eligible){report.push(resultInfo(source,'source','skipped',meta?.animated?'Animated raster is preserved.':'Raster is invalid or exceeds decode bounds.'));continue;}
  if(processed++>=LIMIT.sources){report.push(resultInfo(source,'source','skipped','Derivative source limit reached.'));continue;}
  let bitmap;
  try{
   bitmap=await codec.decode(bytes,meta.format);
   const width=bitmap?.width,height=bitmap?.height;
   if(!allowedDims(width,height)||width*height!==meta.width*meta.height||!(width===meta.width&&height===meta.height||width===meta.height&&height===meta.width))throw Error('Decoded raster dimensions do not match the checked source');
   const info={source,width,height,full:null,variants:[],blur:null};
   const encode=async(w,h,format,suffix,quality,kind,onlySmaller=false)=>{
    const path=encodedPath(source,suffix,format);if(files.has(path)){report.push(resultInfo(source,kind,'skipped','Derivative filename collision.'));return null;}
    if(count>=LIMIT.files||added>=LIMIT.derivativeBytes||total>=LIMIT.totalBytes){report.push(resultInfo(source,kind,'skipped','Derivative package budget reached.'));return null;}
    try{const encoded=await codec.encode(bitmap,w,h,format,quality),actual=inspectRaster(encoded?.bytes,format);
     if(encoded?.format!==format||!actual?.eligible||actual.width!==w||actual.height!==h)throw Error('Encoded bytes do not match requested raster format and dimensions');
     const size=encoded.bytes.length;if(onlySmaller&&size>=bytes.length){report.push(resultInfo(source,kind,'skipped','WebP did not reduce byte size.'));return null;}
     if(added+size>LIMIT.derivativeBytes||total+size>LIMIT.totalBytes){report.push(resultInfo(source,kind,'skipped','Derivative package budget reached.'));return null;}
     files.set(path,encoded.bytes);added+=size;total+=size;count++;report.push(resultInfo(source,kind,'generated',path+' ('+w+'x'+h+', '+size+' bytes)'));return {path,width:w,height:h,bytes:size};
    }catch(e){report.push(resultInfo(source,kind,'skipped',String(e?.message||e).slice(0,160)));return null;}
   };
   if(cfg.webp.enabled)info.full=await encode(width,height,'webp','-zs-full',cfg.webp.quality,'webp',cfg.webp.onlySmaller);
   if(cfg.responsive.enabled){const format=cfg.webp.enabled?'webp':meta.format;for(const w of cfg.responsive.widths)if(w<width){const h=Math.max(1,Math.round(height*w/width));const v=await encode(w,h,format,'-zs-w'+w,cfg.responsive.quality,'srcset');if(v)info.variants.push(v);}}
   if(cfg.blur.enabled&&cfg.blur.width<width){const w=cfg.blur.width,h=Math.max(1,Math.round(height*w/width));info.blur=await encode(w,h,'png','-zs-blur-'+w,1,'blur');}
   if(info.full||info.variants.length||info.blur)derivatives.set(source,Object.freeze(info));
  }catch(e){report.push(resultInfo(source,'source','skipped',String(e?.message||e).slice(0,160)));}
  finally{try{bitmap?.close?.();}catch{}}
 }
 return {project:p,derivatives,report};
}
const validDerivative=/^assets\/media-[0-9]{3,6}-zs-(?:full|w[0-9]+|blur-[0-9]+)\.(?:png|jpg|webp)$/;
function actualSizes(e,ctx){
 const w=num(e?.w,1,100000,320),flow=ctx.parent?.layout;
 return e?.anchor==='stretch'||flow==='grid'||!!e?.overrides||!!e?.responsive?'100vw':w+'px';
}
/** Apply only the trusted transient map generated by prepareMediaDerivatives,
 * never author-supplied srcset/data attributes. Actual image semantics remain.
 */
export function applyMediaDerivativeElement(node,element,ctx={}){
 if(ctx.mode!=='export'||!eligibleElement(element)||!(ctx.derivatives instanceof Map))return false;
 const info=ctx.derivatives.get(element.content.src);if(!info||info.source!==element.content.src||!canonical.test(info.source))return false;
 const img=node?.tagName==='IMG'?node:element.type==='figure'?node?.querySelector?.('img'):null;if(!img)return false;
 const cfg=opt(ctx.settings),full=info.full&&validDerivative.test(info.full.path)?info.full.path:info.source;
 if(cfg.webp.enabled&&full!==info.source)img.setAttribute('src',full);
 if(cfg.responsive.enabled&&Array.isArray(info.variants)&&info.variants.length){
  const widths=new Map();for(const v of info.variants)if(validDerivative.test(v.path)&&Number.isInteger(v.width)&&v.width>0&&v.width<info.width)widths.set(v.width,v.path);
  if(widths.size){widths.set(info.width,full);img.setAttribute('srcset',[...widths].sort((a,b)=>a[0]-b[0]).map(([w,path])=>path+' '+w+'w').join(', '));img.setAttribute('sizes',actualSizes(element,ctx));}
 }
 if(cfg.blur.enabled&&info.blur&&validDerivative.test(info.blur.path)){
  img.setAttribute('data-zs-blur-thumb',info.blur.path);img.setAttribute('data-zs-blur-radius',String(cfg.blur.blur));img.setAttribute('data-zs-blur-fade',String(cfg.blur.fade));
 }
 return true;
}
const BLUR_RUNTIME=`(() => {
  "use strict";
  const reduce=matchMedia("(prefers-reduced-motion: reduce)");
  const forced=()=>document.documentElement.dataset.zsForceReduce==="true";
  const images=[...document.querySelectorAll("img[data-zs-blur-thumb]")];
  const start=img=>{
    if(img.dataset.zsBlurBound)return;img.dataset.zsBlurBound="true";
    const path=img.getAttribute("data-zs-blur-thumb");
    if(!/^assets\\/media-[0-9]{3,6}-zs-blur-[0-9]+\\.png$/.test(path)||img.complete)return;
    const parent=img.parentElement;if(!parent||img.offsetWidth<1||img.offsetHeight<1)return;
    const prevPosition=parent.style.getPropertyValue("position"),prevPriority=parent.style.getPropertyPriority("position"),madeRelative=getComputedStyle(parent).position==="static";
    if(madeRelative)parent.style.setProperty("position","relative");
    const low=new Image();low.alt="";low.setAttribute("aria-hidden","true");low.className="zs-local-blur-overlay";low.decoding="async";
    const radius=Math.min(8,Math.max(0,Number(img.dataset.zsBlurRadius)||0)),fade=Math.min(700,Math.max(0,Number(img.dataset.zsBlurFade)||0));
    let timer=0,observer,animation,closed=false,finishing=false;
    const place=()=>{if(closed)return;const style=getComputedStyle(img);low.style.left=img.offsetLeft+"px";low.style.top=img.offsetTop+"px";low.style.width=img.offsetWidth+"px";low.style.height=img.offsetHeight+"px";low.style.objectFit=style.objectFit;low.style.objectPosition=style.objectPosition;low.style.borderRadius=style.borderRadius;low.style.opacity=style.opacity;low.style.filter="blur("+radius+"px)";low.style.clipPath="inset(0 round "+style.borderRadius+")";};
    const cleanup=()=>{if(closed)return;closed=true;clearTimeout(timer);observer?.disconnect();animation?.cancel();reduce.removeEventListener?.("change",onReduce);img.removeEventListener("load",loaded);img.removeEventListener("error",cleanup);low.removeEventListener("error",cleanup);low.remove();if(madeRelative&&parent.style.getPropertyValue("position")==="relative"){if(prevPosition)parent.style.setProperty("position",prevPosition,prevPriority);else parent.style.removeProperty("position");}};
    const onReduce=()=>{if(reduce.matches&&finishing)cleanup();};
    const finish=()=>{if(closed||finishing)return;finishing=true;if(!low.complete||!low.naturalWidth||reduce.matches||forced()||!fade||typeof low.animate!=="function"){cleanup();return;}animation=low.animate([{opacity:low.style.opacity||"1"},{opacity:"0"}],{duration:fade,fill:"forwards"});animation.finished.then(cleanup,cleanup);};
    const loaded=()=>{if(typeof img.decode==="function")img.decode().then(finish,cleanup);else finish();};
    place();parent.append(low);low.addEventListener("error",cleanup,{once:true});img.addEventListener("load",loaded,{once:true});img.addEventListener("error",cleanup,{once:true});reduce.addEventListener?.("change",onReduce);
    if(typeof ResizeObserver==="function"){observer=new ResizeObserver(place);observer.observe(img);}
    low.src=path;timer=setTimeout(cleanup,15000);if(img.complete){if(img.naturalWidth)loaded();else cleanup();}
  };
  let io;for(const img of images){if(img.loading==="lazy"&&typeof IntersectionObserver==="function"){io||=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){io.unobserve(e.target);start(e.target);}},{rootMargin:"220px"});io.observe(img);}else start(img);}
})();`;
export function mediaDerivativeSettingsOutput(ctx={}){
 const cfg=opt(ctx.settings||ctx.project?.settings),hasBlur=ctx.mode==='export'&&cfg.blur.enabled&&ctx.derivatives instanceof Map&&[...ctx.derivatives.values()].some(v=>v.blur&&validDerivative.test(v.blur.path));
 return {head:'',preludeCss:'',css:hasBlur?'.zs-local-blur-overlay{position:absolute!important;display:block!important;max-width:none!important;max-height:none!important;margin:0!important;pointer-events:none!important;z-index:1!important}@media print{.zs-local-blur-overlay{display:none!important}}':'',before:'',after:'',script:hasBlur?BLUR_RUNTIME:'',headScript:'',files:new Map(),htmlAttrs:{}};
}
