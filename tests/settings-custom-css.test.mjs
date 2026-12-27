import test from 'node:test';
import assert from 'node:assert/strict';
import {CUSTOM_CSS_SETTING,validateCustomCssSetting as validate,customCssSettingsOutput as output} from '../assets/settings-custom-css.js';
const code='/* original spacing */\r\n:root { --brand: #2ec4b6; }\r\n.card > h2 { color: var(--brand); transform: translateY(calc(2px + 1rem)); }\r\n@media (max-width: 640px) { .card { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); } }\r\n@supports (display: grid) { .card:has(> p) { padding: clamp(8px, 2vw, 20px); } }\r\n@keyframes fade { from { opacity: 0; } to { opacity: 1; } }\r\n';
const settings=source=>({S139:{enabled:true,acknowledged:true,source}});
test('S139 actual editable source bytes, explicit authorization, export-only separate stylesheet',()=>{
 assert.equal(CUSTOM_CSS_SETTING.id,'S139');assert.equal(CUSTOM_CSS_SETTING.status,'available');
 assert.deepEqual(validate(code),{ok:true,source:code});
 const x=output({mode:'export',settings:settings(code)});assert.equal(x.head,'<link rel="stylesheet" href="styles/global-custom.css">');assert.equal(x.files.get('styles/global-custom.css'),code);assert.equal(x.css+x.script+x.headScript+x.before+x.after,'');
 const bytes=new TextEncoder().encode(x.files.get('styles/global-custom.css'));assert.deepEqual(bytes,new TextEncoder().encode(code));
 for(const mode of ['preview','editor','design']){const y=output({mode,settings:settings(code)});assert.equal(y.head,'');assert.equal(y.files.size,0);assert.equal(y.css+y.script,'');}
 assert.equal(output({mode:'export',settings:{S139:{enabled:false,source:code}}}).files.size,0);
 assert.throws(()=>output({mode:'export',settings:{S139:{enabled:true,acknowledged:false,source:code}}}),/Acknowledge/);
 assert.equal(validate({enabled:false,source:'@import "bad.css";'}).ok,true);
});
test('ordinary local author CSS, styles, comments and quoted content are accepted unchanged',()=>{
 const cases=[
  '.a { display:flex; background: linear-gradient(45deg, #fff, rgb(20,30,40)); }',
  '@layer design { .a { filter: blur(2px) saturate(1.2); } }',
  '@container (min-width: 400px) { .a { rotate: 10deg; } }',
  '@scope (.article) { p { color: color-mix(in srgb, red, blue); } }',
  '@page { margin: 10mm; }',
  '.a:nth-child(2n + 1) { clip-path: polygon(0% 0%, 100% 0%, 50% 100%); }',
  '.a::before { content: "A semicolon ; and curly { } and @import as text"; }',
  '.a { /* url(https://example.test) is only a comment */ color: #123456; }',
  '.a { animation-timing-function: cubic-bezier(.2,.3,.4,.5); transform: matrix(1,0,0,1,0,0); }',
  '@starting-style { .a { opacity: 0; } }'
 ];
 for(const source of cases)assert.deepEqual(validate(source),{ok:true,source},source);
});
test('resource-bearing at-rules, URL forms, escapes, token-splitting and unsafe functions are rejected',()=>{
 const cases=[
  '@import "https://evil.invalid/x.css"; .a { color:red; }',
  '@IMPORT "local.css"; .a { color:red; }',
  '@im/**/port "local.css"; .a { color:red; }',
  '@font-face { font-family:a; src:local("Arial"); }',
  '@namespace a "http://evil.invalid"; .a { color:red; }',
  '.a { background: URL(assets/test.png); }',
  '.a { background: url /**/(assets/test.png); }',
  '.a { background: u/**/r/**/l(assets/test.png); }',
  '.a { background: image-set("assets/test.png" 1x); }',
  '.a { background: -webkit-image-set("assets/test.png" 1x); }',
  '.a { background: image("assets/test.png"); }',
  '.a { background: src("assets/test.png"); }',
  '.a { background: cross-fade(50%, red, blue); }',
  '.a { background: paint(custom); }',
  '.a { background: element(#other); }',
  '.a { --x: url(assets/test.png); background: var(--x); }',
  '.a { content: attr(data-name); }',
  '.a { width: expression(alert(1)); }',
  '.a { behavior: something; }',
  '.a { -moz-binding: something; }',
  '.a { background: mystery("assets/test.png"); }',
  '.a { background: u\\72l(assets/test.png); }',
  '.a { content: "http://evil.invalid"; }',
  '.a { content: "//evil.invalid"; }',
  '.a { content: "data:image/png,AAAA"; }',
  '.a { color: red; } </style><script>alert(1)</script>'
 ];
 for(const source of cases){const v=validate(source);assert.equal(v.ok,false,source);assert.ok(v.reason);assert.throws(()=>output({mode:'export',settings:settings(source)}),/Custom CSS cannot be exported/);assert.equal(output({mode:'preview',settings:settings(source)}).files.size,0);}
});
test('bounded UTF-8, structural lexical balance and invalid payload handling',()=>{
 for(const s of ['', '/* just a comment */', 'a color:red;', '.a {color:red;', '.a { color:rgb(1,2,3; }', '.a[title="x" {color:red;}', '.a { content:"unclosed; }', '.a { content:"line\nbreak"; }', '.a { color:red; /* nope', '.a { color:red; */ }', '.a { color:\u0000red; }','\ufeff.a{color:red}','.a{color:red;}'+' '.repeat(32768),'.a{content:"'+'😀'.repeat(9000)+'";}', '.a{'+'('.repeat(65)+'x'+')'.repeat(65)+'}'])assert.equal(validate(s).ok,false,s.slice(0,70));
 assert.equal(validate({enabled:false,source:'x'.repeat(33000)}).ok,false);
 assert.equal(validate(null).ok,false);assert.equal(validate({enabled:true,acknowledged:true,source:123}).ok,false);
});
