/* ZeroScript S129: conservative syntax-aware compaction of generated static files.
 * No author CSS/JS assets are read or modified. No code is evaluated.
 * Preserve all author text, attributes, inline script bytes, CSS values,
 * JS line terminators and ASI boundaries. Retain ambiguous JavaScript whole.
 */
export const MINIFICATION_SETTING=Object.freeze({
 id:'S129',label:'Safe generated-file minification',status:'available',
 description:'Compact only generated HTML/CSS/JS whitespace where semantics can be preserved. HTML body text and inline script bytes stay exact; CSS values and custom properties stay exact. JavaScript with ambiguous regex, division or template syntax is retained unchanged. Custom author styles/scripts are never minified.',
 controls:Object.freeze([
  Object.freeze({key:'enabled',label:'Minify generated files',type:'checkbox',default:false}),
  Object.freeze({key:'html',label:'Compact HTML shell',type:'checkbox',default:true}),
  Object.freeze({key:'css',label:'Compact CSS rule boundaries',type:'checkbox',default:true}),
  Object.freeze({key:'js',label:'Compact safe JS indentation',type:'checkbox',default:true})
 ])
});
const utf8=new TextEncoder();
const bytes=s=>utf8.encode(s).length;
const rawTags=new Set(['script','style','title','textarea','xmp','iframe','noembed','noframes','noscript']);
const white=s=>/^[\t\n\f\r ]*$/.test(s);
const less=(original,value,reason)=>value.length<original.length?{text:value,reason}:{text:original,reason:'No removable safe whitespace.'};
const unchanged=(text,reason)=>({text,reason});
/** Tokenize generated shell without parsing/evaluating or refetching resources.
 * Only head/shell text whitespace is removed. Every body byte remains intact.
 */
export function minifyGeneratedHtml(source){
 if(typeof source!=='string')throw TypeError('HTML source must be text');
 let out='',i=0,bodyStarted=false,bodyEnded=false,raw='',seenHtml=false,seenHead=false;
 const lower=source.toLowerCase();
 while(i<source.length){
  if(raw){
   let at=lower.indexOf('</'+raw,i);
   while(at>=0&&!/[\s>]/.test(lower[at+raw.length+2]||''))at=lower.indexOf('</'+raw,at+2);
   if(at<0)return unchanged(source,'Unclosed raw HTML element.');
   out+=source.slice(i,at);i=at;raw='';
  }
  if(source[i]!=='<'){
   const end=source.indexOf('<',i),stop=end<0?source.length:end,t=source.slice(i,stop);
   if((bodyStarted&&!bodyEnded)||!white(t))out+=t;
   i=stop;continue;
  }
  if(source.startsWith('<!--',i)){
   const end=source.indexOf('-->',i+4);if(end<0)return unchanged(source,'Unclosed HTML comment.');
   out+=source.slice(i,end+3);i=end+3;continue;
  }
  let j=i+1,quote='';
  for(;j<source.length;j++){const c=source[j];if(quote){if(c===quote)quote='';}else if(c==='"'||c==="'")quote=c;else if(c==='>')break;}
  if(j>=source.length||quote)return unchanged(source,'Unclosed HTML tag.');
  const t=source.slice(i,j+1),m=t.match(/^<(\/?)([A-Za-z][A-Za-z0-9:-]*)(?=[\s/>])/);
  if(!m){if(!/^<!doctype\s+html\s*>$/i.test(t))return unchanged(source,'Unrecognized generated HTML token.');}
  else{
   const closing=m[1]==='/',tag=m[2].toLowerCase();
   if(tag==='html'&&!closing)seenHtml=true;
   if(tag==='head'&&!closing)seenHead=true;
   if(tag==='body'){if(closing)bodyEnded=true;else bodyStarted=true;}
   if(tag==='plaintext')return unchanged(source,'Plaintext HTML is not compacted.');
   if(!closing&&rawTags.has(tag)&&!t.endsWith('/>'))raw=tag;
  }
  out+=t;i=j+1;
 }
 if(raw||!seenHtml||!seenHead||!bodyStarted||!bodyEnded)return unchanged(source,'Not a complete generated HTML shell.');
 return less(source,out,'Removed only insignificant document-shell whitespace; body and raw elements preserved.');
}
/** CSS lexical scanner: remove whitespace only before a new top-level rule
 * or after a complete rule. Never touch declarations or selector interiors.
 */
export function minifyGeneratedCss(source){
 if(typeof source!=='string')throw TypeError('CSS source must be text');
 if(/@charset\b|<!--|-->/i.test(source))return unchanged(source,'Special CSS document tokens retained.');
 let out='',i=0,between=true,stack=[];
 const close={')':'(',']':'[','}':'{'};
 while(i<source.length){
  const c=source[i],n=source[i+1];
  if(c==='/'&&n==='*'){const end=source.indexOf('*/',i+2);if(end<0)return unchanged(source,'Unclosed CSS comment.');out+=source.slice(i,end+2);i=end+2;continue;}
  if(c==='"'||c==="'"){
   let j=i+1,closed=false;for(;j<source.length;j++){if(source[j]==='\\'){j++;continue;}if(source[j]===c){closed=true;break;}}
   if(!closed)return unchanged(source,'Unclosed CSS string.');out+=source.slice(i,j+1);i=j+1;between=false;continue;
  }
  if(c==='\\'){if(i+1>=source.length)return unchanged(source,'Incomplete CSS escape.');out+=source.slice(i,i+2);i+=2;between=false;continue;}
  if(/[\t\n\f\r ]/.test(c)){
   let j=i+1;while(j<source.length&&/[\t\n\f\r ]/.test(source[j]))j++;
   if(!between||stack.length)out+=source.slice(i,j);
   i=j;continue;
  }
  if(c==='('||c==='['||c==='{'){stack.push(c);between=false;}
  else if(Object.hasOwn(close,c)){if(stack.pop()!==close[c])return unchanged(source,'Unbalanced CSS structure.');between=stack.length===0&&c==='}';}
  else if(c===';'&&stack.length===0)between=true;
  else between=false;
  out+=c;i++;
 }
 if(stack.length)return unchanged(source,'Unbalanced CSS structure.');
 return less(source,out,'Removed whitespace only at complete top-level CSS rule boundaries.');
}
/** Conservative JS lexical indentation compaction. No joining lines or
 * stripping comments. Any unclassified slash or template token retains
 * the original entire script to avoid regex/division/ASI ambiguity.
 */
export function minifyGeneratedJs(source){
 if(typeof source!=='string')throw TypeError('JS source must be text');
 if(source.includes('<!--')||source.includes('-->')||source.startsWith('#!'))return unchanged(source,'Special JavaScript lexical syntax retained.');
 let out='',i=0,mode='code',lineStart=true,quote='';
 while(i<source.length){
  const c=source[i],n=source[i+1];
  if(mode==='code'&&lineStart&&(c===' '||c==='\t')){i++;continue;}
  if(c==='\r'||c==='\n'||c==='\u2028'||c==='\u2029'){
   if(mode==='string')return unchanged(source,'Unescaped line terminator in JavaScript string.');
   if(mode==='line')mode='code';out+=c;i++;lineStart=true;continue;
  }
  lineStart=false;
  if(mode==='line'){out+=c;i++;continue;}
  if(mode==='block'){if(c==='*'&&n==='/'){out+='*/';i+=2;mode='code';}else{out+=c;i++;}continue;}
  if(mode==='string'){
   if(c==='\\'){if(i+1>=source.length)return unchanged(source,'Incomplete JavaScript escape.');out+=c+n;i+=2;if(n==='\r'&&source[i]==='\n'){out+='\n';i++;}continue;}
   out+=c;i++;if(c===quote){mode='code';quote='';}continue;
  }
  if(c==='"'||c==="'"){mode='string';quote=c;out+=c;i++;continue;}
  if(c==='\`')return unchanged(source,'Template-literal JavaScript retained unchanged.');
  if(c==='/'&&n==='/'){mode='line';out+='//';i+=2;continue;}
  if(c==='/'&&n==='*'){mode='block';out+='/*';i+=2;continue;}
  if(c==='/')return unchanged(source,'Regex or division syntax retained unchanged.');
  if(c==='\\')return unchanged(source,'Ambiguous JavaScript escape retained.');
  out+=c;i++;
 }
 if(mode==='block'||mode==='string')return unchanged(source,'Unclosed JavaScript token.');
 return less(source,out,'Removed only leading horizontal indentation outside JavaScript tokens; all line terminators preserved.');
}
/** Apply only to generated root HTML, styles.css and script.js.
 * Never touches styles/global-custom.css, scripts/global-custom.js, assets,
 * or any nested path. Returns actual UTF-8 byte accounting.
 */
export function minifyGeneratedPackage(files,settings={}){
 if(!(files instanceof Map))throw TypeError('Generated package must be a file map');
 const s=settings?.S129||{},report={enabled:s.enabled===true,before:0,after:0,bytesSaved:0,files:[]};
 if(!report.enabled)return report;
 for(const [path,source] of files){
  if(typeof source!=='string')continue;
  const html=/^[a-z0-9][a-z0-9_-]{0,100}\.html$/i.test(path);
  const fn=html&&s.html!==false?minifyGeneratedHtml:/^(?:styles|site-settings|page-[0-9]{3})\.css$/.test(path)&&s.css!==false?minifyGeneratedCss:/^(?:script|site-head|components|page-script-[0-9]{3})\.js$/.test(path)&&s.js!==false?minifyGeneratedJs:null;
  if(!fn)continue;
  const result=fn(source),before=bytes(source),after=bytes(result.text);
  if(after>before)throw Error('Compaction unexpectedly increased generated file size');
  if(after<before)files.set(path,result.text);
  report.before+=before;report.after+=after;report.files.push({path,before,after,bytesSaved:before-after,reason:result.reason});
 }
 report.bytesSaved=report.before-report.after;return report;
}
