/* Scoped temporary static site package; source project is never changed. */
const check=(key,label,def=false)=>({key,label,type:'checkbox',default:def});
const page=(key,label)=>({key,label,type:'page',default:''});
const text=(key,label,def='',maxLength=120)=>({key,label,type:'text',default:def,maxLength});
export const PACKAGE_MODE_SETTINGS=[
 {id:'S106',status:'available',reason:'Temporary static export and Preview: publish only the selected authored maintenance page as index.html. Other authored pages stay in the editable project and are not emitted. This does not configure server HTTP 503 or access control.',controls:[check('enabled','Enable maintenance package'),page('pageId','Maintenance page')]},
 {id:'S107',status:'available',reason:'Temporary static export and Preview: publish only the selected authored coming-soon page with an optional real UTC countdown. No email signup service or server mode is connected. Source pages remain editable.',controls:[check('enabled','Enable coming-soon package'),page('pageId','Coming-soon page'),check('countdown','Show countdown',true),text('launchAt','Launch in UTC (YYYY-MM-DDTHH:MM:SSZ)','2028-01-01T00:00:00Z',20),text('label','Countdown heading','Launching soon',100),text('complete','After launch time','Launch time reached',100)]}
];
const data=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const literal=(v,f,max=100)=>typeof v==='string'?v.slice(0,max):f;
export function validLaunchDate(value){if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(value))return false;const t=new Date(value);return Number.isFinite(t.getTime())&&t.toISOString()===value.replace('Z','.000Z');}
export function activePackageMode(settings,project){
 const maintenance=settings?.S106,coming=settings?.S107;if(maintenance?.enabled&&coming?.enabled)throw Error('Choose either maintenance or coming soon; disable the other mode first.');
 const id=maintenance?.enabled?'S106':coming?.enabled?'S107':null;if(!id)return null;
 const config=settings[id],selected=(project?.pages||[]).find(p=>p.id===config.pageId);if(!selected)throw Error('Select an existing page for '+(id==='S106'?'maintenance':'coming soon')+'.');
 if(id==='S107'&&config.countdown&&!validLaunchDate(config.launchAt))throw Error('Use a valid launch time in UTC, with seconds and Z.');
 return {id,config,selected};
}
export function projectForPackageMode(project,settings){
 const active=activePackageMode(settings,project);if(!active)return {project,settings,active:null};
 // Do not modify the editable model or lose its references. The original normalized
 // setting record stays intact; only the temporary projection receives noindex.
 // Standalone offline service worker would risk stale previously deployed content.
 const projected={...project,pages:[active.selected],activePageId:active.selected.id};
 const effective={...settings,S080:{index:false},S134:{enabled:false}};
 return {project:projected,settings:effective,active};
}
export const PACKAGE_MODE_RUNTIME=`(()=>{"use strict";const node=document.querySelector('[data-zs-launch-countdown]');if(!node)return;const value=node.querySelector('[data-zs-launch-remaining]'),end=Date.parse(node.dataset.zsLaunchCountdown);if(!value||!Number.isFinite(end))return;let timer;function update(){const seconds=Math.max(0,Math.ceil((end-Date.now())/1000));if(!seconds){value.textContent=node.dataset.zsLaunchComplete;clearInterval(timer);return}const days=Math.floor(seconds/86400),hours=Math.floor(seconds%86400/3600),minutes=Math.floor(seconds%3600/60),s=seconds%60;value.textContent=days+'d '+String(hours).padStart(2,'0')+'h '+String(minutes).padStart(2,'0')+'m '+String(s).padStart(2,'0')+'s';}update();if(end>Date.now())timer=setInterval(update,1000);window.addEventListener('pagehide',()=>clearInterval(timer),{once:true});})();`;
export function packageModeSettingsOutput(ctx){
 const active=ctx?.packageMode;if(!active)return {};const coming=active.id==='S107',q=active.config;const htmlAttrs={'data-zs-package-mode':coming?'coming-soon':'maintenance'};let before='',css='',script='';
 if(coming&&q.countdown){const date=q.launchAt;if(!validLaunchDate(date))throw Error('Invalid UTC launch time');before='<aside class="zs-launch-countdown" role="region" aria-label="Launch countdown" data-zs-launch-countdown="'+data(date)+'" data-zs-launch-complete="'+data(literal(q.complete,'Launch time reached'))+'"><strong>'+data(literal(q.label,'Launching soon'))+'</strong><span data-zs-launch-remaining aria-hidden="true"></span><time datetime="'+data(date)+'">'+data(date)+'</time></aside>';css='.zs-launch-countdown{padding:14px 16px;display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:center;background:#17212d;color:#fff;font:500 14px system-ui}.zs-launch-countdown time{font-size:12px;opacity:.8}.zs-launch-countdown [data-zs-launch-remaining]{font-variant-numeric:tabular-nums;font-size:18px}@media print{.zs-launch-countdown{background:white;color:black}}';script=PACKAGE_MODE_RUNTIME;}
 return {head:'',before,after:'',css,script,htmlAttrs,files:new Map()};
}