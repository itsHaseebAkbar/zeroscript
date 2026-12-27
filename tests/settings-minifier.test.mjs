import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {createHash} from 'node:crypto';
import {MINIFICATION_SETTING,minifyGeneratedHtml,minifyGeneratedCss,minifyGeneratedJs,minifyGeneratedPackage} from '../assets/settings-minifier.js';
const digest=x=>createHash('sha256').update(x).digest('hex');
const inline='  const x = "  keep  ";\n  window.z = x;\n';
const body='<body>\n  <main><p>Hello <strong> world </strong> !</p>\n    <pre>   first\n    second  </pre><code> a  b </code>\n    <textarea>  keep\n  this </textarea><img alt="  exact  " src="assets/local.png">\n  </main>\n  <script>\n  const s = "literal < text";\n</script>\n  </body>';
const html='<!doctype html>\n<html lang="en">\n <head>\n  <title>  exact title  </title>\n  <script>'+inline+'</script>\n  <style>\n  .x { color: red; }\n  </style>\n </head>\n '+body+'\n</html>\n';
const css='/* retain license */\n\n  :root { --token: { x: 1 }  next; --formula: calc(100% -  20px); }\n  .a .b { content: "  a } b  "; width: calc(100% - 2rem); }\n @media (max-width: 600px) {\n .a { color: red; }\n }\n';
const js='(() => {\n  const text = "  keep  //  ";\n  function noReturn(){\n    return\n    {value: 1};\n  }\n  /* preserve this\n     comment exactly */\n  globalThis.result = [text, noReturn(), 3];\n})();\n';
test('S129 HTML token shell compaction preserves actual authored body and inline CSP script bytes',()=>{
 assert.equal(MINIFICATION_SETTING.id,'S129');const compact=minifyGeneratedHtml(html);
 assert.ok(compact.text.length<html.length);assert.ok(compact.text.includes(body));assert.ok(compact.text.includes('<title>  exact title  </title>'));
 const first=compact.text.match(/<script>([\s\S]*?)<\/script>/)[1];assert.equal(first,inline);assert.equal(digest(first),digest(inline));assert.ok(compact.text.includes('<style>\n  .x { color: red; }\n  </style>'));
 assert.equal(minifyGeneratedHtml('<html><head></head><body>text').text,'<html><head></head><body>text');
 assert.equal(minifyGeneratedHtml('<!doctype html><html><head><script>no close').text,'<!doctype html><html><head><script>no close');
});
test('CSS top-level boundary compaction preserves all custom property, calc, selector and string whitespace',()=>{
 const result=minifyGeneratedCss(css);
 assert.ok(result.text.length<css.length);assert.ok(result.text.includes('/* retain license */'));
 for(const value of ['--token: { x: 1 }  next;','--formula: calc(100% -  20px);','.a .b { content: "  a } b  "; width: calc(100% - 2rem); }','@media (max-width: 600px) {\n .a { color: red; }\n }'])assert.ok(result.text.includes(value),value);
 assert.equal(minifyGeneratedCss(' .a { content: "unclosed; }').text,' .a { content: "unclosed; }');
 assert.equal(minifyGeneratedCss(' @charset "UTF-8"; .a{color:red} ').text,' @charset "UTF-8"; .a{color:red} ');
});
test('JS safe indentation compaction keeps line terminators, ASI behavior, strings and comments',()=>{
 const result=minifyGeneratedJs(js);assert.ok(result.text.length<js.length);
 assert.equal((result.text.match(/\n/g)||[]).length,(js.match(/\n/g)||[]).length);
 assert.ok(result.text.includes('return\n{value: 1};'));assert.ok(result.text.includes('/* preserve this\n     comment exactly */'));
 const a={},b={};runInNewContext(js,a);runInNewContext(result.text,b);assert.deepEqual(JSON.stringify(a.result),JSON.stringify(b.result));assert.equal(a.result[1],undefined);
 for(const source of ['  const r = /[a-z]/g;\n  r.test("a");','  const n = 4 / 2;\n  n;','  const s = `a\n  b`;','  let s = "unclosed;','  /* unclosed'])assert.equal(minifyGeneratedJs(source).text,source);
});
test('actual existing generated export navigation JS compacts and retains navigation behavior',async()=>{
 const source=await readFile(new URL('../assets/exporter.js',import.meta.url),'utf8'),literal=source.match(/const EXPORT_JS=(`[\s\S]*?`);/)[1];
 assert.ok(!literal.includes('${'));const runtime=runInNewContext(literal,Object.create(null)),compact=minifyGeneratedJs(runtime);assert.ok(compact.text.length<runtime.length);
 const invoke=code=>{const nodes=['about.html','index.html'].map(href=>({href,attrs:{},getAttribute(){return this.href},setAttribute(k,v){this.attrs[k]=v}}));runInNewContext(code,{location:{pathname:'/about.html'},document:{querySelectorAll:()=>nodes}});return nodes.map(n=>n.attrs)};
 assert.deepEqual(invoke(runtime),invoke(compact.text));assert.deepEqual(invoke(compact.text),[{'aria-current':'page'},{}]);
});
test('package minification reports actual UTF-8 savings and never touches custom/source assets',()=>{
 const custom='  .x { color: red; }\n',customScript='  var x = 1;\n',nested='  '+html;
 const files=new Map([['index.html',html],['about.html',html],['404.html',html],['styles.css',css],['script.js',js],['styles/global-custom.css',custom],['scripts/global-custom.js',customScript],['assets/custom.html',nested],['assets/image.png',new Uint8Array([1,2])]]);
 const original=new Map(files),report=minifyGeneratedPackage(files,{S129:{enabled:true}});
 assert.equal(report.files.length,5);assert.ok(report.bytesSaved>0);assert.equal(report.before-report.after,report.bytesSaved);
 const sum=(map,paths)=>paths.reduce((n,p)=>n+new TextEncoder().encode(map.get(p)).length,0),paths=report.files.map(x=>x.path);assert.equal(sum(original,paths)-sum(files,paths),report.bytesSaved);
 for(const path of ['styles/global-custom.css','scripts/global-custom.js','assets/custom.html','assets/image.png'])assert.equal(files.get(path),original.get(path));
 const disabled=new Map([['index.html',html],['styles.css',css],['script.js',js]]);assert.equal(minifyGeneratedPackage(disabled,{S129:{enabled:false}}).bytesSaved,0);assert.equal(disabled.get('index.html'),html);
 const onlyCss=new Map(disabled);assert.deepEqual(minifyGeneratedPackage(onlyCss,{S129:{enabled:true,html:false,js:false}}).files.map(x=>x.path),['styles.css']);assert.equal(onlyCss.get('script.js'),js);
});
