/* Closed typed validation for the 29 original expansion widgets.
 * Preserve optional omitted fields and old inert extension metadata without
 * coercion, default-injection or mutation. Legacy renderer clamping/padding is
 * retained for relational values and short rows; safety is validated on write. */
import {EXTRA_CATALOG,extraInspectorFields} from './element-expansion.js';
const enc=new TextEncoder(),reserved=new Set(['__proto__','prototype','constructor']),catalog=new Map(EXTRA_CATALOG.map(d=>[d.type,d]));
const fail=m=>{throw Error(m)},plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&(Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null);
const fields=Object.fromEntries(EXTRA_CATALOG.map(d=>[d.type,Object.fromEntries(extraInspectorFields(d).map(f=>[f.key,{type:f.type,min:f.min??null,max:f.max??null,options:(f.options||[]).map(x=>x[0]),...(d.type==='figure'&&f.key==='src'?{media:true,video:false}:{})}]))]));
// Checklist renderer already accepts this optional legacy key even though the
// original inspector/default omitted it. Preserve old authored required state.
fields.checklist.required={type:'checkbox',min:null,max:null,options:[]};
export const LEGACY_WIDGET_TYPES=Object.freeze([...catalog.keys()]);
export function legacyWidgetFields(){return JSON.parse(JSON.stringify(fields));}
const bytes=s=>enc.encode(s).length,scalarText=(v,maxBytes,maxChars=Infinity)=>typeof v==='string'&&!v.includes('\0')&&bytes(v)<=maxBytes&&Array.from(v).length<=maxChars;
function inert(v,depth,count){if(++count.n>150000||depth>30)fail('Legacy extension metadata exceeds JSON bounds.');if(v===null||typeof v==='boolean')return;if(typeof v==='string'){if(!scalarText(v,2*1024*1024))fail('Invalid legacy metadata string.');return;}if(typeof v==='number'){if(!Number.isFinite(v)||Math.abs(v)>1e15)fail('Invalid legacy metadata number.');return;}if(Array.isArray(v)){if(v.length>10000)fail('Legacy metadata array too large.');for(const x of v)inert(x,depth+1,count);return;}if(plain(v)){const keys=Object.keys(v);if(keys.length>3000)fail('Legacy metadata object too large.');for(const key of keys){if(reserved.has(key)||bytes(key)>128||/[\x00-\x1f\x7f]/.test(key))fail('Unsafe legacy metadata key.');inert(v[key],depth+1,count);}return;}fail('Invalid legacy metadata value.');}
function link(v,safeUrl,media=false,video=false){if(!scalarText(v,2*1024*1024)||v.trim()!==v||/[\x00-\x1f\x7f]/.test(v)||v.includes('\\')||v.startsWith('//'))fail('Unsafe legacy link or media value.');if(v&&(!safeUrl||!safeUrl(v,{media,video})))fail('Unsupported legacy link or media source.');}
export function validateLegacyWidgetContent(type,c,safeUrl){if(!catalog.has(type))return false;if(!plain(c))fail('Invalid legacy widget content.');const rules=fields[type],count={n:0};for(const key of Object.keys(c)){if(reserved.has(key)||bytes(key)>128||/[\x00-\x1f\x7f]/.test(key))fail('Unsafe legacy content key.');const v=c[key],f=Object.hasOwn(rules,key)?rules[key]:null;
 // Old generic backend guarded these keys on every element; keep that guard
 // even where a renderer ignores extra content fields.
 if(key==='href'||key==='src'||key==='poster'){link(v,safeUrl,key!=='href',false);continue;}
 if(!f){inert(v,0,count);continue;}
 if(f.type==='checkbox'){if(typeof v!=='boolean')fail('Invalid legacy boolean: '+key);}else if(f.type==='number'){if(typeof v!=='number'||!Number.isFinite(v)||v<f.min||v>f.max)fail('Invalid legacy number: '+key);}else if(!scalarText(v,80000,20000))fail('Invalid legacy text: '+key);
 if(f.options.length&&!f.options.includes(v))fail('Invalid legacy choice: '+key);
 }
 if(type==='color-picker'&&Object.hasOwn(c,'valueText')&&!/^#[0-9a-f]{6}$/i.test(c.valueText))fail('Legacy color must be six-digit hex.');
 if(Object.hasOwn(c,'itemsText')&&Object.hasOwn(rules,'itemsText')){const rows=c.itemsText.split(/\r?\n/).map(v=>v.trim()).filter(Boolean);if(rows.length>100||rows.some(v=>Array.from(v).length>1000))fail('Legacy widget supports at most 100 rows of 1,000 characters.');if(['breadcrumbs','navigation'].includes(type)){for(const row of rows){const href=row.split('|')[1]?.trim();if(href)link(href,safeUrl);}}}
 if(type==='data-table'&&Object.hasOwn(c,'headers')&&c.headers.split('|').map(x=>x.trim()).filter(Boolean).length>16)fail('Legacy table supports at most 16 headings.');
 return true;}
