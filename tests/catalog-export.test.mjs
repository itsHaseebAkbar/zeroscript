import test from 'node:test';
import assert from 'node:assert/strict';
import {CATALOG,EFFECT_PRESETS,BACKGROUND_PRESETS,MOTION_PRESETS,createElement,getCatalogEntry,applyEffect,applyBackground,applyMotion,motionDefinition,elementStyle,layoutStyle,safeUrl,safeBackground} from '../assets/catalog.js';
import {zipFiles,crc32} from '../assets/exporter.js';
test('exact actual catalogue primitives and immutable defaults',()=>{
 assert.equal(CATALOG.length,279);assert.equal(new Set(CATALOG.map(e=>e.type)).size,279);
 for(const d of CATALOG){const a=createElement(d.type),b=createElement(d.type);assert.equal(a.type,d.type);assert.notEqual(a.id,b.id);assert.ok(a.w>0&&a.h>0);assert.equal(a.parentId,null);assert.notEqual(a.style,b.style)}
 const h=createElement('heading',{content:{text:'Custom'},style:{fontSize:52}});assert.equal(h.content.text,'Custom');assert.equal(h.style.fontSize,52);assert.notEqual(getCatalogEntry('heading').content.text,'Custom');
 assert.throws(()=>createElement('invented-provider'));
});
test('real presets change actual typed CSS or finite motion, preserving source object',()=>{
 assert.equal(EFFECT_PRESETS.length,200);assert.equal(BACKGROUND_PRESETS.length,42);assert.equal(MOTION_PRESETS.length,210);
 const e=createElement('image'),a=applyEffect(e,'monochrome');assert.equal(elementStyle(a).filter,'grayscale(1)');assert.equal(e.style.filter,undefined);assert.equal(applyEffect(a,'none').style.filter,undefined);
 assert.throws(()=>applyEffect(createElement('heading'),'monochrome'));
 const b=applyBackground({background:'#fff'},'grid');assert.match(b.background,/repeating-linear-gradient/);
 const m=applyMotion(e,'float',{duration:5000,delay:200});assert.equal(m.motion.duration,2500);assert.equal(motionDefinition(m.motion).iterations,2);assert.equal(motionDefinition(m.motion).duration*2,5000);assert.equal(e.motion,null);
 assert.equal(layoutStyle(createElement('container',{layout:'grid',style:{gridColumns:3}}))['grid-template-columns'],'repeat(3,minmax(0,1fr))');
});
test('closed style and URL validation rejects script/style injection and remote media',()=>{
 for(const value of ['javascript:alert(1)','data:text/html;base64,AAA','file:///secret','//evil.invalid/x','../x','https://user:pass@example.com/'])assert.equal(safeUrl(value),'');
 for(const value of ['https://evil.invalid/x.png','../secret.png','/api/secret.png','data:image/svg+xml;base64,AAA','assets/x.png?secret=1'])assert.equal(safeUrl(value,{media:true}),'');
 assert.equal(safeUrl('assets/real.png',{media:true}),'assets/real.png');assert.equal(safeUrl('https://example.com/'),'https://example.com/');assert.equal(safeUrl('#about'),'#about');assert.equal(safeUrl('/'),'/');assert.equal(safeUrl('/',{media:true}),'');for(const blocked of ['//','//evil.invalid','/../','/%2e%2e/','/javascript:bad'])assert.equal(safeUrl(blocked),'');
 assert.equal(safeBackground('url(https://evil.invalid/)','#fff'),'#fff');
 const malicious=elementStyle(createElement('text',{style:{background:'red;position:fixed',color:'red}</style>',filter:'url(https://evil.invalid/)',fontFamily:'</style><script>alert(1)</script>'}}));assert.equal(malicious.background,'transparent');assert.equal(malicious.color,'#17212d');assert.equal(malicious.filter,undefined);assert.equal(malicious['font-family'],undefined);
});
test('store ZIP local header, CRC32, central directory and path safety',async()=>{
 const f=new Map([['index.html','<!doctype html><h1>Local</h1>'],['styles.css','body{margin:0}'],['assets/media-001.png',new Uint8Array([1,2,3,4])]]);const blob=zipFiles(f),b=new Uint8Array(await blob.arrayBuffer()),d=new DataView(b.buffer),dec=new TextDecoder();assert.equal(blob.type,'application/zip');assert.equal(d.getUint32(0,true),0x04034b50);assert.equal(crc32(new TextEncoder().encode('123456789')),0xcbf43926);
 let off=0;for(const [name,value]of f){assert.equal(d.getUint32(off,true),0x04034b50);assert.equal(d.getUint16(off+8,true),0);const size=d.getUint32(off+22,true),len=d.getUint16(off+26,true),start=off+30+len;assert.equal(dec.decode(b.subarray(off+30,start)),name);assert.equal(d.getUint32(off+14,true),crc32(b.subarray(start,start+size)));const expected=typeof value==='string'?new TextEncoder().encode(value):value;assert.deepEqual(b.subarray(start,start+size),expected);off=start+size;}
 assert.equal(d.getUint32(off,true),0x02014b50);const end=b.length-22;assert.equal(d.getUint32(end,true),0x06054b50);assert.equal(d.getUint16(end+10,true),3);assert.equal(d.getUint32(end+16,true),off);assert.throws(()=>zipFiles({'../escaped.html':'bad'}));
});

test('preview CSP pins the exact trusted navigation script bytes',async()=>{
 const {readFile}=await import('node:fs/promises'),{createHash}=await import('node:crypto');
 const source=await readFile(new URL('../assets/exporter.js',import.meta.url),'utf8');
 const {runInNewContext}=await import('node:vm');
 const literal=source.match(/const PREVIEW_JS=(`[\s\S]*?`);/)[1];
 assert.ok(!literal.includes('${'),'no dynamic user substitutions in trusted script');
 const script=runInNewContext(literal,Object.create(null),{timeout:100});
 const pinned=source.match(/const PREVIEW_SCRIPT_HASH='([^']+)'/)[1];
 assert.equal(createHash('sha256').update(script,'utf8').digest('base64'),pinned);
 assert.match(source,/script-src 'sha256-/);
 assert.match(script,/event\.preventDefault\(\)/);
 assert.doesNotMatch(script,/window\.parent|location\.href|history\.pushState/);
});

test('authored native input default serializes to value attribute without exporting password text',async()=>{
 const {renderElement}=await import('../assets/catalog.js');class Node{constructor(tag){this.tagName=tag;this.children=[];this.attrs={};this.classList={add(){}};this.value='';this.textContent='';}setAttribute(k,v){this.attrs[k]=String(v)}append(...nodes){this.children.push(...nodes)}}
 const doc={createElement:tag=>new Node(tag)};
 for(const kind of ['text','number','date']){const value=kind==='date'?'2026-12-26':kind==='number'?'25':'Authored sample';const n=renderElement(createElement('input',{content:{inputType:kind,text:value}}),doc,{styled:false});assert.equal(n.children[1].attrs.value,value);}
 const p=renderElement(createElement('input',{content:{inputType:'password',text:'Never export this'}}),doc,{styled:false});assert.equal(p.children[1].attrs.value,undefined);assert.equal(p.children[1].value,'');
 const a=renderElement(createElement('textarea',{content:{text:'Authored note'}}),doc,{styled:false});assert.equal(a.children[1].textContent,'Authored note');
});

test('every canonical element type exposes bounded own opacity through the common CSS compiler',()=>{for(const d of CATALOG){const e=createElement(d.type,{style:{opacity:.4}});assert.equal(elementStyle(e).opacity,'0.4',d.type);assert.equal(elementStyle({...e,style:{...e.style,opacity:0}}).opacity,'0',d.type);assert.equal(elementStyle({...e,style:{...e.style,opacity:1}}).opacity,'1',d.type);} });
