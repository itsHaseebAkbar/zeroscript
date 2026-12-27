/* Isolated editor helper. No automatic apply or arbitrary code execution.
 * Consumer owns selected project/history/save and custom-code draft review. */
import {createElementCodeDraft,applyElementCodeDraft} from './element-code-bridge.js';
export function createElementCodePanel({document:doc,getProject,getPageId,getSelectedId,commit,onCustomDraft,onError=()=>{}}){
 if(!doc?.createElement||![getProject,getPageId,getSelectedId,commit].every(x=>typeof x==='function'))throw Error('Code panel requires editor callbacks.');
 const element=doc.createElement('section');element.className='zs-inspector-section zs-element-code-panel';element.setAttribute('aria-label','Selected element code');
 const heading=doc.createElement('h3');heading.textContent='HTML / CSS';element.append(heading);
 const field=label=>{const l=doc.createElement('label');l.className='zs-field';const title=doc.createElement('span');title.textContent=label;const input=doc.createElement('textarea');input.spellcheck=false;input.rows=10;l.append(title,input);element.append(l);return input};
 const html=field('HTML'),css=field('CSS'),buttons=doc.createElement('div');buttons.className='zs-inspector-actions';element.append(buttons);const status=doc.createElement('p');status.setAttribute('role','status');element.append(status);
 let draft=null,origin=null;
 const make=(label,handler)=>{const b=doc.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',handler);buttons.append(b);return b};
 const dirty=()=>!!draft&&(html.value!==draft.html||css.value!==draft.css);
 const reload=()=>{try{const project=getProject(),page=getPageId(),id=getSelectedId();draft=createElementCodeDraft(project,page,id);origin={projectId:project.id,page,id};html.value=draft.html;css.value=draft.css;status.textContent=draft.notices.join(' ');apply.disabled=false;html.disabled=css.disabled=false;custom.disabled=typeof onCustomDraft!=='function';return true}catch(error){draft=null;origin=null;html.value=css.value='';html.disabled=css.disabled=apply.disabled=custom.disabled=true;status.textContent=error.message;return false}};
 const load=make('Reload selection',reload),apply=make('Apply supported changes',()=>{if(!draft)return;const p=getProject();if(p.id!==origin.projectId||getPageId()!==origin.page||getSelectedId()!==origin.id){status.textContent='Selection changed. Keep the draft or reload the current layer.';return}
 const result=applyElementCodeDraft(p,origin.page,origin.id,{token:draft.token,html:html.value,css:css.value});if(!result.ok){status.textContent=result.diagnostics.map(x=>x.message).join(' ');onError(result.diagnostics);return}if(!dirty()){status.textContent='No changes.';return}try{commit(result.project,{label:'Edit selected element HTML/CSS',selectedId:origin.id});reload()}catch(error){status.textContent='Draft retained: '+String(error.message||error);onError(error)}});
 const custom=make('Keep as custom-code draft',()=>{if(!draft||typeof onCustomDraft!=='function')return;onCustomDraft({html:html.value,css:css.value,origin: {...origin},reviewRequired:true});status.textContent='Source retained for separate review. Nothing has been applied or executed.'});
 const refresh=()=>{if(dirty()){status.textContent='Unsaved code draft retained. Apply changes or reload selection manually.';return false}return reload()};
 reload();return {element,refresh,reload,hasUnsavedDraft:dirty};
}
