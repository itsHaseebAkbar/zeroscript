import {authoredMediaSlots,validateWidgetContent,safeUrl} from './catalog.js';
import {inspectEmbeddedImage,verifyEmbeddedImageData,assertProjectSlotBudget} from './embedded-media-slot.js';
import {inspectEmbeddedVideo,verifyEmbeddedVideoData} from './embedded-video-slot.js';
export function mediaSlotsFor(type){
 if(type==='image'||type==='figure')return [{key:'src',video:false}];
 if(type==='video')return [{key:'src',video:true},{key:'poster',video:false}];
 return authoredMediaSlots(type);
}
export function assetReferences(project){
 const refs=[],add=(node,scope,owner,extra={})=>{for(const slot of mediaSlotsFor(node?.type)){const value=node.content?.[slot.key];if(typeof value==='string'&&value)refs.push({scope,owner,nodeId:node.id,layer:node.name||node.type,key:slot.key,video:!!slot.video,value,...extra});}};
 for(const page of project.pages||[])for(const node of page.elements||[])add(node,'page',page.name||page.id,{pageId:page.id});
 const defs=new Map((project.componentDefinitions||[]).map(d=>[d.id,d]));
 for(const d of defs.values())for(const node of d.nodes||[])add(node,'definition',d.name||d.id,{definitionId:d.id});
 for(const i of project.componentInstances||[]){const d=defs.get(i.componentId);for(const [id,patch]of Object.entries(i.overrides||{})){const node=d?.nodes?.find(n=>n.id===id);if(node&&patch?.content)add({...node,content:patch.content},'override',d.name||d.id,{instanceId:i.id,pageId:i.pageId});}}
 for(const [id,label]of [['S032','Custom cursor'],['S037','Site favicon'],['S038','Apple touch icon']]){const value=project.settings?.[id]?.png;if(typeof value==='string'&&value)refs.push({scope:'setting',owner:label,nodeId:id,layer:id,key:'png',video:false,value});}
 return refs;
}
const digestBytes=bytes=>crypto.subtle.digest('SHA-256',bytes);
const hex=bytes=>Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
export async function scanProjectAssets(project,{digest=digestBytes}={}){
 assertProjectSlotBudget(project);const refs=assetReferences(project),byData=new Map(),entries=[],byHash=new Map();let skippedRelative=0,skippedInvalid=0;
 for(const ref of refs){if(!ref.value.startsWith('data:')){skippedRelative++;continue;}const key=String(ref.video)+':'+ref.value;let entry=byData.get(key);
  if(entry===null){skippedInvalid++;continue;}
  if(!entry){let checked;try{checked=ref.video?inspectEmbeddedVideo(ref.value):inspectEmbeddedImage(ref.value);}catch{byData.set(key,null);skippedInvalid++;continue;}
   const sha=hex(await digest(checked.bytes));if(!/^[a-f0-9]{64}$/.test(sha))throw Error('Invalid local SHA-256 result.');
   const hashKey=checked.mime+':'+sha;entry=byHash.get(hashKey);
   if(entry&&entry.data!==ref.value)throw Error('Asset digest collision or noncanonical media encoding.');
   if(!entry){entry={id:hashKey,sha,mime:checked.mime,bytes:checked.bytes.length,width:checked.width||null,height:checked.height||null,video:ref.video,data:ref.value,refs:[]};entries.push(entry);byHash.set(hashKey,entry);}
   byData.set(key,entry);
  }
  const {value,...label}=ref;entry.refs.push(label);
 }
 return {entries,referenceCount:refs.length,skippedRelative,skippedInvalid,uniqueBytes:entries.reduce((n,e)=>n+e.bytes,0)};
}
export function captureAssetTarget(project,pageId,nodeId,key){
 const page=project?.pages?.find(p=>p.id===pageId),node=page?.elements?.find(e=>e.id===nodeId),slot=mediaSlotsFor(node?.type).find(s=>s.key===key);
 if(!page||!node||!slot||project.componentInstances?.some(i=>i.pageId===pageId&&Object.values(i.nodeMap||{}).includes(nodeId)))throw Error('Choose an editable, unlinked media slot.');
 return {projectId:project.id,pageId,nodeId,type:node.type,key,video:!!slot.video,previous:node.content?.[key]||''};
}
export function stageAssetReuse(project,target,asset){
 const now=captureAssetTarget(project,target.pageId,target.nodeId,target.key);
 if(now.projectId!==target.projectId||now.type!==target.type||now.video!==target.video||now.previous!==target.previous)throw Error('Media target changed. Open the asset library again.');
 if(!asset||asset.video!==target.video||!assetReferences(project).some(r=>r.video===target.video&&r.value===asset.data))throw Error('Asset is no longer referenced by this project or has the wrong media type.');
 if(target.video)inspectEmbeddedVideo(asset.data);else inspectEmbeddedImage(asset.data);
 if(!safeUrl(asset.data,{media:true,video:target.video}))throw Error('Media is incompatible with the selected slot.');
 const next=JSON.parse(JSON.stringify(project)),node=next.pages.find(p=>p.id===target.pageId).elements.find(e=>e.id===target.nodeId);node.content={...node.content,[target.key]:asset.data};validateWidgetContent(node,{project:next});assertProjectSlotBudget(next);return next;
}
export async function verifyReusableAsset(asset){return asset.video?verifyEmbeddedVideoData(asset.data):verifyEmbeddedImageData(asset.data);}
export function assetReferenceLabel(r){return (r.scope==='page'?'Page ':r.scope==='definition'?'Component snapshot ':r.scope==='override'?'Component override ':'Setting ')+r.owner+' / '+r.layer+' / '+r.key;}
export function chooseProjectAsset(doc,index,{video=null,targetName=''}={}){
 return new Promise((resolve,reject)=>{
  const make=(t,v)=>{const n=doc.createElement(t);if(v!==undefined)n.textContent=v;return n;};
  const dialog=make('dialog');dialog.className='zs-asset-library';dialog.setAttribute('aria-labelledby','zs-asset-library-title');const heading=make('h2',video===null?'Project assets':'Reuse project asset');heading.id='zs-asset-library-title';
  const scope=make('p',index.entries.length+' unique embedded assets · '+index.referenceCount+' stored slot references · '+Math.ceil(index.uniqueBytes/1024)+' KiB unique bytes. '+index.skippedRelative+' relative paths and '+index.skippedInvalid+' invalid or unsupported references excluded. No remote files or global delete; remove references in their own fields.');
  const search=make('input');search.type='search';search.id='zs-asset-search';search.placeholder='Search type, hash, page, layer or component';search.setAttribute('aria-label','Search embedded assets');const count=make('output');count.setAttribute('role','status');const list=make('div');list.className='zs-asset-list';const actions=make('div');actions.className='zs-asset-actions';const prev=make('button','Previous'),next=make('button','Next'),close=make('button','Close');for(const b of [prev,next,close]){b.type='button';b.className='tool-button';actions.append(b);}prev.id='zs-asset-prev';next.id='zs-asset-next';close.id='zs-asset-close';
  let page=0,chosen=null,preview=null;const limit=10;
  const render=()=>{if(preview){preview.remove();preview=null;}const term=search.value.trim().toLowerCase(),matches=index.entries.filter(e=>(video===null||e.video===video)&&(!term||[e.mime,e.sha,...e.refs.map(assetReferenceLabel)].join(' ').toLowerCase().includes(term)));const pages=Math.max(1,Math.ceil(matches.length/limit));page=Math.min(page,pages-1);list.replaceChildren();count.textContent=matches.length+' compatible/matching assets · Page '+(page+1)+' / '+pages;prev.disabled=page===0;next.disabled=page>=pages-1;
   for(const e of matches.slice(page*limit,(page+1)*limit)){const item=make('article');item.className='zs-asset-item';const label=e.mime+' · '+Math.ceil(e.bytes/1024)+' KiB'+(e.width?' · '+e.width+' × '+e.height:'');item.append(make('strong',label),make('code',e.sha),make('small',e.refs.length+' stored reference(s)'));const refs=make('details');refs.append(make('summary','Reference locations'));const ul=make('ul');for(const r of e.refs)ul.append(make('li',assetReferenceLabel(r)));refs.append(ul);item.append(refs);
    if(!e.video){const show=make('button','Preview image');show.type='button';show.className='tool-button compact';show.onclick=()=>{if(preview)preview.remove();preview=make('img');preview.className='zs-asset-preview';preview.alt='Local embedded image preview';preview.src=e.data;item.append(preview);};item.append(show);}
    if(video!==null){const use=make('button','Use this '+(e.video?'video':'image'));use.className='tool-button';use.type='button';use.dataset.assetSha=e.sha;use.onclick=()=>{chosen=e;dialog.close()};item.append(use);}list.append(item);
   }if(!matches.length)list.append(make('p','No compatible embedded media. Choose a local file in its field first.'));
  };
  search.oninput=()=>{page=0;render()};prev.onclick=()=>{page--;render()};next.onclick=()=>{page++;render()};close.onclick=()=>dialog.close();dialog.append(heading,scope,make('p',targetName?'Target: '+targetName:'View existing media references. Reuse is available in compatible media fields.'),search,count,list,actions);dialog.addEventListener('close',()=>{dialog.remove();resolve(chosen)},{once:true});doc.body.append(dialog);try{render();dialog.showModal();search.focus();}catch(error){dialog.remove();reject(error);}
 });
}
