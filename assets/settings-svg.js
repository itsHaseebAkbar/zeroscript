/* S132 draft: deliberately limited, static geometric SVG image subset. Never
 * inject original SVG markup into editor DOM. XML is parsed by a bounded closed
 * tokenizer without entity expansion or external resolution, then serialized
 * deterministically. Unsupported SVG is rejected rather than silently degraded. */
export const SAFE_SVG_PREFIX='data:image/svg+xml;base64,';
export const MAX_SVG_BYTES=128*1024;
export const SVG_SETTINGS=Object.freeze([{id:'S132',label:'Inline Small SVG Optimization',status:'available',description:'Strip nonvisual metadata/comments and redundant vector syntax from safe local static SVG; optionally embed small verified assets in exported image data URLs.',reason:'Static geometry subset only; no external references, SVG scripts, filters, gradients, masks, CSS, text, animation, or unsupported namespaces.',controls:[{key:'enabled',label:'Inline optimized small SVGs',type:'checkbox',default:false},{key:'maxInlineKb',label:'Maximum inline SVG (KiB)',type:'number',default:16,min:1,max:64,step:1}]}]);
const fail=(s='Unsupported or unsafe static SVG.')=>{throw Error(s);};
const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
const numberPattern='[-+]?(?:[0-9]+(?:\\.[0-9]*)?|\\.[0-9]+)(?:[eE][-+]?[0-9]+)?';
const numberRx=new RegExp('^'+numberPattern+'$');
const allowed=new Set(['svg','g','path','rect','circle','ellipse','line','polyline','polygon','title','desc']);
const common=new Set(['fill','stroke','fill-opacity','stroke-opacity','opacity','stroke-width','stroke-linecap','stroke-linejoin','stroke-miterlimit','stroke-dasharray','stroke-dashoffset','fill-rule','clip-rule','transform','vector-effect']);
const shapeAttrs={svg:new Set(['xmlns','viewBox','width','height','preserveAspectRatio']),g:new Set(),path:new Set(['d']),rect:new Set(['x','y','width','height','rx','ry']),circle:new Set(['cx','cy','r']),ellipse:new Set(['cx','cy','rx','ry']),line:new Set(['x1','y1','x2','y2']),polyline:new Set(['points']),polygon:new Set(['points']),title:new Set(),desc:new Set()};
const nonnegative=new Set(['width','height','r','rx','ry','stroke-width','stroke-miterlimit']);
const ncheck=(s,min=-1e6,max=1e6)=>{if(!numberRx.test(s)||!Number.isFinite(Number(s))||Number(s)<min||Number(s)>max)fail('Invalid bounded SVG number.');return s.replace(/^\+/,'');};
function numbers(s,minCount,maxCount,min=-1e6,max=1e6){const trimmed=s.trim();if(!trimmed||trimmed.startsWith(',')||trimmed.endsWith(',')||/,\s*,/.test(trimmed))fail('Invalid SVG numeric list.');const out=trimmed.split(/[\s,]+/).map(v=>ncheck(v,min,max));if(out.length<minCount||out.length>maxCount)fail('Invalid SVG numeric list length.');return out;}
function pathData(s){if(!s||s.length>80000)fail('SVG path too long.');const token=new RegExp('[MmZzLlHhVvCcSsQqTtAa]|'+numberPattern,'gy'),tokens=[];let pos=0;while(pos<s.length){const skip=s.slice(pos).match(/^[\s,]+/);if(skip){if(/,\s*,/.test(skip[0]))fail('Invalid SVG path separators.');const after=pos+skip[0].length;if(skip[0].includes(',')&&(!tokens.length||/^[A-Za-z]$/.test(tokens.at(-1))||after===s.length||!/^[-+.0-9]/.test(s.slice(after))))fail('Invalid SVG path comma.');pos=after;continue;}token.lastIndex=pos;const m=token.exec(s);if(!m)fail('Invalid SVG path command.');tokens.push(m[0]);if(tokens.length>20000)fail('SVG path has too many commands.');pos=token.lastIndex;}
 if(!/^[Mm]$/.test(tokens[0]||''))fail('SVG path must begin with move.');const arity={M:2,L:2,H:1,V:1,C:6,S:4,Q:4,T:2,A:7,Z:0},out=[];let current=null,args=[];
 const flush=()=>{if(current===null)return;const k=current.toUpperCase(),count=arity[k];if(count===0){if(args.length)fail('Invalid close-path arguments.');}else if(!args.length||args.length%count)fail('Incomplete SVG path arguments.');if(k==='A')for(let i=0;i<args.length;i+=7){if(Number(args[i])<0||Number(args[i+1])<0||!['0','1'].includes(args[i+3])||!['0','1'].includes(args[i+4]))fail('Invalid SVG arc flags or radius.');}out.push(current+(args.length?args.join(' '):''));args=[];};
 for(const t of tokens){if(/^[A-Za-z]$/.test(t)){flush();current=t;}else{if(current===null||current.toUpperCase()==='Z')fail('SVG path argument lacks command.');args.push(ncheck(t));}}flush();return out.join(' ');
}
function transform(s){const re=/(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^()]*)\)/gy;let pos=0;const out=[];while(pos<s.length){let skip=s.slice(pos).match(/^\s+/);if(skip){pos+=skip[0].length;if(pos===s.length)break;}re.lastIndex=pos;const m=re.exec(s);if(!m||out.length>=32)fail('Unsupported SVG transform.');const args=numbers(m[2],1,6),allowedCounts={matrix:[6],translate:[1,2],scale:[1,2],rotate:[1,3],skewX:[1],skewY:[1]};if(!allowedCounts[m[1]].includes(args.length))fail('Invalid SVG transform arguments.');out.push(m[1]+'('+args.join(' ')+')');pos=re.lastIndex;}if(!out.length)fail('Empty SVG transform.');return out.join(' ');}
function attr(tag,key,value){const v=value.trim();if(!v||value.length>80000||/[<>&"']/u.test(value)||/(?:url|javascript|expression)\s*\(/i.test(value))fail('Invalid SVG attribute.');if(!shapeAttrs[tag].has(key)&&(!common.has(key)||['title','desc'].includes(tag)))fail('Unsupported SVG attribute: '+key);
 if(key==='xmlns'){if(tag!=='svg'||v!=='http://www.w3.org/2000/svg')fail('Wrong SVG namespace.');return v;}
 if(key==='viewBox'){const a=numbers(v,4,4);if(Number(a[2])<=0||Number(a[3])<=0)fail('Invalid SVG viewBox.');return a.join(' ');}
 if(key==='preserveAspectRatio'){if(!/^(?:none|x(?:Min|Mid|Max)Y(?:Min|Mid|Max)(?:\s+(?:meet|slice))?)$/.test(v))fail('Invalid SVG aspect ratio.');return v.replace(/\s+/g,' ');}
 if(key==='d')return pathData(v);
 if(key==='points'){const a=numbers(v,4,20000);if(a.length%2)fail('Invalid SVG points.');return a.join(' ');}
 if(key==='transform')return transform(v);
 if(key==='fill'||key==='stroke'){if(!/^(?:none|currentColor|transparent|#[0-9a-fA-F]{3}|#[0-9a-fA-F]{4}|#[0-9a-fA-F]{6}|#[0-9a-fA-F]{8}|[a-zA-Z]{3,24})$/.test(v))fail('Unsupported SVG paint.');return v;}
 if(['fill-opacity','stroke-opacity','opacity'].includes(key))return ncheck(v,0,1);
 if(key==='stroke-dasharray'){if(v==='none')return v;return numbers(v,1,128,0,1e6).join(' ');}
 const choices={'stroke-linecap':['butt','round','square'],'stroke-linejoin':['miter','round','bevel'],'fill-rule':['nonzero','evenodd'],'clip-rule':['nonzero','evenodd'],'vector-effect':['none','non-scaling-stroke']};if(choices[key]){if(!choices[key].includes(v))fail('Unsupported SVG presentation value.');return v;}
 if(tag==='svg'&&['width','height'].includes(key)){const x=v.endsWith('px')?v.slice(0,-2):v;return ncheck(x,0.001,100000)+(v.endsWith('px')?'px':'');}
 return ncheck(v,nonnegative.has(key)?0:-1e6,1e6);
}
const namePart='[A-Za-z_][A-Za-z0-9_:-]*';
const name=new RegExp(namePart,'y'),attribute=new RegExp('('+namePart+')\\s*=\\s*(?:"([^"<>&]*)"|\'([^\'<>&]*)\')','y');
const forbidden=/^(?:script|foreignObject|iframe|object|embed|image|use|a|style|filter|animate|animateMotion|animateTransform|set)$/i;
export function sanitizeStaticSvg(input){
 if(typeof input!=='string'||enc.encode(input).length>MAX_SVG_BYTES||input.includes('\0')||/<!\s*(?:DOCTYPE|ENTITY)/i.test(input)||/&/.test(input)||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(input))fail('SVG exceeds limits or includes entities, DTDs or control characters.');
 let s=input.replace(/^\uFEFF/,'').trim();s=s.replace(/^<\?xml\s+version=(?:"1\.0"|'1\.0')(?:\s+encoding=(?:"UTF-8"|'UTF-8'))?\s*\?>\s*/i,'');if(s.includes('<?'))fail('SVG processing instructions are not allowed.');
 let pos=0,nodes=0,root=null;const stack=[];
 function whitespace(){while(pos<s.length&&/\s/.test(s[pos]))pos++;}
 while(pos<s.length){if(s.startsWith('<!--',pos)){const end=s.indexOf('-->',pos+4);if(end<0||s.slice(pos+4,end).includes('--'))fail('Malformed SVG comment.');pos=end+3;continue;}
  if(s[pos]!=='<'){const end=s.indexOf('<',pos),text=s.slice(pos,end<0?s.length:end);pos=end<0?s.length:end;if(!text.trim())continue;const top=stack.at(-1);if(top?.skip)continue;if(!top||!['title','desc'].includes(top.tag)||/[<>]/.test(text))fail('Unsupported SVG text; use only accessible title/description.');top.text+=text;if(top.text.length>1000)fail('SVG description too long.');continue;}
  pos++;const closing=s[pos]==='/';if(closing)pos++;name.lastIndex=pos;const m=name.exec(s);if(!m)fail('Malformed SVG tag.');const tag=m[0];pos=name.lastIndex;if(forbidden.test(tag.split(':').at(-1)))fail('Active or referenced SVG elements are not allowed.');
  if(closing){whitespace();if(s[pos++]!=='>'||stack.at(-1)?.tag!==tag)fail('Mismatched SVG close tag.');stack.pop();continue;}
  if(++nodes>1024||stack.length>=32)fail('SVG hierarchy exceeds limits.');const parent=stack.at(-1),skip=tag==='metadata'||!!parent?.skip;if(!skip&&!allowed.has(tag))fail('Unsupported SVG element: '+tag);if(!parent&&tag!=='svg')fail('SVG root required.');if(parent&&!skip&&(tag==='svg'||['title','desc','path','rect','circle','ellipse','line','polyline','polygon'].includes(parent.tag)))fail('Invalid SVG child hierarchy.');
  const attrs=new Map();let self=false;while(pos<s.length){const before=pos;whitespace();if(s.startsWith('/>',pos)){self=true;pos+=2;break;}if(s[pos]==='>'){pos++;break;}if(pos===before)fail('Missing SVG attribute whitespace.');attribute.lastIndex=pos;const a=attribute.exec(s);if(!a)fail('Malformed SVG attribute.');const key=a[1],value=a[2]??a[3];if(attrs.has(key)||attrs.size>=32||/^on/i.test(key.split(':').at(-1))||/^(?:style|href|src)$/i.test(key.split(':').at(-1)))fail('Duplicate or active SVG attribute.');attrs.set(key,skip?'':attr(tag,key,value));pos=attribute.lastIndex;}
  const node={tag,attrs,children:[],text:'',skip};if(!parent){if(root)fail('Multiple SVG roots.');if(attrs.get('xmlns')!=='http://www.w3.org/2000/svg'||!attrs.has('viewBox'))fail('SVG must have its namespace and viewBox.');root=node;}else if(!skip)parent.children.push(node);
  if(!skip&&((tag==='path'&&!attrs.has('d'))||(['polyline','polygon'].includes(tag)&&!attrs.has('points'))))fail('SVG geometry is incomplete.');if(!self)stack.push(node);
 }
 if(!root||stack.length)fail('Incomplete SVG document.');
 // Canonical quote style, no comments or unused metadata. Sorting attributes is
 // semantics-neutral in this restricted no-CSS/no-reference XML subset.
 const serialize=n=>{const a=[...n.attrs].sort(([x],[y])=>x<y?-1:x>y?1:0).map(([k,v])=>' '+k+'="'+v+'"').join('');const content=n.text.trim().replace(/\s+/g,' ')+n.children.map(serialize).join('');return '<'+n.tag+a+(content||n.tag==='svg'?'>'+content+'</'+n.tag+'>':'/>');};const canonical=serialize(root);if(enc.encode(canonical).length>MAX_SVG_BYTES)fail('Optimized SVG exceeds limits.');return canonical;
}
const b64=bytes=>{let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s);};
export function svgDataFromText(input){return SAFE_SVG_PREFIX+b64(enc.encode(sanitizeStaticSvg(input)));}
/** Revalidate canonical data on all restored projects and export paths; never accept raw URLs. */
export function decodeCanonicalSvgData(data){if(typeof data!=='string'||!data.startsWith(SAFE_SVG_PREFIX)||data.length>SAFE_SVG_PREFIX.length+Math.ceil(MAX_SVG_BYTES/3)*4)fail('Invalid SVG data URL.');const src=data.slice(SAFE_SVG_PREFIX.length);if(!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(src))fail('Invalid SVG base64.');let bytes,text;try{bytes=Uint8Array.from(atob(src),v=>v.charCodeAt(0));text=dec.decode(bytes);}catch{fail('Invalid SVG UTF-8.');}if(b64(bytes)!==src||sanitizeStaticSvg(text)!==text)fail('SVG data is not canonical sanitized geometry.');return bytes;}
export async function verifyStaticSvgFile(file){if(!file||typeof file.arrayBuffer!=='function'||! /\.svg$/i.test(file.name||'')||!Number.isFinite(file.size)||file.size<1||file.size>MAX_SVG_BYTES)fail('Choose a small licensed static SVG file.');let input;try{const bytes=new Uint8Array(await file.arrayBuffer());if(bytes.length!==file.size)fail();input=dec.decode(bytes);}catch{fail('Invalid SVG UTF-8.');}const data=svgDataFromText(input);if(typeof Image!=='function')fail('Browser image validation unavailable.');const img=new Image();img.src=data;try{await img.decode();if(!img.naturalWidth||!img.naturalHeight)fail('Invalid SVG image geometry.');}catch{fail('Browser could not decode verified SVG image.');}return data;}
export function prepareSvgForExport(data,settings={}){const bytes=decodeCanonicalSvgData(data),s=settings.S132||{},max=Number.isFinite(s.maxInlineKb)?Math.max(1,Math.min(64,Math.round(s.maxInlineKb))):16;return {bytes,ext:'svg',inline:s.enabled===true&&bytes.length<=max*1024?data:null};}

