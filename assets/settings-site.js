/* Site identity, SEO, local-only privacy and navigation settings.
 * No arbitrary author HTML/script, remote requests or implied server controls. */
const C=(key,label,type,defaultValue,extra={})=>Object.freeze({key,label,type,default:defaultValue,...extra});
const check=(key='enabled',label='Enabled',d=false)=>C(key,label,'checkbox',d);
const text=(key,label,d='',maxLength=300)=>C(key,label,'text',d,{maxLength});
const area=(key,label,d='',maxLength=2000)=>C(key,label,'textarea',d,{maxLength});
const select=(key,label,d,options)=>C(key,label,'select',d,{options:options.map(v=>Array.isArray(v)?v:[v,v])});
const number=(key,label,d,min,max,step=1)=>C(key,label,'number',d,{min,max,step});
const page=(key,label)=>C(key,label,'page','');
const A=(id,label,description,controls)=>Object.freeze({id,label,description,status:'available',controls:Object.freeze(controls)});
const U=(id,label,reason)=>Object.freeze({id,label,status:'unsupported',description:reason,reason,controls:Object.freeze([])});
export const SITE_SETTINGS=Object.freeze([
 A('S076','Site name and title template','Use a site name and a page/site title pattern.',[check(),text('name','Site name'),text('template','Title template','{{page_title}} - {{site_name}}',300)]),
 A('S077','Default meta description','A shared search and social description.',[check(),area('description','Description','',500)]),
 A('S078','Open Graph image','Public absolute HTTPS image URL in metadata only; no download or automatic request.',[check(),text('url','Public image URL','',2000)]),
 A('S079','X card format','Adds the selected public card metadata and corresponding title/description.',[check(),select('format','Card format','summary',['summary','summary_large_image'])]),
 A('S080','Search indexing','Meta robots directive. Not access control.',[check('index','Allow indexing',true)]),
 A('S081','Canonical base URL','Absolute HTTPS deployment base. Required for canonical tags and sitemap.',[check(),text('url','Public base URL','',1000)]),
 A('S082','XML sitemap','Generate sitemap.xml for all exported public pages; requires canonical base URL and indexing.',[check()]),
 A('S083','Robots.txt','Generate crawler directives and sitemap URL when available.',[check()]),
 A('S084','Organization structured data','Export Schema.org Organization JSON-LD using public authored identity only.',[check(),text('name','Organization name'),text('url','Public website URL','',1000),text('logo','Public logo URL','',2000),area('profiles','Public HTTPS profile URLs, one per line','',2000)]),
 A('S085','Document language','Sets the document language for pronunciation and indexing.',[text('language','Language tag','en',35)]),
 A('S086','Writing direction','Sets document left-to-right, right-to-left or automatic direction.',[select('direction','Direction','ltr',['ltr','rtl','auto'])]),
 A('S087','External links in new tabs','Open authored off-site HTTP(S) links in a new tab with security rel.',[check()]),
 A('S088','External link security','Apply noopener noreferrer to exported external HTTP(S) links.',[check('enabled','Enabled',true)]),
 U('S089','RSS feed','Requires a real content collection with publication dates and feed entries.'),
 A('S090','Search verification','Public verification metadata only; do not enter passwords, access keys or private tokens.',[check(),text('google','Google public verification code','',200),text('bing','Bing public verification code','',200),text('pinterest','Pinterest public verification code','',200)]),
 A('S091','Privacy preferences banner','Optional visitor notice and accept/reject choices. No tracking is loaded; not a legal-compliance guarantee.',[check(),text('title','Title','Privacy preferences'),area('message','Notice','This static website does not load optional tracking. You may remember your privacy preference.',700),text('accept','Accept label','Accept optional'),text('reject','Reject label','Reject optional')]),
 U('S092','Optional tracking consent gating','No analytics or marketing providers are configured in this local static builder; nothing optional is executed.'),
 A('S093','Remember privacy preference','Stores only the visitor choice and expiry in local browser storage after an explicit click; requires the banner. Preview never stores.',[check(),number('days','Duration (days)',30,1,365)]),
 A('S094','Static export CSP','Optional restrictive static site resource policy. Preview always uses its own strict isolation policy.',[check()]),
 U('S095','Subresource integrity','No external CDN resources are used or downloaded.'),
 A('S096','Referrer policy','Sets browser referrer metadata for exported pages.',[select('policy','Policy','no-referrer',['no-referrer','same-origin','strict-origin','strict-origin-when-cross-origin','origin'])]),
 U('S097','Clickjacking guard','Reliable frame-ancestors protection requires HTTP response headers from the host; a static meta tag cannot enforce it.'),
 U('S098','Local font mirroring','Remote font fetching and licensing are not part of this local export.'),
 U('S099','Email obfuscation','Encoding public email addresses would not be reliable protection; no misleading scraper guard is generated.'),
 U('S100','Honeypot anti-spam','Requires a real server form submission and server-side validation; local fields do not submit.'),
 A('S101','Age confirmation prompt','Self-attested visitor presentation prompt only. Not identity verification, server enforcement, or a no-JS access barrier.',[check(),number('age','Confirm minimum age',18,13,99),text('title','Title','Age confirmation'),area('message','Message','Please confirm that you meet the minimum age requirement.',500)]),
 U('S102','Password gate','Static client-side passwords would expose secrets and do not protect content. Requires real server authentication.'),
 A('S103','Privacy policy page link','Adds an actual link to a selected exported local page.',[check(),page('pageId','Privacy policy page'),text('label','Link label','Privacy policy')]),
 U('S104','Do Not Track','This static builder loads no optional analytics or tracking scripts.'),
 A('S105','No-JavaScript notice','Add an honest static noscript notice to every exported page.',[check(),area('message','Notice','Some optional interactive features require JavaScript. The page content remains available.',500)]),
 U('S106','Maintenance mode','Replacing public site availability requires a deliberate deployment or server routing workflow.'),
 U('S107','Coming soon mode','A timer/signup template does not actually govern site launch or provide an email backend.'),
 A('S108','Custom 404 page','Export a selected designed page as 404.html; host must be configured to use it.',[check(),page('pageId','Error page')]),
 A('S109','Custom 500 page','Export a selected designed page as 500.html; host must be configured to use it.',[check(),page('pageId','Error page')]),
 A('S110','Announcement bar','Site-wide sticky message with optional visitor dismissal for the current document.',[check(),text('message','Announcement','An important announcement',500),check('dismissible','Allow dismissal',true)]),
 U('S111','Persistent header','Requires reusable global component instances; a cloned page element is not synchronized.'),
 U('S112','Persistent footer','Requires reusable global component instances; a cloned page element is not synchronized.'),
 A('S113','Back to top','Real keyboard-accessible local anchor; optionally show after a chosen scroll distance.',[check(),number('threshold','Show after pixels',300,0,10000),text('label','Label','Back to top')]),
 U('S114','Accessibility toolbar','Reliable text scaling and contrast controls require the authored fixed-position canvas to support accessible reflow.'),
 A('S115','Skip to main content','Keyboard-first link to the actual page main landmark.',[check(),text('label','Link label','Skip to main content')]),
 A('S116','Print-friendly layout','Print without site navigation, optional UI overlays and animations.',[check()]),
 A('S117','Print external URL labels','Print absolute HTTP(S) link addresses with the visible link text.',[check()]),
 U('S118','Global lightbox','Requires actual gallery/media viewer with focus, dismissal and zoom behavior.'),
 U('S119','Live chat','Requires a configured real provider, privacy choices and safe external transport.'),
 U('S120','Global toasts','Requires genuine shared success/error actions; no fake submission or notification system.')
]);
const literal=(v,d='',max=2000)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,max):d;
const esc=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const bounded=(v,d,min,max)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Math.round(Number(v)))):d;
function publicUrl(v,base=false){const raw=literal(v,'',2000);if(!raw)return '';try{const u=new URL(raw);if(u.protocol!=='https:'||u.username||u.password||!u.hostname||base&&(u.search||u.hash))return '';if(base&&!u.pathname.endsWith('/'))u.pathname+='/';return u.href}catch{return ''}}
function code(v){const s=literal(v,'',200);return /^[A-Za-z0-9_\-=.+/]+$/.test(s)?s:''}
const meta=(name,value,property=false)=>value?`<meta ${property?'property':'name'}="${esc(name)}" content="${esc(value)}">`:'';
const safeJson=v=>JSON.stringify(v).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
const SITE_UI_CSS=`
.zs-site-announcement{position:sticky;top:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;gap:.75rem;background:#183b43;color:#fff;padding:.65rem 1rem;text-align:center;font:600 14px/1.4 system-ui,sans-serif}.zs-site-announcement button,.zs-site-privacy button,.zs-site-age button{border:1px solid currentColor;background:transparent;color:inherit;border-radius:.35rem;padding:.4rem .65rem;cursor:pointer;font:inherit}.zs-site-privacy{position:fixed;bottom:1rem;left:1rem;right:1rem;max-width:35rem;z-index:2147483000;background:#15242d;color:#fff;border:1px solid #64748b;border-radius:.6rem;padding:1rem;font:14px/1.5 system-ui,sans-serif;box-shadow:0 8px 28px #0004}.zs-site-privacy p{margin:.4rem 0 .75rem}.zs-site-privacy-actions{display:flex;gap:.5rem;flex-wrap:wrap}.zs-site-age{max-width:calc(100vw - 2rem);width:26rem;padding:1.5rem;border:1px solid #475569;border-radius:10px;background:#fff;color:#17212d;font:16px/1.5 system-ui,sans-serif}.zs-site-age::backdrop{background:#0f172a99}.zs-site-age-actions{display:flex;gap:.6rem;flex-wrap:wrap}.zs-site-policy{position:relative;padding:.55rem 1rem;text-align:center;font:14px/1.4 system-ui,sans-serif}.zs-site-policy a{color:#176b8a}.zs-site-skip{position:absolute;left:1rem;top:0;z-index:2147483000;transform:translateY(-150%);padding:.75rem;background:#fff;color:#111;border:2px solid #176b8a;border-radius:.2rem}.zs-site-skip:focus{transform:none}.zs-site-top{position:fixed;right:1rem;bottom:1rem;z-index:2147482999;background:#17212d;color:#fff;padding:.6rem .85rem;border-radius:.35rem;font:14px/1.4 system-ui,sans-serif;text-decoration:none}.zs-site-noscript{margin:0;padding:.6rem 1rem;background:#fff3c4;color:#30220b;font:14px/1.4 system-ui,sans-serif}.zs-site-announcement[hidden],.zs-site-privacy[hidden],.zs-site-top[hidden]{display:none!important}
`;
// Fixed trusted bytes. All authored settings arrive as data attributes or literal text.
export const SITE_SETTINGS_RUNTIME=`(() => {
 "use strict";
 const q=(s)=>document.querySelector(s), all=(s)=>Array.from(document.querySelectorAll(s));
 for(const b of all('[data-zs-announcement-dismiss]')) b.addEventListener('click',()=>{const r=b.closest('[data-zs-announcement]');if(r)r.hidden=true;});
 const privacy=q('[data-zs-privacy]');
 if(privacy){
  privacy.hidden=false;
  const remember=privacy.dataset.remember==='true'&&privacy.dataset.mode==='export';
  const key='zs-privacy-'+privacy.dataset.site;
  if(remember){try{const old=JSON.parse(localStorage.getItem(key)||'null');if(old&&['accept','reject'].includes(old.choice)&&Number.isFinite(old.until)&&old.until>Date.now())privacy.hidden=true;}catch{}}
  for(const b of privacy.querySelectorAll('[data-zs-privacy-choice]'))b.addEventListener('click',()=>{
   const choice=b.dataset.zsPrivacyChoice;if(!['accept','reject'].includes(choice))return;
   if(remember){try{const days=Math.max(1,Math.min(365,Number(privacy.dataset.days)||30));localStorage.setItem(key,JSON.stringify({choice,until:Date.now()+days*86400000}));}catch{}}
   privacy.hidden=true;
  });
 }
 const age=q('[data-zs-age]');if(age&&typeof age.showModal==='function'){
  age.addEventListener('cancel',e=>e.preventDefault());
  age.querySelector('[data-zs-age-accept]')?.addEventListener('click',()=>age.close());
  age.querySelector('[data-zs-age-reject]')?.addEventListener('click',()=>{const m=age.querySelector('[data-zs-age-message]');if(m)m.hidden=false;});
  age.showModal();
 }
 const tops=all('[data-zs-top]');if(tops.length){const update=()=>{for(const a of tops){const owner=a.closest('main');const hide=!!owner?.hidden||window.scrollY<Math.max(0,Number(a.dataset.zsTop)||0);if(a.hidden!==hide)a.hidden=hide;}};update();window.addEventListener('scroll',update,{passive:true});if(typeof MutationObserver==='function')new MutationObserver(update).observe(document.body,{attributes:true,subtree:true,attributeFilter:['hidden']});}
})();`;
export function siteSettingsOutput(ctx={}){
 const {project={},page:pg={},record={},index={},mode='export',settings={}}=ctx;const s=id=>settings[id]||{},on=id=>s(id).enabled===true,preview=mode==='preview';
 const files=new Map,aliasFiles=[],htmlAttrs={},head=[],css=[],before=[],after=[];
 const siteName=literal(s('S076').name,project.name||'Website',120)||literal(project.name,'Website',120),pageName=literal(pg.name,record.page?.name||siteName,120),base=on('S081')?publicUrl(s('S081').url,true):'',indexable=s('S080').index!==false;
 let title=pageName;if(on('S076'))title=literal(s('S076').template,'{{page_title}} - {{site_name}}',300).replace(/\{\{page_title\}\}/g,()=>pageName).replace(/\{\{site_name\}\}/g,()=>siteName).slice(0,300)||pageName;
 const description=on('S077')?literal(s('S077').description,'',500):'';
 if(description)head.push(meta('description',description));head.push(meta('robots',preview||!indexable?'noindex, nofollow':'index, follow'));
 const img=on('S078')?publicUrl(s('S078').url):'';
 if(on('S078')||on('S079')){head.push(meta('og:title',title,true),meta('og:description',description,true),meta('og:image',img,true),meta('og:type','website',true));}
 if(on('S079'))head.push(meta('twitter:card',s('S079').format==='summary_large_image'?'summary_large_image':'summary'),meta('twitter:title',title),meta('twitter:description',description),meta('twitter:image',img));
 const pageUrl=r=>base?new URL(r?.i===0?'':String(r?.file||'index.html'),base).href:'';
 const canonical=pageUrl(record);if(canonical&&!preview){head.push(`<link rel="canonical" href="${esc(canonical)}">`);if(on('S078')||on('S079'))head.push(meta('og:url',canonical,true));}
 if(!preview&&record.i===0&&on('S082')&&base&&indexable){const urls=(index.pages||[]).map(p=>`  <url><loc>${esc(pageUrl(p))}</loc></url>`);files.set('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.join('\n')+'\n</urlset>\n')}
 if(!preview&&record.i===0&&on('S083'))files.set('robots.txt','User-agent: *\n'+(indexable?'Disallow:\n':'Disallow: /\n')+(on('S082')&&base&&indexable?'Sitemap: '+new URL('sitemap.xml',base).href+'\n':''));
 if(!preview&&on('S084')){const org={'@context':'https://schema.org','@type':'Organization',name:literal(s('S084').name,siteName,200)||siteName};const url=publicUrl(s('S084').url),logo=publicUrl(s('S084').logo),profiles=String(s('S084').profiles||'').split(/\r?\n/).map(v=>publicUrl(v)).filter(Boolean).slice(0,20);if(url)org.url=url;if(logo)org.logo=logo;if(profiles.length)org.sameAs=profiles;head.push('<script type="application/ld+json">'+safeJson(org)+'</script>')}
 const lang=literal(s('S085').language,'en',35);htmlAttrs.lang=/^[a-zA-Z]{2,8}(?:-[a-zA-Z0-9]{1,8})*$/.test(lang)?lang:'en';htmlAttrs.dir=['ltr','rtl','auto'].includes(s('S086').direction)?s('S086').direction:'ltr';
 if(!preview&&on('S090'))head.push(meta('google-site-verification',code(s('S090').google)),meta('msvalidate.01',code(s('S090').bing)),meta('p:domain_verify',code(s('S090').pinterest)));
 if(!preview&&on('S094'))head.push(`<meta http-equiv="Content-Security-Policy" content="default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; img-src 'self' data:; media-src 'self' data:; connect-src 'none'; form-action 'none'; object-src 'none'; base-uri 'none'">`);
 const policy=['no-referrer','same-origin','strict-origin','strict-origin-when-cross-origin','origin'].includes(s('S096').policy)?s('S096').policy:'no-referrer';head.push(meta('referrer',preview?'no-referrer':policy));
 let runtime=false;
 if(on('S091')){runtime=true;const remember=on('S093'),days=bounded(s('S093').days,30,1,365),id=literal(project.id,'site',128).replace(/[^a-zA-Z0-9_-]/g,'-');after.push(`<aside class="zs-site-privacy" role="region" aria-label="Privacy preferences" hidden data-zs-privacy data-mode="${preview?'preview':'export'}" data-site="${esc(id)}" data-remember="${remember}" data-days="${days}"><strong>${esc(literal(s('S091').title,'Privacy preferences',300))}</strong><p>${esc(literal(s('S091').message,'This static website does not load optional tracking.',700))}</p><div class="zs-site-privacy-actions"><button type="button" data-zs-privacy-choice="accept">${esc(literal(s('S091').accept,'Accept optional',80))}</button><button type="button" data-zs-privacy-choice="reject">${esc(literal(s('S091').reject,'Reject optional',80))}</button></div><small>Optional tracking is not configured.</small></aside>`)}
 if(on('S101')){runtime=true;const age=bounded(s('S101').age,18,13,99);after.push(`<dialog class="zs-site-age" aria-label="Age confirmation" data-zs-age><h2>${esc(literal(s('S101').title,'Age confirmation',200))}</h2><p>${esc(literal(s('S101').message,'Please confirm the minimum age.',500))}</p><p>Minimum age: ${age}. This is self-attestation only.</p><div class="zs-site-age-actions"><button type="button" data-zs-age-accept>I am ${age} or older</button><button type="button" data-zs-age-reject>I am under ${age}</button></div><p data-zs-age-message hidden>Please leave this website if you do not meet the stated requirement.</p></dialog>`)}
 const legal=on('S103')?(index.pages||[]).find(r=>r.page?.id===s('S103').pageId):null;if(legal)after.push(`<footer class="zs-site-policy"><a href="${esc(preview?'#'+legal.dom:legal.file)}">${esc(literal(s('S103').label,'Privacy policy',120))}</a></footer>`);
 if(on('S105'))before.push(`<noscript><p class="zs-site-noscript">${esc(literal(s('S105').message,'Some interactive features require JavaScript.',500))}</p></noscript>`);
 if(!preview){for(const [id,name]of [['S108','404.html'],['S109','500.html']])if(on(id)&&record.page?.id===s(id).pageId&&record.file!==name)aliasFiles.push({name,source:record.file})}
 if(on('S110')){runtime=runtime||s('S110').dismissible!==false;const dismiss=s('S110').dismissible!==false;before.push(`<aside class="zs-site-announcement" data-zs-announcement role="region" aria-label="Announcement"><span>${esc(literal(s('S110').message,'An important announcement',500))}</span>${dismiss?'<button type="button" aria-label="Dismiss announcement" data-zs-announcement-dismiss>&times;</button>':''}</aside>`)}
 if(on('S113'))runtime=true;
 if([on('S091'),on('S101'),legal,on('S105'),on('S110'),on('S113'),on('S115')].some(Boolean))css.push(SITE_UI_CSS);
 if(on('S116'))css.push('@media print{nav,.zs-site-announcement,.zs-site-privacy,.zs-site-age,.zs-site-skip,.zs-site-top{display:none!important}.zs-motion{animation:none!important;transition:none!important}}');
 if(on('S117'))css.push('@media print{a[href^="https://"]::after,a[href^="http://"]::after{content:" (" attr(href) ")";font-size:.85em;overflow-wrap:anywhere}}');
 const transformDocument=doc=>{
  if(!preview&&(on('S087')||s('S088').enabled!==false)){for(const link of doc.querySelectorAll('a[href]')){let url;try{url=new URL(link.getAttribute('href'))}catch{continue}if(!['http:','https:'].includes(url.protocol)||base&&url.origin===new URL(base).origin)continue;if(on('S087'))link.setAttribute('target','_blank');if(s('S088').enabled!==false||link.getAttribute('target')==='_blank'){const rel=new Set((link.getAttribute('rel')||'').split(/\s+/).filter(Boolean));rel.add('noopener');rel.add('noreferrer');link.setAttribute('rel',[...rel].join(' '));}}}
  for(const main of doc.querySelectorAll('main[id]')){if(on('S115')){const a=doc.createElement('a');a.className='zs-site-skip';a.href='#'+main.id;a.textContent=literal(s('S115').label,'Skip to main content',120);main.tabIndex=-1;main.prepend(a)}if(on('S113')){const a=doc.createElement('a');a.className='zs-site-top';a.href='#'+main.id;a.textContent=literal(s('S113').label,'Back to top',120);a.setAttribute('data-zs-top',String(bounded(s('S113').threshold,300,0,10000)));main.append(a)}}
 };
 return {head:head.filter(Boolean).join('\n'),css:css.join('\n'),before:before.join('\n'),after:after.join('\n'),script:runtime?SITE_SETTINGS_RUNTIME:'',files,aliasFiles,htmlAttrs,title,transformDocument};
}