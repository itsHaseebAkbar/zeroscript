/* ZeroScript website-wide interaction, scrolling and browser appearance settings.
 * Safe typed settings only. These are visitor-side presentation preferences,
 * not DRM, browser security, analytics, or a claim to prevent screenshots.
 */
const bool=(key,label,defaultValue=false)=>({key,label,type:'checkbox',default:defaultValue});
const num=(key,label,min,max,step,defaultValue)=>({key,label,type:'number',min,max,step,default:defaultValue});
const col=(key,label,defaultValue)=>({key,label,type:'color',default:defaultValue});
const str=(key,label,defaultValue,maxLength=160)=>({key,label,type:'text',default:defaultValue,maxLength});
const sel=(key,label,values,defaultValue)=>({key,label,type:'select',options:values.map(v=>typeof v==='string'?{value:v,label:v}:v),default:defaultValue});
const img=(key,label,maxLength)=>({key,label,type:'image',mime:'image/png',default:'',maxLength});
const avail=(id,label,description,controls)=>Object.freeze({id,label,description,status:'available',controls:Object.freeze(controls)});
const held=(id,label,reason)=>Object.freeze({id,label,description:reason,status:'unsupported',reason,controls:Object.freeze([])});
export const INTERACTION_SETTINGS=Object.freeze([
 avail('S001','Suppress context menu','Optional casual context-menu deterrent; editable fields remain accessible. Not content protection.',[bool('enabled','Suppress page context menu')]),
 held('S002','Disable left-click lock mode','Withholding normal links and controls globally would break accessible interaction. A dedicated read-only kiosk mode is not implemented.'),
 held('S003','Disable double-click selection','Separate double-click-only selection control is not reliably supported without affecting normal text selection. Use the scoped S004 selection mode if needed.'),
 avail('S004','Text selection mode','Optional nonselectable site content; native inputs and text areas remain selectable.',[bool('enabled','Disable page text selection')]),
 held('S005','Disable copy / cut / paste','Global clipboard interception would interfere with normal accessibility and editing. No clipboard DRM is claimed.'),
 avail('S006','Disable image dragging','Set native image drag behavior to off; does not prevent saving images or screenshots.',[bool('enabled','Disable image dragging')]),
 avail('S007','Decorative image pointer behavior','Pass pointer events through decorative images only; informative and linked images retain normal behavior.',[bool('enabled','Disable decorative image pointer events')]),
 avail('S008','Print restriction styling','Optionally replace printed output with an authored notice. Not a screenshot or print-screen block.',[bool('enabled','Show notice instead of printing content'),str('message','Print notice','Printing is not enabled for this website.',240)]),
 held('S009','Disable developer shortcuts','Browser developer tools cannot be reliably disabled by a website. Interception is not a security boundary.'),
 avail('S010','Suppress middle-click autoscroll','Optional middle-click drag-scroll suppression on noninteractive areas; links keep native middle-click actions.',[bool('enabled','Suppress background middle-click')]),
 held('S011','Disable browser zoom','Disabling pinch and zoom interferes with essential accessibility; browser zoom stays available.'),
 avail('S012','Pull-to-refresh suppression','Use vertical CSS overscroll behavior where the browser supports it.',[bool('enabled','Suppress vertical overscroll refresh')]),
 avail('S013','Touch callout suppression','WebKit-only touch callout styling on decorative images. Other browsers may ignore it.',[bool('enabled','Suppress decorative image touch callout')]),
 avail('S014','Form autocomplete preference','Apply autocomplete=off to authored form controls. Browsers and password managers may override it.',[bool('enabled','Request autocomplete off')]),
 avail('S015','Watermark overlay','Noninteractive repeated watermark text over the viewport. It is a visible attribution cue, not protection.',[bool('enabled','Show watermark'),str('text','Watermark text','ZeroScript',100),col('color','Watermark color','#64748b'),num('opacity','Opacity',.03,.35,.01,.12),num('size','Text size',9,40,1,18),num('angle','Text angle',-45,45,1,-25)]),
 avail('S016','Hide scrollbar','Hide visual scrollbars while preserving wheel, touch and keyboard scrolling.',[bool('enabled','Hide scrollbar')]),
 avail('S017','Lock body scroll','Use a fixed single-screen presentation with document overflow hidden. Only use if all required content is visible.',[bool('enabled','Lock document scrolling')]),
 avail('S018','Scrollbar width','Set native width to auto or thin; exact pixel width is supported by WebKit/Chromium scrollbar selectors.',[bool('enabled','Customize width'),sel('mode','Width mode',['auto','thin','custom'],'thin'),num('width','Custom width (px)',5,30,1,10)]),
 avail('S019','Scrollbar track color','Color the native scrollbar track where supported.',[bool('enabled','Customize track'),col('color','Track color','#e2e8f0')]),
 avail('S020','Scrollbar thumb color','Set native thumb color and Chromium/WebKit hover color.',[bool('enabled','Customize thumb'),col('color','Thumb color','#64748b'),col('hover','Hover color','#334155')]),
 avail('S021','Scrollbar corner radius','Round the scrollbar thumb corners in Chromium/WebKit; other browsers may use native corners.',[bool('enabled','Round scrollbar thumb'),num('radius','Radius (px)',0,30,1,8)]),
 avail('S022','Reserve scrollbar gutter','Reserve stable scrollbar gutter where supported.',[bool('enabled','Reserve stable gutter')]),
 avail('S023','Smooth anchor scrolling','Use native smooth scrolling unless reduced motion is active.',[bool('enabled','Smooth anchor scrolling')]),
 avail('S024','Anchor scroll padding','Offset anchor scroll destinations from the viewport top.',[bool('enabled','Set top scroll padding'),num('top','Top padding (px)',0,240,1,72)]),
 avail('S025','Overscroll bounce suppression','Disable scroll chaining and overscroll navigation wherever CSS overscroll behavior is supported.',[bool('enabled','Suppress document overscroll')]),
 avail('S026','Vertical section snapping','Snap the document to actual top-level authored container sections. Ordinary leaf elements are not treated as sections.',[bool('enabled','Snap to sections')]),
 avail('S027','Scroll position restoration','Choose native restoration or manual top-of-page restoration on static page navigation. Preview remains in its sandboxed local document.',[bool('enabled','Customize restoration'),sel('mode','Restoration',['auto','manual'],'auto')]),
 avail('S028','Prevent horizontal overflow','Clip unintended document-level horizontal overflow. Intentional off-board content may be clipped.',[bool('enabled','Clip horizontal overflow')]),
 avail('S029','Dynamic viewport minimum','Give each actual page a minimum 100dvh height while preserving larger authored page geometry.',[bool('enabled','Use dynamic viewport minimum')]),
 held('S030','Momentum touch scrolling','Modern browsers already provide native inertial touch scrolling; no separate reliable cross-browser switch is available.'),
 avail('S031','Text selection highlight','Set real selection background and foreground colors.',[bool('enabled','Customize selection'),col('background','Selection background','#2ec4b6'),col('foreground','Selection text','#072e2b')]),
 avail('S032','Custom PNG cursor','Use a validated small local PNG cursor on fine pointers; inputs retain their native text cursor. No SVG or remote cursor.',[bool('enabled','Custom image cursor'),img('png','Cursor PNG',180000),num('hotX','Hotspot X',0,127,1,0),num('hotY','Hotspot Y',0,127,1,0)]),
 avail('S033','Dot / ring follower','Actual eased pointer follower with fine-pointer and reduced-motion guards; native cursor stays available by default.',[bool('enabled','Show pointer follower'),sel('shape','Shape',['ring','dot'],'ring'),col('color','Follower color','#2ec4b6'),num('size','Size (px)',8,64,1,24),num('strength','Follower response',.08,1,.02,.3)]),
 avail('S034','Hide native cursor with follower','Hide the native pointer only while the S033 custom follower is active and visible. Reduced motion and touch restore the native pointer.',[bool('enabled','Hide native pointer when follower active')]),
 avail('S035','Mobile tap highlight','Set WebKit touch highlight color, with optional transparent value.',[bool('enabled','Customize tap highlight'),col('color','Highlight color','#2ec4b6'),num('opacity','Opacity',0,1,.05,.24)]),
 avail('S036','Browser theme color','Export actual light and dark browser theme-color metadata; browser chrome support varies.',[bool('enabled','Set browser theme colors'),col('light','Light theme color','#ffffff'),col('dark','Dark theme color','#101827')]),
 avail('S037','Site favicon','Package a validated square local PNG favicon (PNG only, no executable SVG).',[bool('enabled','Use favicon'),img('png','Favicon PNG',1600000)]),
 avail('S038','Apple touch icon','Package a validated square local PNG home-screen icon; 180x180 is recommended.',[bool('enabled','Use Apple touch icon'),img('png','Touch icon PNG',1600000)]),
 avail('S039','Web app manifest','Export an actual web app manifest with name, display mode, local start URL, colors and configured PNG icons. Does not install a service worker or guarantee installability.',[bool('enabled','Export web app manifest'),str('name','App name','My website',100),str('shortName','Short name','Website',32),sel('display','Display mode',['standalone','minimal-ui','browser','fullscreen'],'standalone'),col('theme','Theme color','#101827'),col('background','Background color','#ffffff')]),
 avail('S040','Keyboard focus ring','Customize a visible focus outline for real links and controls; minimum width 2px.',[bool('enabled','Customize focus-visible ring'),col('color','Ring color','#2479c3'),num('width','Ring width (px)',2,8,1,2),sel('style','Ring style',['solid','dashed','dotted','double'],'solid'),num('offset','Ring offset (px)',0,12,1,3)]),
 avail('S041','Default website color scheme','Choose light, dark or system theme and optionally expose a visitor theme switch. Authored page backgrounds and element colors are retained unless page-color override is explicitly enabled.',[bool('enabled','Enable website scheme'),sel('mode','Default mode',['light','dark','system'],'system'),bool('overridePage','Override authored page backgrounds'),col('lightBg','Light page background','#ffffff'),col('darkBg','Dark page background','#101827'),col('lightText','Light body text','#17212d'),col('darkText','Dark body text','#f1f5f9'),bool('visitorToggle','Show visitor theme switch')]),
 avail('S042','Remember visitor theme before paint','With S041 visitor theme switch enabled, persist the visitor choice locally on exported pages and apply it in the head before paint. Sandboxed Preview never uses persistent storage.',[bool('enabled','Remember visitor theme')]),
 avail('S043','Native UI color scheme','Synchronize native controls and scrollbar scheme with system, fixed scheme or the S041 website theme.',[bool('enabled','Set native color scheme'),sel('mode','Native scheme',['theme','system','light','dark'],'theme')]),
 avail('S044','Caret color','Set the actual input and text-area caret color.',[bool('enabled','Customize caret'),col('color','Caret color','#2ec4b6')]),
 avail('S045','Native accent color','Set CSS accent-color for native checkbox, radio, range and progress controls.',[bool('enabled','Customize accent color'),col('color','Accent color','#2ec4b6')])
]);
const byId=new Map(INTERACTION_SETTINGS.map(d=>[d.id,d]));
const esc=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const rgb=/^#[0-9a-f]{6}$/i;
const bounded=(x,min,max,f)=>{const n=typeof x==='number'?x:typeof x==='string'&&/^-?\d+(?:\.\d+)?$/.test(x)?Number(x):NaN;return Number.isFinite(n)?Math.min(max,Math.max(min,n)):f};
const rgba=(hex,a)=>'rgba('+[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)).join(',')+','+(Math.round(a*1000)/1000)+')';
const safeText=(v,f,max)=>typeof v==='string'&&v.length<=max&&!/[\u0000-\u001f\u007f]/.test(v)?v:f;
const sane=(d,v)=>{const out={};for(const c of d.controls){const value=v?.[c.key];if(c.type==='checkbox')out[c.key]=typeof value==='boolean'?value:c.default;else if(c.type==='number')out[c.key]=bounded(value,c.min,c.max,c.default);else if(c.type==='color')out[c.key]=typeof value==='string'&&rgb.test(value)?value.toLowerCase():c.default;else if(c.type==='select')out[c.key]=c.options.some(x=>x.value===value)?value:c.default;else out[c.key]=safeText(value,c.default,c.maxLength||160);}return out;};
function pngData(value,maxDimension,limit=1200000,square=false){
 if(typeof value!=='string'||value.length>Math.ceil(limit*4/3)+32||!/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(value))return null;
 try{const b=Uint8Array.from(atob(value.slice(22)),c=>c.charCodeAt(0));if(b.length<45||b.length>limit)return null;
 const sig=[137,80,78,71,13,10,26,10];if(!sig.every((v,i)=>b[i]===v))return null;
 const d=new DataView(b.buffer),w=d.getUint32(16),h=d.getUint32(20);if(d.getUint32(8)!==13||d.getUint32(12)!==0x49484452||w<1||h<1||w>maxDimension||h>maxDimension||square&&w!==h)return null;
 // Require a complete bounded PNG chunk stream, including at least one IDAT and a final IEND.
 let offset=8,hasData=false,ended=false;while(offset+12<=b.length){const n=d.getUint32(offset),type=d.getUint32(offset+4),end=offset+12+n;if(end>b.length)return null;if(type===0x49444154&&n>0)hasData=true;if(type===0x49454e44){ended=n===0&&end===b.length;break;}offset=end;}
 if(!hasData||!ended)return null;return {bytes:b,width:w,height:h,data:value};}catch{return null;}
}
const INTERACTION_RUNTIME=`(() => {
  "use strict";
  const marker=document.querySelector("[data-zs-interaction-config]");
  if(!marker||marker.dataset.bound)return;
  marker.dataset.bound="true";
  let s;try{s=JSON.parse(marker.getAttribute("data-zs-interaction-config"));}catch{return;}
  const editing=e=>e?.closest?.("input,textarea,select,[contenteditable=true]");
  const actionable=e=>e?.closest?.("a,button,input,textarea,select,label,summary,[role=button],[contenteditable=true]");
  if(s.menu)document.addEventListener("contextmenu",e=>{if(!editing(e.target))e.preventDefault();});
  if(s.drag){for(const i of document.images)i.draggable=false;document.addEventListener("dragstart",e=>{if(e.target?.closest?.("img"))e.preventDefault();});}
  if(s.middle)document.addEventListener("mousedown",e=>{if(e.button===1&&!actionable(e.target))e.preventDefault();});
  if(s.autocomplete)for(const i of document.querySelectorAll("input,textarea,select,form"))i.setAttribute("autocomplete","off");
  if(s.restore){try{history.scrollRestoration=s.restore;if(s.restore==="manual"&&!location.hash){const top=()=>window.scrollTo(0,0);addEventListener("pageshow",top);top();}}catch{}}
  const root=document.documentElement;
  const switcher=document.querySelector("[data-zs-theme-switch]");
  if(s.theme&&switcher){
    const system=matchMedia("(prefers-color-scheme: dark)");
    const scheme=()=>root.dataset.zsTheme||((s.theme.mode==="system")?(system.matches?"dark":"light"):s.theme.mode);
    const sync=()=>{switcher.textContent=scheme()==="dark"?"Light theme":"Dark theme";switcher.setAttribute("aria-label",scheme()==="dark"?"Switch to light theme":"Switch to dark theme");switcher.setAttribute("aria-pressed",String(scheme()==="dark"));};
    switcher.addEventListener("click",()=>{const next=scheme()==="dark"?"light":"dark";root.dataset.zsTheme=next;if(s.theme.remember)try{localStorage.setItem(s.theme.key,next);}catch{};sync();});
    system.addEventListener?.("change",sync);sync();
  }
  const ring=document.querySelector("[data-zs-cursor-follower]");
  if(s.cursor&&ring){
    const fine=matchMedia("(hover:hover) and (pointer:fine)"), reduce=matchMedia("(prefers-reduced-motion: reduce)");
    let x=0,y=0,tx=0,ty=0,raf=0,active=false;
    const allowed=()=>fine.matches&&!reduce.matches&&!s.forceReduced;
    const stop=()=>{active=false;ring.hidden=true;root.classList.remove("zs-cursor-ready");if(raf)cancelAnimationFrame(raf);raf=0;};
    const frame=()=>{raf=0;if(!active||!allowed()){stop();return;}x+=(tx-x)*s.cursor.response;y+=(ty-y)*s.cursor.response;ring.style.left=x+"px";ring.style.top=y+"px";if(Math.abs(tx-x)+Math.abs(ty-y)>.35)raf=requestAnimationFrame(frame);};
    addEventListener("pointermove",e=>{if(!allowed()||e.pointerType!=="mouse"||editing(e.target)){stop();return;}tx=e.clientX;ty=e.clientY;if(!active){x=tx;y=ty;active=true;ring.hidden=false;if(s.cursor.hide)root.classList.add("zs-cursor-ready");}if(!raf)raf=requestAnimationFrame(frame);},{passive:true});
    document.addEventListener("pointerleave",stop);addEventListener("blur",stop);document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();});fine.addEventListener?.("change",()=>{if(!allowed())stop();});reduce.addEventListener?.("change",()=>{if(!allowed())stop();});
  }
})();`;
const THEME_HEAD=`(() => {
  "use strict";
  const m=document.querySelector('meta[name="zs-theme-preference"]');
  if(!m)return;
  try{const key=m.content,v=localStorage.getItem(key);if(v==="light"||v==="dark")document.documentElement.dataset.zsTheme=v;}catch{}
})();`;
/** ctx.settings uses stable S001...S045 keys; missing settings preserve legacy behavior. */
export function interactionSettingsOutput(ctx={}){
 const authored=ctx.settings||ctx.project?.settings||{},values={};for(const d of INTERACTION_SETTINGS)if(d.status==='available'&&Object.hasOwn(authored,d.id))values[d.id]=sane(d,authored[d.id]);
 const get=id=>values[id]||sane(byId.get(id),{}),on=id=>get(id).enabled===true;
 const mode=ctx.mode==='preview'?'preview':'export',files=new Map(),css=[],head=[],before=[],after=[],config={};
 const add=s=>css.push(s),meta=(name,content,extra='')=>head.push('<meta name="'+name+'" content="'+esc(content)+'"'+extra+'>');
 if(on('S001'))config.menu=true;
 if(on('S004'))add('body{-webkit-user-select:none;user-select:none}input,textarea,select,[contenteditable=true]{-webkit-user-select:text;user-select:text}');
 if(on('S006')){config.drag=true;add('img{-webkit-user-drag:none}');}
 if(on('S007'))add('img[alt=""]:not([usemap]){pointer-events:none}a img,button img{pointer-events:auto}');
 if(on('S008')){before.push('<p class="zs-print-restriction">'+esc(get('S008').message)+'</p>');add('.zs-print-restriction{display:none}@media print{body>*:not(.zs-print-restriction){display:none!important}.zs-print-restriction{display:block!important;color:#000;background:#fff;padding:2rem;font:16pt system-ui}}');}
 if(on('S010'))config.middle=true;
 if(on('S012'))add('html,body{overscroll-behavior-y:none}');
 if(on('S013'))add('img[alt=""]{-webkit-touch-callout:none}');
 if(on('S014'))config.autocomplete=true;
 if(on('S015')){const s=get('S015');before.push('<div class="zs-watermark-overlay" aria-hidden="true">'+Array.from({length:24},()=>'<span>'+esc(s.text)+'</span>').join('')+'</div>');add('.zs-watermark-overlay{position:fixed;inset:0;z-index:2147482000;pointer-events:none;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-template-rows:repeat(6,minmax(0,1fr));place-items:center;overflow:hidden;color:'+s.color+';opacity:'+s.opacity+';font-size:'+s.size+'px;font-weight:650;text-align:center}.zs-watermark-overlay span{rotate:'+s.angle+'deg;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}@media print{.zs-watermark-overlay{display:none}}');}
 if(on('S016'))add('*{scrollbar-width:none!important}*::-webkit-scrollbar{display:none!important}');
 else{
  if(on('S018')){const s=get('S018'),mode=s.mode;add('*{scrollbar-width:'+(mode==='thin'?'thin':'auto')+'}'+(mode==='auto'?'':'*::-webkit-scrollbar{width:'+(mode==='thin'?8:s.width)+'px;height:'+(mode==='thin'?8:s.width)+'px}'));}
  if(on('S019'))add('*::-webkit-scrollbar-track{background:'+get('S019').color+'}');
  if(on('S020')){const s=get('S020');add('*::-webkit-scrollbar-thumb{background:'+s.color+'}*::-webkit-scrollbar-thumb:hover{background:'+s.hover+'}');}
  if(on('S019')||on('S020'))add('@supports not selector(::-webkit-scrollbar){*{scrollbar-color:'+(on('S020')?get('S020').color:'#64748b')+' '+(on('S019')?get('S019').color:'#e2e8f0')+'}}');
  if(on('S021'))add('*::-webkit-scrollbar-thumb{border-radius:'+get('S021').radius+'px}');
 }
 if(on('S017'))add('html,body{overflow:hidden!important}');
 if(on('S022')&&!on('S016'))add('html{scrollbar-gutter:stable}');
 const forceReduced=authored.S068?.enabled===true;
 if(on('S023')&&!forceReduced)add('html{scroll-behavior:smooth}@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}');
 if(on('S024'))add('html{scroll-padding-top:'+get('S024').top+'px}');
 if(on('S025'))add('html,body{overscroll-behavior:none}');
 if(on('S026')&&!on('S017'))add('html{scroll-snap-type:y mandatory}.zs-page>.zs-node[data-zs-type="container"]{scroll-snap-align:start;scroll-snap-stop:normal}');
 if(on('S027')&&mode==='export')config.restore=get('S027').mode;
 if(on('S028')&&!on('S017'))add('html,body{overflow-x:clip}');
 if(on('S029'))add('.zs-page::before{content:"";display:block;width:0;min-height:100vh;min-height:100dvh;pointer-events:none}');
 if(on('S031')){const s=get('S031');add('::selection{background:'+s.background+';color:'+s.foreground+'}');}
 if(on('S032')){const s=get('S032'),png=pngData(s.png,128,128000);if(png){const c='url("'+png.data+'") '+Math.min(Math.round(s.hotX),png.width-1)+' '+Math.min(Math.round(s.hotY),png.height-1);add('@media(hover:hover) and (pointer:fine){html,body{cursor:'+c+',auto}a,button{cursor:'+c+',pointer}input,textarea,[contenteditable=true]{cursor:text}}');}}
 if(on('S033')&&!forceReduced){const s=get('S033');config.cursor={response:s.strength,hide:on('S034')};config.forceReduced=forceReduced;after.push('<div class="zs-cursor-follower" data-zs-cursor-follower aria-hidden="true" hidden></div>');add('.zs-cursor-follower{position:fixed;left:0;top:0;width:'+s.size+'px;height:'+s.size+'px;border-radius:50%;transform:translate(-50%,-50%);pointer-events:none;z-index:2147483100;'+(s.shape==='dot'?'background:'+s.color:'border:2px solid '+s.color)+'}.zs-cursor-follower[hidden]{display:none!important}@media(hover:hover) and (pointer:fine){html.zs-cursor-ready body,html.zs-cursor-ready a,html.zs-cursor-ready button{cursor:none!important}html.zs-cursor-ready input,html.zs-cursor-ready textarea{cursor:text!important}}@media(prefers-reduced-motion:reduce){.zs-cursor-follower{display:none!important}html.zs-cursor-ready body{cursor:auto!important}html.zs-cursor-ready a,html.zs-cursor-ready button{cursor:pointer!important}}');}
 if(on('S035')){const s=get('S035');add('html{-webkit-tap-highlight-color:'+rgba(s.color,s.opacity)+'}');}
 if(on('S036')){const s=get('S036');meta('theme-color',s.light,' media="(prefers-color-scheme: light)"');meta('theme-color',s.dark,' media="(prefers-color-scheme: dark)"');}
 const icons=[];
 for(const [id,rel,path] of [['S037','icon','assets/site-favicon.png'],['S038','apple-touch-icon','assets/apple-touch-icon.png']]){
  if(!on(id))continue;const p=pngData(get(id).png,1024,1200000,true);if(!p)continue;
  const href=mode==='preview'?p.data:path;head.push('<link rel="'+rel+'" type="image/png" sizes="'+p.width+'x'+p.height+'" href="'+esc(href)+'">');
  if(mode==='export'){files.set(path,p.bytes);icons.push({src:path,sizes:p.width+'x'+p.height,type:'image/png'});}
 }
 if(on('S039')&&mode==='export'){const s=get('S039');head.push('<link rel="manifest" href="manifest.webmanifest">');files.set('manifest.webmanifest',JSON.stringify({name:s.name,short_name:s.shortName,start_url:'./index.html',scope:'./',display:s.display,theme_color:s.theme,background_color:s.background,icons},null,2));}
 if(on('S040')){const s=get('S040');add('a:focus-visible,button:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible,summary:focus-visible,[tabindex]:focus-visible{outline:'+s.width+'px '+s.style+' '+s.color+'!important;outline-offset:'+s.offset+'px!important}');}
 let headScript='';
 if(on('S041')){const s=get('S041'),key='zs-theme-'+String(ctx.project?.id||'site').replace(/[^A-Za-z0-9_-]/g,'').slice(0,120);
  const light='--zs-theme-bg:'+s.lightBg+';--zs-theme-fg:'+s.lightText+';',dark='--zs-theme-bg:'+s.darkBg+';--zs-theme-fg:'+s.darkText+';';
  add('html{'+(s.mode==='dark'?dark:light)+'}'+(s.mode==='system'?'@media(prefers-color-scheme:dark){html{'+dark+'}}':'')+'html[data-zs-theme=light]{'+light+'}html[data-zs-theme=dark]{'+dark+'}body{background:var(--zs-theme-bg);color:var(--zs-theme-fg)}'+(s.overridePage?'.zs-page{background:var(--zs-theme-bg)!important}':''));
  if(s.visitorToggle){const remember=on('S042')&&mode==='export';config.theme={mode:s.mode,key,remember};after.push('<button type="button" class="zs-theme-switch" data-zs-theme-switch aria-pressed="false">Switch theme</button>');add('.zs-theme-switch{position:fixed;right:14px;bottom:14px;z-index:2147481000;min-width:104px;min-height:40px;padding:8px 12px;border:1px solid currentColor;border-radius:8px;background:var(--zs-theme-bg);color:var(--zs-theme-fg);font:14px system-ui;cursor:pointer}@media print{.zs-theme-switch{display:none}}');if(remember){meta('zs-theme-preference',key);headScript=THEME_HEAD;}}
 }
 if(on('S043')){const s=get('S043'),theme=get('S041');if(s.mode==='theme'&&on('S041'))add('html{color-scheme:'+(theme.mode==='system'?'light dark':theme.mode)+'}html[data-zs-theme=light]{color-scheme:light}html[data-zs-theme=dark]{color-scheme:dark}');else add('html{color-scheme:'+(s.mode==='light'||s.mode==='dark'?s.mode:'light dark')+'}');}
 if(on('S044'))add('input,textarea,[contenteditable=true]{caret-color:'+get('S044').color+'}');
 if(on('S045'))add('input,progress,meter{accent-color:'+get('S045').color+'}');
 let script='';if(Object.keys(config).length){after.unshift('<div hidden data-zs-interaction-config="'+esc(JSON.stringify(config))+'"></div>');script=INTERACTION_RUNTIME;}
 return {head:head.join('\n'),headScript,css:css.join('\n'),before:before.join('\n'),after:after.join('\n'),script,files,htmlAttrs:{}};
}
