import test from 'node:test';import assert from 'node:assert/strict';import {Script} from 'node:vm';import {generatedNodeToJsx,reactPackage,REACT_FORMAT} from '../assets/export-react.js';
const text=nodeValue=>({nodeType:3,nodeValue});
const style=(props={},important=[])=>{const keys=Object.keys(props);return {length:keys.length,item:i=>keys[i],getPropertyValue:k=>props[k],getPropertyPriority:k=>important.includes(k)?'important':''}};
function elem(localName,attrs={},children=[],extra={}){const obj={nodeType:1,localName,namespaceURI:'http://www.w3.org/1999/xhtml',attrs:{...attrs},childNodes:children,style:style(),...extra};Object.defineProperty(obj,'attributes',{get:()=>Object.entries(obj.attrs).map(([name,value])=>({name,value:String(value)}))});obj.getAttribute=k=>Object.hasOwn(obj.attrs,k)?obj.attrs[k]:null;obj.setAttribute=(k,v)=>obj.attrs[k]=String(v);obj.outerHTML='<'+localName+'>'+children.map(x=>x.nodeValue||x.outerHTML||'').join('')+'</'+localName+'>';return obj;}
const svg=(tag,attrs,children=[])=>elem(tag,attrs,children,{namespaceURI:'http://www.w3.org/2000/svg'});
test('actual JSX semantic tags, safe text/attrs, styles and native uncontrolled field defaults',()=>{
 const e=elem('main',{class:'zs-page','aria-label':'One'},[
  elem('h1',{id:'heading'},[text('Hello <script>alert(1)</script> & {x}')]),
  elem('label',{for:'name'},[text('Name'),elem('input',{id:'name',type:'text',required:'',value:'old' },[],{type:'text',value:'actual'})]),
  elem('textarea',{name:'message'},[text('old')],{value:'Real\ntext'}),
  elem('select',{name:'topic'},[elem('option',{value:'a',selected:''},[text('A')]),elem('option',{value:'b'},[text('B')])],{options:[{value:'a',selected:false},{value:'b',selected:true}]}),
  elem('input',{type:'checkbox',checked:''},[],{type:'checkbox',checked:true,value:'1'}),
  elem('div',{style:'color:red'},[text('Literal text')],{style:style({'background-color':'#ff0000','--zs-token':'#12ab34','-webkit-text-stroke':'1px #fff'})}),
  svg('svg',{viewBox:'0 0 100 100'},[svg('path',{'stroke-width':'2',d:'M0 0 L10 10'})])
 ]);const jsx=generatedNodeToJsx(e);
 assert.match(jsx,/<main className=\{"zs-page"\}/);assert.match(jsx,/\\u003cscript>/);assert.doesNotMatch(jsx,/<script>/);
 assert.match(jsx,/htmlFor=\{"name"\}/);assert.match(jsx,/required=\{true\}/);assert.match(jsx,/defaultValue=\{"actual"\}/);assert.doesNotMatch(jsx,/value=\{"old"\}/);assert.match(jsx,/<textarea.*defaultValue=\{"Real\\ntext"\} \/>/);assert.match(jsx,/<select.*defaultValue=\{"b"\}/);assert.match(jsx,/defaultChecked=\{true\}/);assert.match(jsx,/"backgroundColor":"#ff0000"/);assert.match(jsx,/"WebkitTextStroke":"1px #fff"/);assert.match(jsx,/strokeWidth=\{"2"\}/);assert.doesNotMatch(jsx,/dangerouslySetInnerHTML/);assert.match(generatedNodeToJsx(elem('div',{inert:''})),/inert=\{""\}/);
});
test('reject executable/unsupported markup and unsafe resources; preserve exact literal expressions',()=>{
 for(const n of [elem('script',{},[text('alert(1)')]),elem('div',{onclick:'x()'}),elem('iframe',{src:'https://evil.invalid'}),elem('img',{src:'https://evil.invalid/a.png'}),elem('a',{href:'javascript:alert(1)'}),elem('div',{style:'x'},[],{style:style({'color':'red'},['color'])}),elem('div',{style:'x'},[],{style:style({'background-image':'url(https://evil.invalid)'})})])assert.throws(()=>generatedNodeToJsx(n));
 assert.throws(()=>generatedNodeToJsx(elem('img',{src:'data:image/svg+xml;base64,AAAA'})),/inline SVG data/);assert.match(generatedNodeToJsx(elem('a',{href:'https://example.com/'},[text('Go')])) ,/https:\/\/example.com/);
 assert.match(generatedNodeToJsx(elem('img',{src:'assets/media-001.png',alt:'Photo',srcset:'assets/media-001.png 800w, assets/media-001-zs-w320.webp 320w'})),/srcSet/);
});
function documentFor(file,visitor,content){
 const headChildren=[elem('title',{},[text(file)]),elem('link',{rel:'stylesheet',href:'styles.css'}),elem('script',{src:'site-head.js'}),elem('script',{src:visitor})];
 const head={children:headChildren,cloneNode(){const children=headChildren.map(x=>elem(x.localName,x.attrs,x.childNodes));const clone={children,querySelectorAll:q=>children.filter(x=>x.localName===q)};for(const c of children)c.remove=()=>children.splice(children.indexOf(c),1);Object.defineProperty(clone,'outerHTML',{get:()=>'<head>'+children.map(c=>'<'+c.localName+Object.entries(c.attrs).map(([k,v])=>' '+k+'="'+v+'"').join('')+'>'+c.childNodes.map(x=>x.nodeValue||'').join('')+'</'+c.localName+'>').join('')+'</head>'});return clone;}};
 const script=headChildren.at(-1);script.parentNode=head;
 return {file,script,dom:{head,body:elem('body',{'data-zs-test':'yes'},[content]),documentElement:elem('html',{lang:'en'})}};
}
test('real multi-page React package shape, local public assets and trusted runtime after mount',()=>{
 const files=new Map([['index.html','old static'],['about.html','old about'],['styles.css','body{}'],['script.js','/* trusted */'],['site-head.js','/* early */'],['assets/media-001.png',new Uint8Array([1,2,3])]]);
 const docs=[documentFor('index.html','script.js',elem('main',{},[elem('a',{href:'about.html'},[text('About')])])),documentFor('about.html','script.js',elem('main',{},[elem('h2',{},[text('About')])]))];
 const pkg=reactPackage({documents:docs,files,settings:{S145:{format:REACT_FORMAT}}});assert.equal(pkg.enabled,true);assert.equal(pkg.entries.length,2);assert.equal(files.get('index.html'),'old static');
 assert.match(pkg.files.get('src/pages/page-000.jsx'),/export default function Page/);assert.match(pkg.files.get('src/pages/page-000.jsx'),/<a href=\{"about.html"\}/);assert.match(pkg.files.get('src/pages/page-001.jsx'),/<h2>\{"About"\}<\/h2>/);
 assert.doesNotMatch(pkg.files.get('index.html'),/src="script.js"/);assert.match(pkg.files.get('index.html'),/src="\/site-head.js"/);assert.match(pkg.files.get('index.html'),/src="\/src\/pages\/page-000.jsx"/);assert.match(pkg.files.get('index.html'),/This React website requires JavaScript/);assert.throws(()=>reactPackage({documents:docs,files,settings:{S145:{format:REACT_FORMAT},S134:{enabled:true}}}),/offline service-worker/);
 assert.equal(pkg.files.get('public/assets/media-001.png'),files.get('assets/media-001.png'));assert.equal(pkg.files.get('public/styles.css'),'body{}');assert.equal(pkg.files.get('public/script.js'),'/* trusted */');
 assert.match(pkg.files.get('src/bootstrap.jsx'),/flushSync\(\(\) => root.render\(<Page \/>\)\)/);assert.match(pkg.files.get('src/bootstrap.jsx'),/script.src = url.href/);assert.match(pkg.files.get('vite.config.js'),/page1:resolve\(root,"about.html"\)/);
 assert.equal(JSON.parse(pkg.files.get('package.json')).dependencies.react,'^18.3.1');assert.match(pkg.files.get('REACT.md'),/npm install/);assert.match(pkg.files.get('react-export-report.json'),/not built/);
 assert.equal(reactPackage({files,settings:{S145:{format:'vanilla'}}}).files,files);assert.throws(()=>reactPackage({documents:docs,files:new Map([...files,['scripts/global-custom.js','x']]),settings:{S145:{format:REACT_FORMAT}}}),/custom JavaScript/);
});
