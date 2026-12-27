/* Bounded selected-element HTML/CSS authoring bridge. No DOM insertion,
 * network, evaluation or arbitrary stylesheet execution. */
import {clone} from './model.js';
import {elementStyle,layoutStyle,safeBackground,safeUrl} from './catalog.js';
import {componentInstanceForLayer} from './components-model.js';
const types=new Set(['heading','text','button','link','image','container']);
const idOk=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,120}$/.test(v);
const limit=65536, maxText=20000;
const esc=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
const decode=v=>String(v).replace(/&(amp|lt|gt|quot|#39|#x27|apos);/gi,(_,x)=>({'amp':'&','lt':'<','gt':'>','quot':'"','#39':"'",'#x27':"'",'apos':"'"})[x.toLowerCase()]);
const fields={
 'background':'background','color':'color','border-color':'borderColor','border-width':'borderWidth','border-radius':'borderRadius','padding':'padding','font-size':'fontSize','font-weight':'fontWeight','text-align':'textAlign','line-height':'lineHeight','opacity':'opacity','object-fit':'objectFit','overflow':'overflow'
};
const geometry={'left':'x','top':'y','width':'w','height':'h'};
const layoutKeys=new Set(['display','gap','flex-direction','grid-template-columns']);
const finite=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const number=(v,min,max)=>{if(!/^-?\d+(?:\.\d+)?$/.test(v)||!finite(Number(v),min,max))throw Error('Number outside supported range');return Number(v)};
const px=(v,min,max)=>{if(!/^-?\d+(?:\.\d+)?px$/i.test(v))throw Error('Use explicit px units');return number(v.slice(0,-2),min,max)};
const oneOf=(v,allowed)=>{if(!allowed.includes(v))throw Error('Unsupported value');return v};
const get=(project,pageId,elementId)=>{
 const page=project?.pages?.find(p=>p.id===pageId),node=page?.elements?.find(e=>e.id===elementId);
 if(!node||!idOk(node.id)||!types.has(node.type))throw Error('Selected element does not support the code bridge');
 if(componentInstanceForLayer(project,pageId,node.id))throw Error('Detach linked component before direct code editing; use local overrides otherwise.');
 const parent=node.parentId?page.elements.find(n=>n.id===node.parentId):null,children=page.elements.filter(e=>e.parentId===node.id);
 return{page,node,parent,children,free:(!parent||!['stack','grid'].includes(parent.layout))&&node.anchor==='left'};
};
const tokenOf=ctx=>JSON.stringify([ctx.node,ctx.parent?.id??null,ctx.parent?.layout??null,ctx.children.map(n=>n.id)]);
function htmlOf(node,children){
 const c=node.content||{},attr=' data-zs-edit-id="'+node.id+'"',text=esc(c.text||'');
 switch(node.type){
 case'heading':{const l=Math.max(1,Math.min(6,Number(c.level)||1));return '<h'+l+attr+'>'+text+'</h'+l+'>'}
 case'text':return '<p'+attr+'>'+text+'</p>';
 case'button':return c.href?'<a'+attr+' href="'+esc(c.href)+'">'+text+'</a>':'<button'+attr+' type="button">'+text+'</button>';
 case'link':return '<a'+attr+' href="'+esc(c.href||'')+'">'+text+'</a>';
 case'image':if(String(c.src||'').length>16000)throw Error('Large embedded image source: use the existing asset inspector.');return '<img'+attr+' src="'+esc(c.src||'')+'" alt="'+esc(c.alt||'')+'">';
 case'container':return '<div'+attr+'><!-- children preserved by ZeroScript --></div>';
 default:throw Error('Unsupported semantic tag');
 }
}
function declarationMap(ctx){
 const node=ctx.node,result={};const styled=elementStyle(node);
 for(const key of Object.keys(fields))if(styled[key]!==undefined)result[key]=styled[key];
 if(ctx.free){for(const [css,key] of Object.entries(geometry))result[css]=String(node[key])+'px'}
 if(node.type==='container'){const layout=layoutStyle(node);result.display=layout.display||'block';for(const key of ['gap','flex-direction','grid-template-columns'])if(layout[key]!==undefined)result[key]=layout[key]}
 return result;
}
const selector=id=>'[data-zs-edit-id="'+id+'"]';
export function createElementCodeDraft(project,pageId,elementId){
 const ctx=get(project,pageId,elementId),declarations=declarationMap(ctx);const notices=['Supported authored base values only. Existing effects, motion, responsive overrides, local styles outside this subset and child layers are preserved.'];
 if(!ctx.free)notices.push('Parent flow or responsive anchor controls positioning; use the visual inspector for geometry.');
 if(ctx.node.type==='container')notices.push('Changing display switches the actual Free/Stack/Grid layout; child IDs remain unchanged.');
 return {html:htmlOf(ctx.node,ctx.children),css:selector(ctx.node.id)+' {\n'+Object.entries(declarations).map(([k,v])=>'  '+k+': '+v+';').join('\n')+'\n}',token:tokenOf(ctx),notices};
}
function attrs(raw){
 const map={};let pos=0;const re=/\s+([A-Za-z][A-Za-z0-9-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/gy;
 while(pos<raw.length){if(/^\s*\/?\s*$/.test(raw.slice(pos)))break;re.lastIndex=pos;const match=re.exec(raw);if(!match)throw Error('Only literal quoted HTML attributes are supported');pos=re.lastIndex;const key=match[1].toLowerCase();if(Object.hasOwn(map,key)||key.startsWith('on'))throw Error('Duplicate or executable HTML attribute: '+key);const value=decode(match[2]??match[3]);if(value.includes('\0'))throw Error('Invalid attribute');map[key]=value;}
 return map;
}
function parseHtml(html,node){
 if(typeof html!=='string'||new TextEncoder().encode(html).length>limit)throw Error('HTML draft exceeds 64 KiB');
 const match=html.trim().match(/^<([A-Za-z][A-Za-z0-9]*)([^<>"']*(?:(?:"[^"]*"|'[^']*')[^<>"']*)*)>([\s\S]*)$/);
 if(!match)throw Error('Use one generated semantic element; unsupported markup kept in draft.');
 const tag=match[1].toLowerCase(),a=attrs(match[2]),tail=match[3];let body='';
 if(tag==='img'){if(tail.trim())throw Error('Image cannot contain added markup')}
 else {const closing='</'+tag+'>';if(!tail.toLowerCase().endsWith(closing))throw Error('Mismatched or missing closing tag');body=tail.slice(0,-closing.length);}
 const allowed=['data-zs-edit-id'];if(a['data-zs-edit-id']!==node.id)throw Error('Stable layer identity must not change');
 if(node.type==='heading'){if(!/^h[1-6]$/.test(tag))throw Error('Heading tag must remain H1–H6');}
 else if(node.type==='text'&&tag!=='p'||node.type==='link'&&tag!=='a'||node.type==='image'&&tag!=='img'||node.type==='container'&&tag!=='div'||node.type==='button'&&!['a','button'].includes(tag))throw Error('Changing layer type or nested markup is not supported');
 if(tag==='a')allowed.push('href');if(tag==='button')allowed.push('type');if(tag==='img')allowed.push('src','alt');for(const key of Object.keys(a))if(!allowed.includes(key))throw Error('Unsupported HTML attribute: '+key);
 if(node.type==='container'){if(body.trim()!=='<!-- children preserved by ZeroScript -->')throw Error('Child markup is preserved; edit child layers on canvas');return{}}
 if(/[<>]/.test(body))throw Error('Nested markup is unsupported; escape literal < and >');
 const content={};if(tag!=='img'){const t=decode(body);if(t.length>maxText||t.includes('\0'))throw Error('Text exceeds supported limit');content.text=t;}
 if(node.type==='heading')content.level=Number(tag.slice(1));
 if(tag==='a'){if(!Object.hasOwn(a,'href'))throw Error('Keep href attribute; use empty value to clear');if(a.href&&!safeUrl(a.href))throw Error('Unsupported or unsafe link destination');content.href=a.href;}
 if(tag==='button'){if(a.type!=='button')throw Error('Button type must remain button');content.href=''}
 if(tag==='img'){if(!Object.hasOwn(a,'src')||!Object.hasOwn(a,'alt'))throw Error('Keep image src and alt attributes');if(a.src&&(a.src.length>16000||!safeUrl(a.src,{media:true})))throw Error('Image must use a safe local asset');if(a.alt.length>1000)throw Error('Image alt text too long');content.src=a.src;content.alt=a.alt;}
 return content;
}
function parseColor(v,background=false){if(background){if(!safeBackground(v,''))throw Error('Unsupported background or resource CSS');return v}
 if(v==='transparent'||/^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v))return v;const m=v.match(/^rgba?\(\s*(\d+(?:\.\d+)?%?)\s*,\s*(\d+(?:\.\d+)?%?)\s*,\s*(\d+(?:\.\d+)?%?)(?:\s*,\s*(\d+(?:\.\d+)?%?))?\s*\)$/i);if(m&&m.slice(1,4).every(x=>x.endsWith('%')?Number(x.slice(0,-1))<=100:Number(x)<=255)&&(!m[4]||(m[4].endsWith('%')?Number(m[4].slice(0,-1))<=100:Number(m[4])<=1))&&(/^rgba/i.test(v)===!!m[4]))return v;throw Error('Use valid hexadecimal, transparent or numeric RGB color');}
function parseStyle(key,v){
 switch(key){
 case'background':return parseColor(v,true);
 case'color':case'border-color':return parseColor(v);
 case'border-width':return px(v,0,32);
 case'border-radius':return v.endsWith('%')?String(number(v.slice(0,-1),0,100))+'%':px(v,0,1024);
 case'padding':return px(v,0,240);
 case'font-size':return px(v,6,240);
 case'font-weight':return number(v,100,900);
 case'line-height':return number(v,.6,4);
 case'opacity':return number(v,0,1);
 case'text-align':return oneOf(v,['left','center','right','justify','start','end']);
 case'object-fit':return oneOf(v,['cover','contain','fill','none','scale-down']);
 case'overflow':return oneOf(v,['hidden','auto','visible','clip']);
 default:throw Error('Unsupported CSS property');
 }
}
function parseCss(css,ctx){
 if(typeof css!=='string'||new TextEncoder().encode(css).length>limit)throw Error('CSS draft exceeds 64 KiB');
 const start=selector(ctx.node.id),trim=css.trim();if(!trim.startsWith(start)||!/^\s*\{[\s\S]*\}\s*$/.test(trim.slice(start.length)))throw Error('Keep exact generated selector and one declaration block');
 const body=trim.slice(trim.indexOf('{')+1,trim.lastIndexOf('}'));
 if(/[{}<>\\@]|\/\*|\*\/|url\s*\(|!important/i.test(body))throw Error('Nested rules, external resources, code and !important are unsupported');
 const incoming={},baseline=declarationMap(ctx);for(const entry of body.split(';')){if(!entry.trim())continue;const at=entry.indexOf(':');if(at<1)throw Error('Malformed CSS declaration');const key=entry.slice(0,at).trim().toLowerCase(),v=entry.slice(at+1).trim();if(!v||Object.hasOwn(incoming,key))throw Error('Empty or duplicate CSS property: '+key);if(!Object.hasOwn(fields,key)&&!Object.hasOwn(geometry,key)&&!layoutKeys.has(key))throw Error('Unsupported CSS property: '+key);incoming[key]=v;}
 for(const key of Object.keys(baseline))if(!Object.hasOwn(incoming,key))throw Error('Missing authored CSS property: '+key+'; use a supported value rather than deleting');
 const style={},g={},layout={};for(const [key,value] of Object.entries(incoming)){
  if(value===baseline[key])continue;
  if(Object.hasOwn(fields,key))style[fields[key]]=parseStyle(key,value);
  else if(Object.hasOwn(geometry,key)){if(!ctx.free)throw Error('Geometry follows parent layout or responsive anchor');g[geometry[key]]=px(value,['width','height'].includes(key)?1:-100000,100000);}
  else {if(ctx.node.type!=='container')throw Error('Only containers support layout CSS');
   if(key==='display')layout.layout=({block:'free',flex:'stack',grid:'grid'})[oneOf(value,['block','flex','grid'])];
   else if(key==='gap')style.gap=px(value,0,160);
   else if(key==='flex-direction')layout.direction=oneOf(value,['row','column']);
   else{const m=value.match(/^repeat\(\s*(\d+)\s*,\s*minmax\(\s*0\s*,\s*1fr\s*\)\s*\)$/);if(!m)throw Error('Use repeat(N,minmax(0,1fr)) grid columns');style.gridColumns=number(m[1],1,12);}
  }
 }
 return {style,g,layout};
}
export function applyElementCodeDraft(project,pageId,elementId,draft){
 const source={html:draft?.html,css:draft?.css};try{const ctx=get(project,pageId,elementId);if(draft?.token!==tokenOf(ctx))throw Error('Selected element changed since draft opened; refresh the code draft first.');
  const html=parseHtml(source.html,ctx.node),css=parseCss(source.css,ctx),next=typeof structuredClone==='function'?structuredClone(project):clone(project),node=next.pages.find(p=>p.id===pageId).elements.find(e=>e.id===elementId);
  Object.assign(node,css.g,css.layout);node.style={...node.style,...css.style};node.content={...node.content,...html};
  // Color token bindings remain authoritative; reject a conflicting literal edit instead of silently losing it.
  for(const key of Object.keys(css.style)){if(node.colorBindings?.[key])throw Error('Unlink the color token in the visual inspector before editing its literal CSS.');if(node.effectBaseStyle&&Object.hasOwn(node.effectBaseStyle,key))throw Error('Remove the effect preset before changing its owned CSS property: '+key);}
  return {ok:true,project:next,diagnostics:[],source};
 }catch(error){return {ok:false,diagnostics:[{kind:'unsupported',message:error.message}],source}}
}


