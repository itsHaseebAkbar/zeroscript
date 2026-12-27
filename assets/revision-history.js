import {MAX_BACKUP_BYTES,backupMetadata} from './project-backup.js';
const positive=n=>Number.isSafeInteger(n)&&n>0;
export function validateRevisionHistory(value,id){
 if(!value||value.ok!==true||value.id!==id||!positive(value.currentRevision)||!Array.isArray(value.revisions)||value.revisions.length<1||value.revisions.length>30)throw Error('Invalid revision history response.');
 let last=Infinity;
 for(const row of value.revisions){
  if(!positive(row.revision)||row.revision>=last||!positive(row.payloadBytes)||row.payloadBytes>MAX_BACKUP_BYTES||typeof row.createdAt!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?Z$/.test(row.createdAt)||row.current!==(row.revision===value.currentRevision))throw Error('Invalid retained revision.');
  last=row.revision;
 }
 if(value.revisions[0].revision!==value.currentRevision)throw Error('Current revision is not present. Reload and try again.');
 return value.revisions;
}
export async function inspectRevisionBackup(raw,id,revision,digest=bytes=>crypto.subtle.digest('SHA-256',bytes)){
 if(typeof raw!=='string'||new Blob([raw]).size>MAX_BACKUP_BYTES)throw Error('Historical backup exceeds the supported size.');
 const meta=backupMetadata(raw),marker=',"payload":',at=raw.indexOf(marker);
 if(meta.id!==id||meta.revision!==revision||at<2||at>4096||!raw.endsWith('}'))throw Error('Historical backup identity or encoding differs.');
 const header=JSON.parse(raw.slice(0,at)+'}'),bytes=new TextEncoder().encode(raw.slice(at+marker.length,-1));
 const hash=Array.from(new Uint8Array(await digest(bytes)),x=>x.toString(16).padStart(2,'0')).join('');
 if(bytes.byteLength!==header.payloadBytes||hash!==header.payloadSha256)throw Error('Historical backup checksum differs.');
 return meta;
}
export function chooseRevision(doc,rows,name){
 return new Promise((resolve,reject)=>{
  const make=(tag,text)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
  const dialog=make('dialog');dialog.className='zs-revision-dialog';dialog.setAttribute('aria-labelledby','zs-revision-heading');
  const heading=make('h2','Revision history');heading.id='zs-revision-heading';dialog.append(heading,make('p',name+' · Last '+rows.length+' retained committed saves. Uncommitted changes are not snapshots.'));
  const label=make('label','Choose a committed revision (local time)');label.htmlFor='zs-revision-select';const select=make('select');select.id='zs-revision-select';
  for(const row of rows){const date=new Date(row.createdAt);const stamp=Number.isNaN(date.getTime())?row.createdAt:date.toLocaleString();const option=make('option','Revision '+row.revision+(row.current?' (current)':'')+' · '+stamp+' · '+Math.ceil(row.payloadBytes/1024)+' KiB');option.value=String(row.revision);select.append(option);}
  const compareLabel=make('label','Compare against committed revision');compareLabel.htmlFor='zs-revision-compare-select';const compareSelect=make('select');compareSelect.id='zs-revision-compare-select';for(const row of rows){const o=make('option','Revision '+row.revision+(row.current?' (current)':''));o.value=String(row.revision);compareSelect.append(o);}if(rows.length>1)compareSelect.value=String(rows[1].revision);const note=make('p','Restoring opens a new editable project at revision 1. The original project and its history remain untouched.');
  const actions=make('div');actions.className='zs-revision-actions';let choice=null;
  for(const [text,action,id] of [['Close',null,'zs-revision-close'],['Download backup','download','zs-revision-download'],['Restore as new project','restore','zs-revision-restore']]){
   const button=make('button',text);button.id=id;button.className='tool-button';button.type='button';button.addEventListener('click',()=>{const revision=Number(select.value);choice=action&&rows.some(r=>r.revision===revision)?{action,revision}:null;dialog.close();});actions.append(button);
  }
  const compareButton=make('button','Compare revisions');compareButton.id='zs-revision-compare';compareButton.className='tool-button';compareButton.type='button';const update=()=>{compareButton.disabled=rows.length<2||select.value===compareSelect.value;};select.addEventListener('change',update);compareSelect.addEventListener('change',update);compareButton.onclick=()=>{const revision=Number(select.value),compareRevision=Number(compareSelect.value);if(revision!==compareRevision&&rows.some(r=>r.revision===revision)&&rows.some(r=>r.revision===compareRevision)){choice={action:'compare',revision,compareRevision};dialog.close();}};actions.append(compareButton);update();dialog.append(label,select,compareLabel,compareSelect,note,actions);dialog.addEventListener('close',()=>{dialog.remove();resolve(choice);},{once:true});doc.body.append(dialog);
  try{dialog.showModal();select.focus()}catch(error){dialog.remove();reject(error)}
 });
}
