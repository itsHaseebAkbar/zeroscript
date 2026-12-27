// Local editable-backup transport. Never reconstruct the checksummed payload.
export const MAX_BACKUP_BYTES=8*1024*1024;
export function backupMetadata(raw){
 let value;try{value=JSON.parse(raw)}catch{throw Error('The selected file is not valid JSON.')}
 if(!value||value.format!=='zeroscript.project.backup'||value.version!==1||!value.source||typeof value.source.id!=='string'||!Number.isSafeInteger(value.source.revision)||value.source.revision<1||!Number.isSafeInteger(value.payloadBytes)||value.payloadBytes<1||typeof value.payloadSha256!=='string'||!/^[a-f0-9]{64}$/i.test(value.payloadSha256)||!value.payload||typeof value.payload!=='object'||Array.isArray(value.payload))throw Error('Choose a supported ZeroScript editable project backup.');
 return {id:value.source.id,revision:value.source.revision,relativeMediaReferences:Number(value.assetWarnings?.relativeMediaReferences)||0};
}
export async function inspectBackupFile(file,{validatePayload}={}){if(!file||file.size<1||file.size>MAX_BACKUP_BYTES)throw Error('Choose a backup file under 8 MiB.');const text=await file.text(),metadata=backupMetadata(text);if(validatePayload)await validatePayload(JSON.parse(text).payload);return metadata}
export function backupName(name,revision){const base=String(name||'project').toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,80)||'project';return base+'-r'+revision+'.zeroscript.json'}
export function downloadBackup(raw,name,doc=document,urls=URL){const blob=new Blob([raw],{type:'application/json;charset=utf-8'}),url=urls.createObjectURL(blob),a=doc.createElement('a');a.href=url;a.download=name;a.hidden=true;doc.body.append(a);a.click();a.remove();setTimeout(()=>urls.revokeObjectURL(url),30000)}