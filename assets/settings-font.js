/* S054: one author-supplied, local WOFF2 face. A CLOSED font family and display
 * enum; no remote URLs, system font harvesting, font conversion or licensing claim. */
export const LOCAL_FONT_FAMILY='ZeroScript Local Font';
export const LOCAL_FONT_PATH='assets/site-font.woff2';
export const LOCAL_FONT_DATA_PREFIX='data:font/woff2;base64,';
export const LOCAL_FONT_MAX_LENGTH=1900000;
export const LOCAL_FONT_MAX_BYTES=Math.floor((LOCAL_FONT_MAX_LENGTH-LOCAL_FONT_DATA_PREFIX.length)/4)*3;
export const LOCAL_FONT_MAX_SFNT_BYTES=16*1024*1024;
export const FONT_DISPLAY_VALUES=Object.freeze(['auto','block','swap','fallback','optional']);
const checkbox=(key,label,defaultValue=false)=>({key,label,type:'checkbox',default:defaultValue});
const font={key:'data',label:'Licensed local WOFF2 file',type:'font',mime:'font/woff2',default:'',maxLength:LOCAL_FONT_MAX_LENGTH};
export const FONT_SETTINGS=Object.freeze([{id:'S054',label:'Font display strategy',status:'available',reason:'One local WOFF2 face, with explicit text binding or custom font family. Font file must be licensed for web embedding and redistribution.',description:'Upload a real WOFF2 file, choose font-display, and optionally apply it to text elements. No external font download.',controls:[checkbox('enabled','Enable local font'),font,{key:'display',label:'Font display',type:'select',default:'swap',options:FONT_DISPLAY_VALUES.map(value=>({value,label:value}))},checkbox('applyToText','Use local font on all text elements')]}]);
const fail=()=>{throw Error('Choose a valid, single-face WOFF2 font (up to approximately 1.4 MB; 16 MiB decompressed limit).');};
const canonicalBase64=bytes=>{let out='';for(let i=0;i<bytes.length;i+=8192)out+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(out);};
/** Header and size checks defend storage/serialization; only browser font decoding
 * determines whether the actual compressed font is usable. */
export function validateWoff2Bytes(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length<50||bytes.length>LOCAL_FONT_MAX_BYTES)fail();
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),u32=offset=>d.getUint32(offset,false),u16=offset=>d.getUint16(offset,false);
 const signature=u32(0),flavor=u32(4),length=u32(8),tables=u16(12),reserved=u16(14),sfnt=u32(16),compressed=u32(20),mo=u32(28),ml=u32(32),mOriginal=u32(36),po=u32(40),pl=u32(44);
 // Restrict to a single conventional TrueType/OpenType face, not TTC collections.
 if(signature!==0x774f4632||![0x00010000,0x4f54544f].includes(flavor)||length!==bytes.length||tables<1||tables>128||reserved!==0||sfnt<12+16*tables||sfnt>LOCAL_FONT_MAX_SFNT_BYTES||compressed<1||compressed>length-48-tables)fail();
 // Optional metadata/private regions must be wholly within the payload, after
 // at least the compressed bytes and one directory byte for each table.
 const least=48+tables+compressed;
 const bounds=(offset,size)=>offset>=least&&size>0&&offset+size<=length;
 if(mo===0?(ml!==0||mOriginal!==0):(!bounds(mo,ml)||mOriginal<1||mOriginal>LOCAL_FONT_MAX_SFNT_BYTES))fail();
 if(po===0?pl!==0:!bounds(po,pl))fail();
 if(mo&&po&&mo+ml>po)fail();
 return bytes;
}
export function decodeLocalFontData(data){
 if(typeof data!=='string'||data.length>LOCAL_FONT_MAX_LENGTH||!data.startsWith(LOCAL_FONT_DATA_PREFIX))fail();const encoded=data.slice(LOCAL_FONT_DATA_PREFIX.length);
 if(encoded.length%4||! /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(encoded))fail();
 let raw;try{raw=atob(encoded);}catch{fail();}const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));if(canonicalBase64(bytes)!==encoded)fail();return validateWoff2Bytes(bytes);
}
export function validateLocalFontSetting(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!['enabled','data','display','applyToText'].includes(k)))throw Error('Unsupported local font settings.');
 const s={enabled:value.enabled??false,data:value.data??'',display:value.display??'swap',applyToText:value.applyToText??false};
 if(typeof s.enabled!=='boolean'||typeof s.applyToText!=='boolean'||typeof s.data!=='string'||!FONT_DISPLAY_VALUES.includes(s.display))throw Error('Invalid local font settings.');
 if(s.data)decodeLocalFontData(s.data);else if(s.enabled)throw Error('Upload and decode a licensed WOFF2 font before enabling it.');
 return s;
}
/** Actual browser decoder. FontFace.load is deliberately checked without adding
 * a probe face to document.fonts; nothing is fetched and no page style changes. */
export async function verifyLocalFontData(data){
 const bytes=decodeLocalFontData(data);if(typeof globalThis.FontFace!=='function')throw Error('This browser cannot validate local WOFF2 fonts.');
 let timer;try{const face=new FontFace('ZeroScript Local Font Probe',bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));const loaded=await Promise.race([face.load(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Local font decoding timed out.')),8000);})]);if(loaded.status!=='loaded')throw Error('The browser could not decode this WOFF2 font.');return data;}catch{throw Error('The browser could not decode this WOFF2 font. Choose a valid, licensed, single-face font.');}finally{clearTimeout(timer);}
}
export async function verifyLocalFontFile(file){
 if(!file||typeof file.arrayBuffer!=='function'||typeof file.name!=='string'||! /\.woff2$/i.test(file.name)||!Number.isFinite(file.size)||file.size>LOCAL_FONT_MAX_BYTES||file.size<50)fail();
 const bytes=validateWoff2Bytes(new Uint8Array(await file.arrayBuffer()));if(bytes.length!==file.size)fail();const data=LOCAL_FONT_DATA_PREFIX+canonicalBase64(bytes);return verifyLocalFontData(data);
}
const textTypes=['heading','text','button','link','list','card','quote','definition-list','data-table','figure','badge','alert','progress','meter','rating','statistic','pricing-card','testimonial','feature-card','callout','accordion','breadcrumbs','navigation','checklist','select','radio-group','checkbox','range','color-picker','file-input','timeline','steps','bar-chart','address','input','textarea'];
const read=settings=>settings&&Object.hasOwn(settings,'S054')?validateLocalFontSetting(settings.S054):null;
const family='"'+LOCAL_FONT_FAMILY+'",system-ui,sans-serif';
function faceCss(src,s){return '@font-face{font-family:"'+LOCAL_FONT_FAMILY+'";src:url("'+src+'") format("woff2");font-style:normal;font-weight:400;font-display:'+s.display+';}';}
function textCss(scope,s){if(!s.applyToText)return '';return '\n'+textTypes.map(type=>scope+' .zs-content-'+type).join(',')+'{font-family:'+family+' !important;}';}
/** Scoped editor styles never touch labels, menus or other app chrome. */
export function fontDesignCss(settings,scope='#canvas-board'){if(scope!=='#canvas-board'&&scope!=='.canvas-board')throw Error('Local font must stay on the page canvas.');const s=read(settings);return s?.enabled?faceCss(s.data,s)+textCss(scope,s):'';}
export function fontSettingsOutput(ctx={}){const out={head:'',css:'',before:'',after:'',script:'',files:new Map(),htmlAttrs:{}};const s=read(ctx.settings);if(!s?.enabled)return out;const exported=ctx.mode==='export';const src=exported?LOCAL_FONT_PATH:s.data;out.css=faceCss(src,s)+textCss('.zs-page',s);if(exported)out.files.set(LOCAL_FONT_PATH,decodeLocalFontData(s.data));return out;}
