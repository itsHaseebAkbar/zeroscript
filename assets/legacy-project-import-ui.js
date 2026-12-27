/* Explicit review/new-project-only legacy migration panel. Browser-selected
 * file bytes only; no path traversal, implicit loading, source save or DB. */
import {migrateLegacyProject} from './legacy-project-import.js';
export async function readLegacySourceFile(file){if(!file||typeof file.arrayBuffer!=='function'||!Number.isInteger(file.size)||file.size<1||file.size>8*1024*1024)throw Error('Choose a legacy JSON file no larger than 8 MiB.');const data=new Uint8Array(await file.arrayBuffer());if(data.length!==file.size)throw Error('Selected source file changed while reading.');return data}
export async function readSelectedLegacyAssets(files){
 const map=new Map();let total=0,count=0;
 for(const file of Array.from(files||[])){
  if(!/\.(png|jpe?g|webp|gif)$/i.test(file.name||''))continue;
  if(++count>256||!Number.isInteger(file.size)||file.size<1||file.size>1400000||typeof file.arrayBuffer!=='function'||(total+=file.size)>6*1024*1024)throw Error('Selected image assets exceed migration bounds.');
  let path=file.webkitRelativePath||file.name;path=String(path).replace(/\\/g,'/');
  if(!/^(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_. -]+\.(?:png|jpe?g|webp|gif)$/i.test(path)||path.split('/').some(x=>x==='.'||x==='..'))throw Error('Unsafe selected asset path.');
  // Directory selection includes a chooser root. Remove only an explicit
  // leading project folder when it contains the registered Rust assets dir.
  if(/^([A-Za-z0-9_-]+\/)+assets\/[a-f0-9]{64}\.png$/.test(path))path=path.slice(path.lastIndexOf('/assets/')+1);
  if(map.has(path))throw Error('Duplicate selected asset path: '+path);
  const bytes=new Uint8Array(await file.arrayBuffer());if(bytes.length!==file.size)throw Error('Selected image changed while reading.');map.set(path,bytes);
 }
 return map;
}
export function createLegacyMigrationPanel({document:doc,onCreate,onError=()=>{},onReport}){
 if(!doc?.createElement||typeof onCreate!=='function')throw Error('Migration panel requires a new-project callback.');
 const element=doc.createElement('section');element.setAttribute('aria-label','Migrate legacy ZeroScript project');element.className='zs-inspector-section zs-legacy-migration';
 const title=doc.createElement('h3');title.textContent='Migrate old project';element.append(title);
 const field=(label,accept,multiple=false)=>{const l=doc.createElement('label');l.className='zs-field';const t=doc.createElement('span');t.textContent=label;const input=doc.createElement('input');input.type='file';input.accept=accept;input.multiple=multiple;l.append(t,input);element.append(l);return input};
 const source=field('Old project JSON','.json,application/json'),assets=field('Optional selected assets folder','image/png,image/jpeg,image/webp,image/gif',true);assets.setAttribute('webkitdirectory','');
 const status=doc.createElement('p');status.setAttribute('role','status');element.append(status);const details=doc.createElement('ul');element.append(details);
 const ackLabel=doc.createElement('label'),ack=doc.createElement('input');ack.type='checkbox';const ackText=doc.createElement('span');ackText.textContent='I reviewed the migration losses. Create a separate new project.';ackLabel.append(ack,ackText);element.append(ackLabel);
 const actions=doc.createElement('div');actions.className='zs-inspector-actions';element.append(actions);
 let plan=null,generation=0,busy=false;
 const button=(label,fn)=>{const b=doc.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',fn);actions.append(b);return b};
 const invalidate=()=>{generation++;plan=null;busy=false;ack.checked=false;ack.disabled=true;create.disabled=true;report.disabled=true;details.replaceChildren();status.textContent='Choose the source and review before creating a new project.';review.disabled=!source.files?.length};
 const review=button('Review migration',async()=>{if(busy||!source.files?.[0])return;const ticket=++generation;busy=true;review.disabled=true;create.disabled=true;ack.disabled=true;ack.checked=false;report.disabled=true;plan=null;details.replaceChildren();status.textContent='Reading selected local source...';try{const bytes=await readLegacySourceFile(source.files[0]),assetFiles=await readSelectedLegacyAssets(assets.files);const result=await migrateLegacyProject({source:bytes,assetFiles});if(ticket!==generation)return;plan=result;const r=result.report;status.textContent=result.project.pages.length+' pages, '+Object.keys(r.nodeMappings).length+' editable layers, '+r.assets.length+' verified images; '+r.losses.length+' migration notices.';for(const item of r.losses){const li=doc.createElement('li');li.textContent=item.oldId+': '+item.detail+(item.affectedIds?.length>1?' (All affected layers: '+item.affectedIds.join(', ')+')':'');details.append(li)}ack.disabled=false;report.disabled=typeof onReport!=='function';}catch(error){if(ticket===generation){status.textContent=error.message;onError(error)}}finally{if(ticket===generation){busy=false;review.disabled=false}}});
 const report=button('Full report',()=>{if(plan&&typeof onReport==='function')onReport(plan.report)});
 const create=button('Create new migrated project',async()=>{if(!plan||!ack.checked||busy)return;const ticket=++generation;busy=true;create.disabled=true;review.disabled=true;source.disabled=assets.disabled=true;try{await onCreate(plan.project,{report:plan.report,newProjectOnly:true});if(ticket===generation){status.textContent='New migrated project created. Source file was not changed.';plan=null;ack.checked=false;ack.disabled=true;report.disabled=true;}}catch(error){status.textContent=error.message;onError(error)}finally{if(ticket===generation){busy=false;source.disabled=assets.disabled=false;review.disabled=false;create.disabled=!plan||!ack.checked}}});
 source.addEventListener('change',invalidate);assets.addEventListener('change',invalidate);ack.addEventListener('change',()=>{create.disabled=!plan||!ack.checked||busy});invalidate();
 return{element,reset:invalidate};
}


