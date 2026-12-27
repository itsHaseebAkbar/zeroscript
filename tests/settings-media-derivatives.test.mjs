import test from 'node:test';
import assert from 'node:assert/strict';
import {Script} from 'node:vm';
import {MEDIA_DERIVATIVE_SETTINGS,inspectRaster,prepareMediaDerivatives,applyMediaDerivativeElement,mediaDerivativeSettingsOutput} from '../assets/settings-media-derivatives.js';
// Header-only synthetic containers are used for parser and codec-contract tests;
// no test claims real pixel decode. Actual Canvas encoding must be proven in Chrome.
const chunk=(type,payload)=>{const a=new Uint8Array(12+payload.length),d=new DataView(a.buffer);d.setUint32(0,payload.length);a.set(new TextEncoder().encode(type),4);a.set(payload,8);return a;};
const concat=parts=>{const a=new Uint8Array(parts.reduce((n,x)=>n+x.length,0));let i=0;for(const v of parts){a.set(v,i);i+=v.length;}return a;};
function png(w,h,{animated=false,size=80}={}){const ih=new Uint8Array(13),d=new DataView(ih.buffer);d.setUint32(0,w);d.setUint32(4,h);ih[8]=8;ih[9]=6;return concat([new Uint8Array([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),...(animated?[chunk('acTL',new Uint8Array(8))]:[]),chunk('IDAT',new Uint8Array(size).fill(42)),chunk('IEND',new Uint8Array())]);}
function jpg(w,h){const a=new Uint8Array([255,216,255,192,0,11,8,0,0,0,0,1,1,0,0,255,217]),d=new DataView(a.buffer);d.setUint16(7,h);d.setUint16(9,w);return a;}
function webp(w,h){const a=new Uint8Array(26),d=new DataView(a.buffer);a.set(new TextEncoder().encode('RIFF'));d.setUint32(4,18,true);a.set(new TextEncoder().encode('WEBPVP8L'),8);d.setUint32(16,5,true);a[20]=0x2f;d.setUint32(21,(w-1)|((h-1)<<14),true);return a;}
const cfg={S071:{enabled:true,thumbWidth:32,blurPx:2,fadeMs:300},S123:{enabled:true,quality:80,onlySmaller:true},S124:{enabled:true,small:160,medium:320,large:640,quality:78}};
const src='assets/media-001.png',e={id:'first',type:'image',w:420,content:{src,alt:'Local media'}},project={id:'qa',pages:[{elements:[e,{...e,id:'second',type:'figure'}]}]};
const fakeCodec=()=>{const calls=[],codec={async decode(bytes,format){const m=inspectRaster(bytes,format);calls.push(['decode',m.width,m.height]);return{width:m.width,height:m.height,close(){calls.push(['close'])}}},async encode(bitmap,w,h,format,quality){calls.push(['encode',w,h,format,quality]);return{format,bytes:format==='webp'?webp(w,h):format==='jpg'?jpg(w,h):png(w,h,{size:5})}}};return {codec,calls}};
test('exact S071/S123/S124 and bounded raster header checks',()=>{
 assert.deepEqual(MEDIA_DERIVATIVE_SETTINGS.map(x=>x.id),['S071','S123','S124']);
 assert.deepEqual(inspectRaster(png(1024,768),'png'),{width:1024,height:768,format:'png',animated:false,eligible:true});
 assert.equal(inspectRaster(png(120,80,{animated:true}),'png').eligible,false);
 assert.equal(inspectRaster(png(120,80,{animated:true}),'png').animated,true);
 assert.equal(inspectRaster(png(8192,8192),'png').eligible,false);
 assert.equal(inspectRaster(png(100,100).subarray(0,50),'png'),null);
 assert.deepEqual(inspectRaster(jpg(640,480),'jpg'),{width:640,height:480,format:'jpg',animated:false,eligible:true});
 assert.deepEqual(inspectRaster(webp(160,90),'webp'),{width:160,height:90,format:'webp',animated:false,eligible:true});
 assert.equal(inspectRaster(webp(160,90),'png'),null);
});
test('deduplicated real-width derivative contract preserves original model and bytes',async()=>{
 const original=png(800,400),files=new Map([[src,original]]),before=structuredClone(project),{codec,calls}=fakeCodec();
 const out=await prepareMediaDerivatives(project,files,cfg,{codec});
 assert.deepEqual(project,before);assert.deepEqual(out.project,before);assert.notEqual(out.project,project);assert.equal(files.get(src),original);
 assert.equal(out.derivatives.size,1);assert.equal(calls.filter(x=>x[0]==='decode').length,1);assert.equal(calls.filter(x=>x[0]==='close').length,1);
 const d=out.derivatives.get(src);assert.equal(d.full.path,'assets/media-001-zs-full.webp');assert.deepEqual(d.variants.map(x=>[x.width,x.height]),[[160,80],[320,160],[640,320]]);assert.deepEqual([d.blur.width,d.blur.height],[32,16]);
 for(const v of [d.full,...d.variants,d.blur]){const ext=v.path.split('.').pop(),meta=inspectRaster(files.get(v.path),ext);assert.deepEqual([meta.width,meta.height],[v.width,v.height]);}
 assert.equal(out.report.filter(x=>x.status==='generated').length,5);
 const attrs=new Map(),img={tagName:'IMG',setAttribute:(k,v)=>attrs.set(k,v)};
 assert.equal(applyMediaDerivativeElement(img,e,{mode:'export',settings:cfg,derivatives:out.derivatives}),true);
 assert.equal(attrs.get('src'),d.full.path);assert.equal(attrs.get('sizes'),'420px');assert.equal(attrs.get('data-zs-blur-thumb'),d.blur.path);assert.match(attrs.get('srcset'),/zs-w160.webp 160w, .*zs-w640.webp 640w, .*zs-full.webp 800w/);
 const figure={tagName:'FIGURE',querySelector:q=>q==='img'?img:null};assert.equal(applyMediaDerivativeElement(figure,{...e,type:'figure',anchor:'stretch'},{mode:'export',settings:cfg,derivatives:out.derivatives}),true);assert.equal(attrs.get('sizes'),'100vw');
 assert.equal(applyMediaDerivativeElement(img,e,{mode:'preview',settings:cfg,derivatives:out.derivatives}),false);
 const runtime=mediaDerivativeSettingsOutput({mode:'export',settings:cfg,derivatives:out.derivatives});assert.match(runtime.css,/zs-local-blur-overlay/);assert.match(runtime.script,/img.decode\(\).then\(finish,cleanup\)/);assert.match(runtime.script,/prefers-reduced-motion/);assert.match(runtime.script,/IntersectionObserver/);new Script(runtime.script);
 assert.equal(mediaDerivativeSettingsOutput({mode:'preview',settings:cfg,derivatives:out.derivatives}).script,'');
});
test('unsupported/animated/oversized and no-upscale paths stay original; invalid encoding never referenced',async()=>{
 const files=new Map([[src,png(100,80,{animated:true})],['assets/media-002.png',png(9000,8000)],['assets/media-003.png',png(20,10)],['assets/media-004.webp',webp(800,400)]]);
 const p={pages:[{elements:[...files.keys()].map((path,i)=>({id:String(i),type:'image',content:{src:path},w:100}))}]};
 const {codec,calls}=fakeCodec(),out=await prepareMediaDerivatives(p,files,cfg,{codec});
 assert.equal(calls.filter(x=>x[0]==='decode').length,1);assert.equal(out.derivatives.get('assets/media-003.png').variants.length,0);assert.equal(out.derivatives.get('assets/media-003.png').blur,null);
 assert.ok(out.report.some(x=>x.detail.includes('Animated')));assert.ok(out.report.some(x=>x.detail.includes('bounds')));assert.ok(out.report.some(x=>x.detail.includes('canonical')));
 const bad=new Map([[src,png(800,400)]]),fake=fakeCodec().codec;fake.encode=async()=>({format:'webp',bytes:webp(1,1)});
 const rejected=await prepareMediaDerivatives(project,bad,cfg,{codec:fake});assert.equal(rejected.derivatives.size,0);assert.equal(bad.size,1);assert.ok(rejected.report.every(x=>x.status==='skipped'));
});
test('WebP conversion only when smaller and exact path safety',async()=>{
 const original=png(800,400,{size:1}),files=new Map([[src,original]]),fake=fakeCodec().codec;
 const originalEncode=fake.encode;fake.encode=async(bitmap,w,h,format,quality)=>{const v=await originalEncode(bitmap,w,h,format,quality);if(format==='webp'&&w===800){const bigger=new Uint8Array(250);bigger.set(v.bytes);const d=new DataView(bigger.buffer);d.setUint32(4,242,true);bigger.set(new TextEncoder().encode('JUNK'),26);d.setUint32(30,216,true);return {format,bytes:bigger};}return v;};
 const out=await prepareMediaDerivatives(project,files,{S123:{enabled:true,onlySmaller:true}},{codec:fake});assert.equal(out.derivatives.size,0);assert.equal(files.size,1);assert.match(out.report[0].detail,/did not reduce|do not match/);
 const badSrc={...e,content:{src:'https://evil.invalid/x.png'}};const no=new Map([[badSrc.content.src,original]]);const res=await prepareMediaDerivatives({pages:[{elements:[badSrc]}]},no,cfg,{codec:fake});assert.equal(res.derivatives.size,0);assert.equal(no.size,1);
});
