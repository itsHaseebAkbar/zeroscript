/* ZeroScript opt-in static-export custom CSS.
 * Never evaluate, inject into editor/Preview, fetch, or execute this text.
 * The separate stylesheet preserves the exact accepted UTF-8 source bytes.
 */
const MAX_CSS_BYTES=32768;
const MAX_NESTING=64;
export const CUSTOM_CSS_SETTING=Object.freeze({
 id:'S139',label:'Global custom CSS',status:'available',
 description:'Static export only: append a separate authored CSS file after generated styles. Explicit opt-in. A bounded local styling subset permits ordinary selectors, declarations, responsive rules and keyframes, but blocks resource loading, CSS escapes, unsafe at-rules and HTML. Browser syntax may still affect styling; nothing is evaluated in the editor or Preview.',
 controls:Object.freeze([
  Object.freeze({key:'enabled',label:'Export custom CSS',type:'checkbox',default:false}),
  Object.freeze({key:'acknowledged',label:'I understand this CSS may change exported site styling',type:'checkbox',default:false}),
  Object.freeze({key:'source',label:'Local CSS source (32 KiB maximum)',type:'textarea',default:'',maxLength:MAX_CSS_BYTES})
 ])
});
const AT_RULES=new Set(['media','supports','layer','container','keyframes','-webkit-keyframes','scope','starting-style','page']);
const FUNCTIONS=new Set([
 // CSS math, custom properties and color. Resource-bearing functions are not in this allowlist.
 'calc','min','max','clamp','var','env','round','mod','rem','sin','cos','tan','asin','acos','atan','atan2','pow','sqrt','exp','log','hypot','abs','sign','calc-size',
 'rgb','rgba','hsl','hsla','hwb','lab','lch','oklab','oklch','color','color-mix','light-dark','contrast-color',
 'linear-gradient','radial-gradient','conic-gradient','repeating-linear-gradient','repeating-radial-gradient','repeating-conic-gradient',
 'matrix','matrix3d','translate','translatex','translatey','translatez','translate3d','scale','scalex','scaley','scalez','scale3d','rotate','rotatex','rotatey','rotatez','rotate3d','skew','skewx','skewy','perspective',
 'blur','brightness','contrast','drop-shadow','grayscale','hue-rotate','invert','opacity','saturate','sepia',
 'cubic-bezier','steps','linear','repeat','minmax','fit-content','anchor','anchor-size',
 'is','where','not','has','nth-child','nth-last-child','nth-of-type','nth-last-of-type','lang','dir','host','host-context','slotted','part','state','selector',
 'circle','ellipse','inset','polygon','path','shape','xywh','rect','counter','counters','symbols','scroll','view'
]);
const RESOURCE_FUNCTIONS=new Set(['url','src','image','image-set','-webkit-image-set','cross-fade','-webkit-cross-fade','paint','element','-moz-element','attr','expression','local','format','tech']);
const BLOCKED_PROPERTIES=new Set(['behavior','-ms-behavior','-moz-binding']);
const BAD_LITERAL=/(?:https?|ftp|file|data|javascript|vbscript|blob):|\/\//i;
const IDENT_START=/[A-Za-z_\-\u0080-\uffff]/;
const IDENT_PART=/[A-Za-z0-9_\-\u0080-\uffff]/;
const fail=reason=>({ok:false,reason});
const ok=source=>({ok:true,source});
/** Strip CSS comments for lexical analysis only. This deliberately collapses
 * comments too, so even suspicious split identifiers cannot bypass validation.
 * The original bytes are returned unchanged, never this analysis string.
 */
function lexicalText(source){
 let out='',quote='';
 for(let i=0;i<source.length;i++){
  const c=source[i],n=source[i+1];
  if(quote){if(c==='\n'||c==='\r')return fail('A CSS string may not contain an unescaped line break.');out+=c;if(c===quote)quote='';continue;}
  if(c==='"'||c==="'"){quote=c;out+=c;continue;}
  if(c==='/'&&n==='*'){const end=source.indexOf('*/',i+2);if(end<0)return fail('A CSS comment is not closed.');i=end+1;continue;}
  if(c==='*'&&n==='/')return fail('Unexpected CSS comment terminator.');
  out+=c;
 }
 if(quote)return fail('A CSS string is not closed.');
 return ok(out);
}
function scan(source){
 if(typeof source!=='string')return fail('Custom CSS must be plain text.');
 if(source.length>MAX_CSS_BYTES||new TextEncoder().encode(source).length>MAX_CSS_BYTES)return fail('Custom CSS exceeds 32 KiB of UTF-8 text.');
 if(!source.trim())return fail('Enter CSS rules before enabling custom CSS.');
 if(/[\\\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\ufeff]/.test(source))return fail('CSS escapes, byte-order marks and control characters are not permitted in this export-only subset.');
 const lex=lexicalText(source);if(!lex.ok)return lex;
 const text=lex.source;
 if(!text.trim())return fail('Custom CSS contains no rules.');
 if(text.includes('<'))return fail('HTML-like angle brackets are not permitted in custom CSS. Use min/max-width media conditions instead of less-than syntax.');
 if(BAD_LITERAL.test(text))return fail('External, data, file, blob and protocol-relative URL literals are not permitted.');
 const stack=[];
 const close={')':'(',']':'[','}':'{'};
 let hasRule=false;
 const push=c=>{stack.push(c);return stack.length<=MAX_NESTING;};
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(c==='"'||c==="'"){const end=text.indexOf(c,i+1);if(end<0)return fail('A CSS string is not closed.');i=end;continue;}
  if(c==='@'){
   let end=i+1;while(end<text.length&&IDENT_PART.test(text[end]))end++;
   const name=text.slice(i+1,end).toLowerCase();if(!AT_RULES.has(name))return fail('Unsupported or resource-bearing CSS at-rule: @'+(name||'?')+'.');
   i=end-1;continue;
  }
  if(IDENT_START.test(c)){
   let end=i+1;while(end<text.length&&IDENT_PART.test(text[end]))end++;
   const name=text.slice(i,end).toLowerCase();let after=end;while(after<text.length&&/\s/.test(text[after]))after++;
   if(RESOURCE_FUNCTIONS.has(name)&&text[after]==='(')return fail('Resource-bearing or unsafe CSS function is not permitted: '+name+'().');
   if(BLOCKED_PROPERTIES.has(name)&&text[after]===':')return fail('Unsafe legacy CSS property is not permitted: '+name+'.');
   if(text[end]==='('&&!FUNCTIONS.has(name))return fail('Unsupported CSS function: '+name+'().');
   i=end-1;continue;
  }
  if(c==='('||c==='['||c==='{'){
   if(c==='{')hasRule=true;
   if(!push(c))return fail('Custom CSS nesting exceeds 64 levels.');
  }else if(Object.hasOwn(close,c)){
   if(stack.pop()!==close[c])return fail('Unbalanced CSS parentheses, brackets or braces.');
  }
 }
 if(stack.length)return fail('Unbalanced CSS parentheses, brackets or braces.');
 if(!hasRule)return fail('Custom CSS must contain at least one rule block.');
 return ok(source);
}
/** Raw string validates the lexical subset. Setting object additionally
 * enforces explicit opt-in acknowledgment; disabled text is not exported.
 */
export function validateCustomCssSetting(value){
 if(typeof value==='string')return scan(value);
 if(!value||typeof value!=='object'||Array.isArray(value))return fail('Invalid custom CSS setting.');
 if(value.enabled!==true){
  if(value.source!==undefined&&(typeof value.source!=='string'||value.source.length>MAX_CSS_BYTES||new TextEncoder().encode(value.source).length>MAX_CSS_BYTES))return fail('Custom CSS exceeds 32 KiB or is not plain text.');
  return {ok:true,source:'',disabled:true};
 }
 if(value.acknowledged!==true)return fail('Acknowledge the export-only custom CSS warning before enabling it.');
 return scan(value.source);
}
export function customCssSettingsOutput(ctx={}){
 const files=new Map(),empty={head:'',preludeCss:'',css:'',before:'',after:'',script:'',headScript:'',files,htmlAttrs:{}};
 if(ctx.mode!=='export')return empty;
 const settings=ctx.settings||ctx.project?.settings||{},value=settings.S139;
 if(!value||value.enabled!==true)return empty;
 const checked=validateCustomCssSetting(value);
 if(!checked.ok)throw Error('Custom CSS cannot be exported: '+checked.reason);
 files.set('styles/global-custom.css',checked.source);
 return {...empty,head:'<link rel="stylesheet" href="styles/global-custom.css">'};
}
