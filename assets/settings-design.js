/* Opt-in design defaults and bounded local page lifecycle settings. */
const chk=(key,label,defaultValue=false)=>({key,label,type:'checkbox',default:defaultValue});
const num=(key,label,defaultValue,min,max,step=1)=>({key,label,type:'number',default:defaultValue,min,max,step});
const pick=(key,label,defaultValue,options)=>({key,label,type:'select',default:defaultValue,options:options.map(v=>({value:v,label:v}))});
const color=(key,label,defaultValue)=>({key,label,type:'color',default:defaultValue});
const str=(key,label,defaultValue,maxLength=120)=>({key,label,type:'text',default:defaultValue,maxLength});
const d=(id,label,description,controls)=>({id,label,description,status:'available',controls:[chk('enabled','Enable'),...controls]});
const blocked=(id,label,reason)=>({id,label,description:reason,status:'unsupported',reason,controls:[]});
export const DESIGN_SETTINGS=Object.freeze([
 d('S046','Base root font size','Set the root sizing unit (px, percentage, or bounded fluid scale).',[pick('mode','Mode','px',['px','percent','fluid']),num('size','Size',16,8,32),num('percent','Percentage',100,50,200),num('min','Fluid minimum (px)',14,8,32),num('max','Fluid maximum (px)',18,8,48)]),
 d('S047','Container max width','Center the page at its selected maximum and use that width for new pages.',[num('width','Maximum width',1440,320,2560)]),
 d('S048','Default section padding','Padding used when creating a new container.',[num('padding','Padding (px)',24,0,160)]),
 d('S049','Global element gap','Gap used when creating a container, and used by its stack/grid layout.',[num('gap','Gap (px)',16,0,160)]),
 d('S050','Responsive breakpoints','Project-wide viewport thresholds for authored breakpoint overrides.',[num('widescreen','Widescreen',1920,320,3840),num('desktop','Desktop',1440,320,3840),num('tablet','Tablet',1024,320,3840),num('mobile','Mobile',480,200,3840)]),
 d('S051','Fluid typography','Apply an opt-in heading and caption scale to semantic text.',[num('base','Base text size (px)',16,12,24),num('ratio','Heading ratio',1.2,1.1,1.4,.05),num('minViewport','Small viewport',360,240,768),num('maxViewport','Large viewport',1440,800,2560)]),
 blocked('S052','CSS reset mode','The current semantic exporter depends on its base reset. Needs a genuinely selectable baseline stylesheet rather than overriding selected declarations.'),
 d('S053','Font rendering smoothing','Apply platform-supported font antialiasing.',[pick('mode','Mode','antialiased',['antialiased','auto'])]),
 blocked('S054','Font display strategy','Requires an actual integrated local @font-face asset registry.'),
 blocked('S055','Color token palette','Requires linked per-property token references in the editor model and exporter; copying fixed colors would not be a live token palette.'),
 d('S056','Border radius scale','Standardize corner radii on newly created cards, controls and containers.',[num('sm','Small (px)',6,0,64),num('md','Medium (px)',12,0,128),num('lg','Large (px)',18,0,256),num('pill','Pill (px)',99,0,256)]),
 d('S057','Elevation shadow scale','Standardize new card/container elevations with editable shadow tokens.',[num('soft','Soft blur',12,0,64),num('medium','Medium blur',24,0,100),num('deep','Deep blur',40,0,128),num('opacity','Shadow opacity (%)',15,0,50)]),
 blocked('S058','Z-index layer scale','Requires named semantic sticky/drawer/modal layer tiers rather than rewriting every authored z-order.'),
 d('S059','Default link behavior','Set resting/hover colors, underline style and transition speed on semantic text links.',[color('rest','Resting color','#146dbe'),color('hover','Hover color','#2ec4b6'),pick('underline','Underline','hover',['always','hover','none']),num('duration','Transition (ms)',180,0,1000)]),
 d('S060','Tabular numerals','Enable equal-width numbers when supported by the font.',[]),
 d('S061','Page preloader','Show a decorative loading overlay until the document load event or safety timeout.',[color('background','Background','#111827'),color('accent','Accent','#2ec4b6'),str('label','Loading label','Loading')]),
 d('S062','Preloader preset','Choose a spinner, indeterminate progress bar, logo-text pulse, or curtain. Requires the preloader toggle.',[pick('preset','Preset','spinner',['spinner','bar','pulse','curtain'])]),
 d('S063','Minimum preloader time','Set the minimum display time; the safety timeout always wins.',[num('ms','Minimum (ms)',250,0,3000)]),
 d('S064','Preloader safety timeout','Force dismissal when the load event is delayed or absent.',[num('ms','Timeout (ms)',4000,500,10000)]),
 d('S065','Multi-page view transitions','Use native same-origin View Transitions; unsupported browsers navigate normally.',[num('duration','Crossfade duration (ms)',300,100,1200)]),
 d('S066','Page curtain wipe','Sweep an opaque branded color over a native route transition where the View Transitions API is supported.',[color('color','Curtain color','#111827'),num('duration','Wipe duration (ms)',450,150,1200)]),
 d('S067','Route progress hairline','Show a thin indeterminate route indicator when a real exported internal navigation begins.',[color('color','Progress color','#2ec4b6'),num('height','Height (px)',3,1,8)]),
 d('S068','Force reduced motion','Disable site motion and settle visual wrappers in an immediate neutral state.',[]),
 blocked('S069','Entrance viewport offset','Requires actual viewport-triggered motion registration; current presets are page-entry, hover/focus, or finite attention.'),
 d('S070','Animation duration tokens','Set fast/base/slow design timing and defaults for newly assigned motions.',[num('fast','Fast (ms)',180,0,1000),num('base','Base (ms)',350,0,2000),num('slow','Slow (ms)',700,0,5000)]),
 blocked('S071','Image blur-up placeholder','Requires indexed real low-resolution derivatives and decoded image transition lifecycle; a CSS blur alone would not be a low-resolution placeholder.'),
 d('S072','Image fallback source','Replace failed images with a local self-contained branded fallback, with original alt text retained.',[color('background','Fallback background','#e7ecf2'),color('textColor','Fallback text','#17212d'),str('label','Fallback label','Image unavailable',80)]),
 d('S073','Link prefetch on hover','Prefetch same-origin internal exported HTML only, once per target; never external or Preview requests.',[]),
 d('S074','Inactive tab title','Replace the displayed tab title while hidden, restore it when visible.',[str('title','Inactive title','Come back soon')]),
 d('S075','Idle session reminder','Show a nonblocking reminder after inactivity; any activity dismisses it.',[num('seconds','Inactivity (seconds)',120,15,1800),str('message','Reminder','Still there?')])
]);
const enabled=(settings,id)=>settings?.[id]?.enabled===true?settings[id]:null;
const n=(v,f,min,max)=>typeof v==='number'&&Number.isFinite(v)?Math.max(min,Math.min(max,v)):f;
const c=(v,f)=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:f;
const s=(v,f,max=120)=>typeof v==='string'?v.slice(0,max):f;
const choice=(v,options,f)=>options.includes(v)?v:f;
const px=x=>Math.round(x*100)/100+'px';
const json=v=>JSON.stringify(v).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
const xml=v=>String(v).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'})[ch]);
const shadows=(q,blur)=>'0 '+px(blur/3)+' '+px(blur)+' rgba(15,23,42,'+n(q.opacity,15,0,50)/100+')';
export function applyDesignDefaults(element,settings){
 const e={...element,style:{...element.style}};
 let q=enabled(settings,'S048');if(q&&e.type==='container')e.style.padding=n(q.padding,24,0,160);
 q=enabled(settings,'S049');if(q&&e.type==='container')e.style.gap=n(q.gap,16,0,160);
 q=enabled(settings,'S056');if(q){const tier={button:'pill',input:'sm',textarea:'sm',card:'lg',container:'md',image:'md',video:'md',figure:'md'}[e.type];if(tier)e.style.borderRadius=n(q[tier],{sm:6,md:12,lg:18,pill:99}[tier],0,{sm:64,md:128,lg:256,pill:256}[tier]);}
 q=enabled(settings,'S057');if(q&&['card','container','pricing-card','feature-card','testimonial'].includes(e.type))e.style.boxShadow=shadows(q,e.type==='pricing-card'?n(q.deep,40,0,128):e.type==='container'?n(q.soft,12,0,64):n(q.medium,24,0,100));
 return e;
}
export function applyDesignPageDefaults(page,settings){const q=enabled(settings,'S047');return q?{...page,width:n(q.width,1440,320,2560)}:page}
export function designBreakpoints(settings){const q=enabled(settings,'S050');if(!q)return null;const result=[['widescreen',1920,320],['desktop',1440,320],['tablet',1024,320],['mobile',480,200]].map(([id,v,min])=>({id,width:n(q[id],v,min,3840)}));return result.every((b,i)=>!i||b.width<result[i-1].width)?result:null}
export function designMotionDefaults(preset,settings){const q=enabled(settings,'S070');if(!q)return {};return {duration:preset?.trigger==='hover-focus'?n(q.fast,180,0,1000):preset?.category==='attention'?n(q.slow,700,0,5000):n(q.base,350,0,2000)}}
const OFF='html:root .zs-motion{animation:none!important;transition:none!important;transform:none!important;translate:none!important;rotate:none!important;scale:none!important;filter:none!important;clip-path:none!important;opacity:1!important}';
export function designSettingsOutput(ctx){
 const settings=ctx.settings||{},r={head:'',css:'',before:'',after:'',script:'',files:new Map(),htmlAttrs:{}},css=[],config={};
 let q=enabled(settings,'S046');if(q){
  const mode=choice(q.mode,['px','percent','fluid'],'px'),a=n(q.min,14,8,32),b=Math.max(a,n(q.max,18,8,48));
  css.push('html{font-size:'+(mode==='percent'?n(q.percent,100,50,200)+'%':mode==='fluid'?'clamp('+px(a)+','+px(a)+' + '+((b-a)/10).toFixed(3)+'vw,'+px(b)+')':px(n(q.size,16,8,32)))+'}');
 }
 q=enabled(settings,'S047');if(q)css.push('.zs-page{max-width:'+px(n(q.width,1440,320,2560))+'}');
 q=enabled(settings,'S051');if(q){const base=n(q.base,16,12,24),ratio=n(q.ratio,1.2,1.1,1.4),min=n(q.minViewport,360,240,768),max=Math.max(min+100,n(q.maxViewport,1440,800,2560));
  for(let level=1;level<=7;level++){const large=base*Math.pow(ratio,7-level),small=large*.82,rate=100*(large-small)/(max-min),offset=small-rate*min/100;
   const selector=level===7?'html body .zs-node .zs-content-text,html body .zs-node figcaption':'html body .zs-node h'+level+'.zs-content';
   css.push(selector+'{font-size:clamp('+px(small)+',calc('+px(offset)+' + '+rate.toFixed(4)+'vw),'+px(large)+')}');
  }
 }
 q=enabled(settings,'S053');if(q)css.push('html{-webkit-font-smoothing:'+choice(q.mode,['antialiased','auto'],'antialiased')+'}');
 q=enabled(settings,'S059');if(q){
  const mode=choice(q.underline,['always','hover','none'],'hover'),sel='html body .zs-node a.zs-content-link';
  css.push(sel+'{color:'+c(q.rest,'#146dbe')+';text-decoration:'+(mode==='always'?'underline':'none')+';transition:color '+n(q.duration,180,0,1000)+'ms}'+sel+':hover,'+sel+':focus-visible{color:'+c(q.hover,'#2ec4b6')+';text-decoration:'+(mode==='none'?'none':'underline')+'}');
  css.push('@media(prefers-reduced-motion:reduce){'+sel+'{transition:none}}');
 }
 if(enabled(settings,'S060'))css.push('html{font-variant-numeric:tabular-nums}');
 q=enabled(settings,'S061');if(q){
  const preset=enabled(settings,'S062'),minimum=enabled(settings,'S063'),timeout=enabled(settings,'S064');
  config.loader={preset:choice(preset?.preset,['spinner','bar','pulse','curtain'],'spinner'),color:c(q.background,'#111827'),accent:c(q.accent,'#2ec4b6'),label:s(q.label,'Loading'),minimum:n(minimum?.ms,0,0,3000),timeout:n(timeout?.ms,4000,500,10000)};
  css.push('.zs-site-loader{position:fixed;inset:0;z-index:2147483000;pointer-events:none;display:grid;place-content:center;justify-items:center;gap:14px;background:'+config.loader.color+';color:'+config.loader.accent+';font:600 16px system-ui}.zs-site-loader[hidden]{display:none!important}.zs-site-loader mark{display:block;background:none;color:inherit}.zs-site-loader i{display:block}.zs-site-loader[data-preset=spinner] i{width:32px;height:32px;border:3px solid currentColor;border-right-color:transparent;border-radius:50%;animation:zs-loader-turn .8s linear infinite}.zs-site-loader[data-preset=bar] i{width:180px;height:3px;overflow:hidden;background:linear-gradient(90deg,transparent,currentColor,transparent);background-size:200% 100%;animation:zs-loader-bar 1s linear infinite}.zs-site-loader[data-preset=pulse] mark{font-size:24px;animation:zs-loader-pulse 1s ease-in-out infinite alternate}.zs-site-loader[data-preset=curtain] i{width:120px;height:4px;background:currentColor;transform-origin:left;animation:zs-loader-curtain .9s ease-out infinite alternate}@keyframes zs-loader-turn{to{transform:rotate(1turn)}}@keyframes zs-loader-bar{to{background-position:-200% 0}}@keyframes zs-loader-pulse{to{opacity:.4}}@keyframes zs-loader-curtain{to{transform:scaleX(.12)}}');
 }
 const fade=enabled(settings,'S065'),wipe=enabled(settings,'S066'),reduce=!!enabled(settings,'S068');
 if((fade||wipe)&&!reduce){
  const duration=n(wipe?.duration??fade?.duration,wipe?450:300,100,1200);r.htmlAttrs['data-zs-view-transition']='true';
  const transition='@media screen and (prefers-reduced-motion:no-preference){@view-transition{navigation:auto}::view-transition-old(root),::view-transition-new(root){animation-duration:'+duration+'ms}';
  css.push(transition+(wipe?'::view-transition-image-pair(root){background:'+c(wipe.color,'#111827')+'}::view-transition-old(root){animation:zs-route-cover '+duration+'ms linear both}::view-transition-new(root){animation:zs-route-uncover '+duration+'ms linear both}@keyframes zs-route-cover{0%{opacity:1;clip-path:inset(0)}50%,100%{opacity:1;clip-path:inset(0 0 0 100%)}}@keyframes zs-route-uncover{0%,50%{opacity:1;clip-path:inset(0 100% 0 0)}100%{opacity:1;clip-path:inset(0)}}':'')+'}');
 }
 q=enabled(settings,'S067');if(q&&!reduce){
  config.route=ctx.mode==='export'?'export':'preview';r.htmlAttrs['data-zs-route-progress']='true';css.push('.zs-route-progress{position:fixed;inset:0 0 auto;height:'+px(n(q.height,3,1,8))+';z-index:2147483001;pointer-events:none;overflow:hidden}.zs-route-progress::before{content:"";display:block;width:42%;height:100%;background:'+c(q.color,'#2ec4b6')+';animation:zs-route-progress 1.2s ease-in-out infinite}@keyframes zs-route-progress{0%{transform:translateX(-100%)}100%{transform:translateX(340%)}}@media(prefers-reduced-motion:reduce){.zs-route-progress{display:none}}');
 }
 if(reduce){css.push(OFF+'html{scroll-behavior:auto!important}html .zs-content-link{transition:none!important}html .zs-site-loader,html .zs-route-progress{display:none!important}');config.reduce=true;r.htmlAttrs['data-zs-force-reduce']='true'}
 css.push('@media(prefers-reduced-motion:reduce){.zs-site-loader i,.zs-site-loader mark{animation:none!important}::view-transition-group(*){animation-duration:0s!important}::view-transition-old(*),::view-transition-new(*){animation:none!important}}');
 q=enabled(settings,'S070');if(q)css.push(':root{--zs-duration-fast:'+n(q.fast,180,0,1000)+'ms;--zs-duration-base:'+n(q.base,350,0,2000)+'ms;--zs-duration-slow:'+n(q.slow,700,0,5000)+'ms}');
 q=enabled(settings,'S072');if(q){config.fallback='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360"><rect width="640" height="360" fill="'+c(q.background,'#e7ecf2')+'"/><text x="320" y="180" text-anchor="middle" dominant-baseline="middle" fill="'+c(q.textColor,'#17212d')+'" font-size="20" font-family="sans-serif">'+xml(s(q.label,'Image unavailable',80))+'</text></svg>');}
 if(enabled(settings,'S073')&&ctx.mode==='export')config.prefetch=true;
 q=enabled(settings,'S074');if(q)config.title=s(q.title,'Come back soon');
 q=enabled(settings,'S075');if(q){config.idle={seconds:n(q.seconds,120,15,1800),message:s(q.message,'Still there?')};css.push('.zs-idle-notice{position:fixed;bottom:20px;left:50%;transform:translateX(-50%);z-index:2147483000;padding:12px 18px;background:#111827;color:#fff;border-radius:8px;font:500 15px system-ui;max-width:calc(100% - 40px);text-align:center;pointer-events:none}')}
 r.css=css.join('\n');
 if(Object.keys(config).length)r.script='('+runtime.toString()+')('+json(config)+');';return r;
}
function runtime(config){
 'use strict';
 if(window.__zsDesignSettingsApplied)return;window.__zsDesignSettingsApplied=true;
 const reduce=()=>config.reduce===true||matchMedia('(prefers-reduced-motion: reduce)').matches;
 const make=(tag,cls)=>{const el=document.createElement(tag);el.className=cls;return el};
 if(config.loader&&!reduce()){
  const started=performance.now(),p=config.loader,overlay=make('div','zs-site-loader');overlay.dataset.preset=p.preset;overlay.setAttribute('aria-hidden','true');const mark=make('mark','');mark.textContent=p.label;overlay.append(make('i',''),mark);document.body.prepend(overlay);
  let gone=false,minTimer=0;const remove=()=>{if(gone)return;gone=true;clearTimeout(minTimer);clearTimeout(safety);window.removeEventListener('load',loaded);overlay.remove()};const loaded=()=>{if(gone)return;minTimer=setTimeout(remove,Math.max(0,Math.min(p.minimum,p.timeout)-(performance.now()-started)))};
  const safety=setTimeout(remove,p.timeout);window.addEventListener('load',loaded,{once:true});if(document.readyState==='complete')loaded();
  const mq=matchMedia('(prefers-reduced-motion: reduce)');mq.addEventListener('change',e=>{if(e.matches)remove()},{once:true});
 }
 const knownLink=a=>{if(!a?.matches('a[data-zs-page-link]')||a.hasAttribute('download')||a.target&&a.target!=='_self')return null;try{const u=new URL(a.href,document.baseURI);return /^https?:$/.test(u.protocol)&&u.origin===location.origin&&u.pathname.endsWith('.html')&&u.pathname.startsWith(location.pathname.slice(0,location.pathname.lastIndexOf('/')+1))?u:null}catch{return null}};
 if(config.route){let timer=0,bar=null;const clear=()=>{clearTimeout(timer);bar?.remove();bar=null};const begin=()=>{if(reduce())return;clear();bar=make('div','zs-route-progress');bar.setAttribute('aria-hidden','true');document.body.append(bar);timer=setTimeout(clear,5000)};window.addEventListener('pageshow',clear);document.addEventListener('zs-design-route-start',begin);document.addEventListener('zs-design-route-end',clear);document.addEventListener('click',e=>{if(config.route!=='export'||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||reduce())return;const u=knownLink(e.target.closest?.('a'));if(!u||u.pathname===location.pathname)return;begin()});}
 if(config.fallback){const tried=new WeakSet,replace=img=>{if(!(img instanceof HTMLImageElement)||tried.has(img))return;tried.add(img);img.src=config.fallback};document.addEventListener('error',e=>replace(e.target),true);for(const img of document.images)if(img.complete&&!img.naturalWidth&&img.getAttribute('src'))replace(img)}
 if(config.prefetch){const done=new Set;document.addEventListener('pointerover',e=>{if(e.pointerType!=='mouse'&&e.pointerType!=='pen'||navigator.connection?.saveData)return;const u=knownLink(e.target.closest?.('a'));if(!u||u.pathname===location.pathname||done.has(u.pathname)||done.size>=24)return;done.add(u.pathname);const link=document.createElement('link');link.rel='prefetch';link.href=u.pathname;document.head.append(link)});}
 if(config.title){const title=document.title,change=()=>{document.title=document.hidden?config.title:title};document.addEventListener('visibilitychange',change);change()}
 if(config.idle){let last=performance.now(),notice=null;const active=()=>{last=performance.now();notice?.remove();notice=null};for(const event of ['pointerdown','pointermove','keydown','input','scroll','touchstart'])document.addEventListener(event,active,{passive:true,capture:true});setInterval(()=>{if(document.hidden||notice||performance.now()-last<config.idle.seconds*1000)return;notice=make('div','zs-idle-notice');notice.textContent=config.idle.message;notice.setAttribute('role','status');document.body.append(notice)},1000);document.addEventListener('visibilitychange',active)}
}

