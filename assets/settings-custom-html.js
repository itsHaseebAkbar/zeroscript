/* Export-only, explicitly acknowledged local semantic HTML fragments.
 * Strict bounded lexical parser; never parse in a resource-loading DOM.
 * This is not arbitrary executable HTML, provider code or analytics injection. */
const MAX=16000,MAX_NODES=512,MAX_DEPTH=16;
const C=(key,label,type,d,extra={})=>Object.freeze({key,label,type,default:d,...extra});
const D=(id,label,description)=>Object.freeze({id,label,description,status:'available',controls:Object.freeze([C('enabled','Enabled','checkbox',false),C('acknowledged','I understand this is export-only, allowlisted HTML','checkbox',false),C('html','HTML fragment','textarea','',{maxLength:MAX})])});
export const CUSTOM_HTML_SETTINGS=Object.freeze([
 D('S136','Custom head HTML','Export-only public author metadata from an allowlist. No scripts, external resources, base, redirects or duplicate managed SEO tags.'),
 D('S137','Custom body start HTML','Export-only bounded semantic text, lists, details and local links positioned at the start of the exported body.'),
 D('S138','Custom body end HTML','Export-only bounded semantic text, lists, details and local links positioned at the end of the exported body.')
]);
const HEAD_NAMES=new Set(['author','keywords','copyright','application-name','category','subject','publisher','rights']);
const VOID=new Set(['meta','br','hr']);
const INLINE=new Set(['span','strong','em','b','i','small','mark','code','cite','a','time','br','kbd','samp','abbr','sub','sup']);
const BODY=new Set([...INLINE,'div','section','aside','header','footer','p','h1','h2','h3','h4','h5','h6','pre','blockquote','ul','ol','li','dl','dt','dd','hr','address','details','summary']);
const PHRASING=new Set([...INLINE,'p','h1','h2','h3','h4','h5','h6','summary','dt']);
const ENTITIES=Object.freeze({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:'\u00a0',copy:'\u00a9',reg:'\u00ae',mdash:'\u2014',ndash:'\u2013',hellip:'\u2026'});
const esc=v=>String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
function invalid(message){throw Error('Custom HTML: '+message)}
function decode(value){return value.replace(/&(#(?:x[0-9a-fA-F]+|[0-9]+)|[A-Za-z][A-Za-z0-9]*);/g,(token,key)=>{if(key[0]==='#'){const hex=key[1]?.toLowerCase()==='x',n=Number.parseInt(key.slice(hex?2:1),hex?16:10);if(!Number.isInteger(n)||n<1||n>0x10ffff||(n>=0xd800&&n<=0xdfff)||(n<32&&![9,10,13].includes(n))||n===127)invalid('invalid character entity.');return String.fromCodePoint(n)}if(!Object.hasOwn(ENTITIES,key))invalid('unsupported character entity '+token+'.');return ENTITIES[key]})}
function customId(value){return /^custom-[a-zA-Z0-9_-]{1,80}$/.test(value)}
function localHref(value){return /^#[a-zA-Z0-9_-]{0,128}$/.test(value)||/^(?:\.\/)?[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}\.html(?:#[a-zA-Z0-9_-]{1,128})?$/.test(value)}
function boundedText(v,max=500){return v.length<=max&&!/[\u0000-\u001f\u007f]/.test(v)}
const validLang=v=>/^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*$/.test(v)&&v.length<=35;
function validateAttr(tag,name,value,head,ids){
 if(head){if(name==='name'){if(!HEAD_NAMES.has(value.toLowerCase()))invalid('head metadata name is not allowed: '+value+'.');return value.toLowerCase()}if(name==='content'&&boundedText(value,1000))return value;invalid('head attribute is not allowed: '+name+'.')}
 if(name==='id'){if(!customId(value)||ids.has(value))invalid('use a unique custom-* ID.');ids.add(value);return value}
 if(name==='class'){const tokens=value.trim().split(/\s+/);if(!tokens.length||tokens.length>8||!tokens.every(customId))invalid('class names must use custom-* tokens.');return [...new Set(tokens)].join(' ')}
 if(name==='title'||name==='aria-label'){if(!boundedText(value,300))invalid('invalid accessible text attribute.');return value}
 if(name==='lang'){if(!validLang(value))invalid('invalid language tag.');return value}
 if(name==='dir'){if(!['ltr','rtl','auto'].includes(value))invalid('invalid writing direction.');return value}
 if(name==='aria-hidden'){if(!['true','false'].includes(value))invalid('aria-hidden must be true or false.');return value}
 if(tag==='a'&&name==='href'){if(!localHref(value))invalid('links must be local .html paths or fragment links.');return value}
 if(tag==='time'&&name==='datetime'){if(!/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2})?(?:Z|[+-]\d{2}:\d{2})?)?$/.test(value))invalid('datetime must be a bounded ISO date or timestamp.');return value}
 if(tag==='ol'&&name==='start'||tag==='li'&&name==='value'){if(!/^[1-9]\d{0,3}$/.test(value))invalid('list numbers must be 1–9999.');return value}
 if(tag==='ol'&&name==='reversed'||tag==='details'&&name==='open'){if(value!==''&&value.toLowerCase()!==name)invalid('invalid boolean attribute.');return ''}
 invalid('attribute is not allowed: '+name+'.');
}
function checkParent(tag,stack){const parent=stack.at(-1)?.tag;if(parent==='ul'||parent==='ol'){if(tag!=='li')invalid('lists may contain only list items.')}if(tag==='li'&&!['ul','ol'].includes(parent))invalid('list item must be inside a list.');if(parent==='dl'&&!['dt','dd'].includes(tag))invalid('definition lists may contain only terms and definitions.');if(['dt','dd'].includes(tag)&&parent!=='dl')invalid('term or definition must be inside a definition list.');if(parent==='pre'&&tag!=='code')invalid('preformatted blocks may only contain text and code.');if(PHRASING.has(parent)&&!INLINE.has(tag))invalid('block element nested in inline or paragraph content.');if(tag==='a'&&stack.some(x=>x.tag==='a'))invalid('nested links are not allowed.');if(tag==='summary'&&parent!=='details')invalid('summary must be the first child of details.');const p=stack.at(-1);if(parent==='details'){if(tag==='summary'){if(p.summary||p.content)invalid('details must have one summary first.');p.summary=true;}else{if(!p.summary)invalid('details must begin with a summary.');p.content=true;}}if(['header','footer','address'].includes(tag)&&stack.some(x=>['header','footer','address'].includes(x.tag)))invalid('nested landmarks are not allowed.');}
const isSpace=ch=>ch!==undefined&&/[\t\r\n ]/.test(ch);
function parseFragment(raw,head=false){
 if(typeof raw!=='string')invalid('fragment must be text.');if(raw.length>MAX)invalid('fragment exceeds '+MAX+' characters.');if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(raw))invalid('unsupported control character.');
 const out=[],stack=[],ids=new Set,metaNames=new Set;let i=0,nodes=0;
 const readName=()=>{const start=i;if(!/[A-Za-z]/.test(raw[i]||''))invalid('expected a tag or attribute name.');i++;while(/[A-Za-z0-9-]/.test(raw[i]||''))i++;return raw.slice(start,i).toLowerCase()};
 const skipSpace=()=>{const start=i;while(isSpace(raw[i]))i++;return i!==start};
 const textToken=()=>{const start=i;while(i<raw.length&&raw[i]!=='<')i++;const value=decode(raw.slice(start,i));if(head&&value.trim())invalid('head fragments may contain only public meta tags.');const p=stack.at(-1);if(['ul','ol','dl'].includes(p?.tag)&&value.trim())invalid('list content must use the correct child tags.');if(p?.tag==='details'&&value.trim()){if(!p.summary)invalid('details must start with a summary.');p.content=true;}out.push(esc(value));};
 while(i<raw.length){if(raw[i]!=='<'){textToken();continue;}i++;if(++nodes>MAX_NODES)invalid('too many tags.');if(['!','?'].includes(raw[i]))invalid('comments, doctypes and processing instructions are not allowed.');const closing=raw[i]==='/';if(closing)i++;const tag=readName();if(head?tag!=='meta':!BODY.has(tag))invalid('tag is not allowed: '+tag+'.');
  if(closing){skipSpace();if(raw[i++]!=='>')invalid('malformed closing tag.');const top=stack.pop();if(!top||top.tag!==tag||VOID.has(tag))invalid('unbalanced closing tag '+tag+'.');if(tag==='details'&&!top.summary)invalid('details requires a summary.');out.push('</'+tag+'>');continue;}
  if(!head)checkParent(tag,stack);const attrs=new Map;let self=false;for(;;){const spaced=skipSpace();if(raw[i]==='>'){i++;break;}if(raw[i]==='/'&&raw[i+1]==='>'){i+=2;self=true;break;}if(i>=raw.length)invalid('unterminated tag.');if(!spaced)invalid('attributes must be separated by whitespace.');if(attrs.size>=10)invalid('too many attributes.');const name=readName();if(attrs.has(name))invalid('duplicate attribute '+name+'.');const afterName=i;skipSpace();let value='';if(raw[i]==='='){i++;skipSpace();const quote=raw[i++];if(quote!=='"'&&quote!=="'")invalid('attribute values must be quoted.');const start=i;while(i<raw.length&&raw[i]!==quote)i++;if(i>=raw.length)invalid('unterminated attribute value.');value=decode(raw.slice(start,i++));if(!boundedText(value,1000))invalid('invalid attribute value.');}else{const bool=tag==='ol'&&name==='reversed'||tag==='details'&&name==='open';if(!bool)invalid('attribute requires a quoted value: '+name+'.');i=afterName;}attrs.set(name,validateAttr(tag,name,value,head,ids));}
  if(self&&!VOID.has(tag))invalid('only void elements may self-close.');if(head){if(attrs.size!==2||!attrs.has('name')||!attrs.has('content'))invalid('meta tags require exactly name and content.');if(metaNames.has(attrs.get('name')))invalid('duplicate head metadata name.');metaNames.add(attrs.get('name'));}
  if(tag==='a'&&!attrs.has('href'))invalid('local links require href.');
  out.push('<'+tag+[...attrs].map(([k,v])=>' '+k+'="'+esc(v)+'"').join('')+'>');
  if(!VOID.has(tag)){if(stack.length>=MAX_DEPTH)invalid('fragment nesting is too deep.');stack.push({tag,summary:false,content:false});}
 }
 if(stack.length)invalid('unclosed tag '+stack.at(-1).tag+'.');return{html:out.join(''),ids};
}
export function validateCustomHtmlSetting(id,q={}){if(!CUSTOM_HTML_SETTINGS.some(x=>x.id===id))invalid('unknown injection location.');if(q.enabled!==true)return '';if(q.acknowledged!==true)invalid('acknowledge export-only HTML before enabling it.');return parseFragment(q.html??'',id==='S136').html}
export function customHtmlSettingsOutput(ctx={}){if(ctx.mode==='preview')return{head:'',customBodyStart:'',customBodyEnd:''};const settings=ctx.settings||{},head=validateCustomHtmlSetting('S136',settings.S136),body=(id)=>{const q=settings[id]||{};if(q.enabled!==true)return{html:'',ids:new Set};if(q.acknowledged!==true)invalid('acknowledge export-only HTML before enabling it.');return parseFragment(q.html??'')};const start=body('S137'),end=body('S138');for(const id of start.ids)if(end.ids.has(id))invalid('duplicate custom ID across body fragments: '+id+'.');return{head,customBodyStart:start.html,customBodyEnd:end.html}}