/* S089: real authored page-based RSS, no invented dates and no remote requests. */
const text=(key,label,def='',maxLength=120)=>({key,label,type:'text',default:def,maxLength});
export const RSS_SETTING={id:'S089',status:'available',reason:'Export an RSS 2.0 feed for explicitly listed authored pages. Requires the public canonical base URL (S081) and actual UTC publication dates. One line per item: page slug | YYYY-MM-DDTHH:MM:SSZ | summary. No CMS or invented publication dates.',controls:[
 {key:'enabled',label:'Generate RSS feed',type:'checkbox',default:false},text('title','Feed title','Website updates',160),
 {key:'description',label:'Feed description',type:'textarea',default:'Updates from this website.',maxLength:1000},
 {key:'entries',label:'Publication entries (slug | UTC time | summary)',type:'textarea',default:'',maxLength:20000}
]};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'');
const validDate=v=>{if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(v))return false;const d=new Date(v);return Number.isFinite(d.getTime())&&d.toISOString()===v.replace('Z','.000Z')};
export function rssBase(settings){if(!settings?.S081?.enabled)throw Error('Enable canonical base URL (S081) before RSS.');const raw=settings.S081.url;try{if(typeof raw!=='string'||raw!==raw.trim()||/[\s\\]/.test(raw))throw Error();const u=new URL(raw);if(!['http:','https:'].includes(u.protocol)||!u.hostname||u.username||u.password||u.search||u.hash)throw Error();if(!u.pathname.endsWith('/'))u.pathname+='/';return u.href;}catch{throw Error('Enter a valid public canonical base URL without credentials, query or fragment.');}}
export function parseRssEntries(project,value){
 if(typeof value!=='string'||value.length>20000)throw Error('RSS entries are too long.');
 const rows=value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);if(!rows.length||rows.length>50)throw Error('RSS requires 1–50 authored publication entries.');
 const seen=new Set,items=[];for(const row of rows){const [slug,date,...description]=row.split('|').map(s=>s.trim());if(!slug||!validDate(date)||description.length===0)throw Error('Each RSS row needs page slug, valid UTC publication time and summary.');
  const key=slug.replace(/^\/+|\/+$/g,'').toLowerCase();const matches=project.pages.filter(p=>p.id===slug||String(p.slug??'').replace(/^\/+|\/+$/g,'').toLowerCase()===key);
  if(matches.length!==1||seen.has(matches[0].id))throw Error('RSS contains a missing or duplicate authored page: '+slug);
  const summary=description.join(' | ');if(summary.length>1000)throw Error('Each RSS summary must be at most 1,000 characters.');seen.add(matches[0].id);items.push({pageId:matches[0].id,date,summary});
 }return items.sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
}
export function validateRssSetting(project,settings){if(!settings?.S089?.enabled)return null;return{base:rssBase(settings),items:parseRssEntries(project,settings.S089.entries)};}
export function rssSettingsOutput(ctx){
 const q=ctx.settings?.S089;if(!q?.enabled||ctx.mode!=='export'||ctx.packageMode)return {};
 const {base,items}=validateRssSetting(ctx.project,ctx.settings),files=new Map;
 if(ctx.record?.i===0){const records=new Map(ctx.index.pages.map(p=>[p.page.id,p]));const title=q.title||ctx.project.name||'Website updates';const url=r=>new URL(r.i===0?'':r.file,base).href;const entries=items.map(item=>{const r=records.get(item.pageId);if(!r)throw Error('RSS publication page not in package');const link=url(r);return '<item><title>'+esc(r.page.name)+'</title><link>'+esc(link)+'</link><guid isPermaLink="true">'+esc(link)+'</guid><pubDate>'+new Date(item.date).toUTCString()+'</pubDate><description>'+esc(item.summary)+'</description></item>';});
 files.set('rss.xml','<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>'+esc(title)+'</title><link>'+esc(base)+'</link><description>'+esc(q.description||'Updates from this website.')+'</description>'+entries.join('\n')+'</channel></rss>\n');}
 return{head:'<link rel="alternate" type="application/rss+xml" title="'+esc(q.title||'Website updates')+'" href="rss.xml">',files};
}