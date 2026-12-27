/* Integration-ready small component panel. Uses real immutable model
 * transactions; editor owns history, persisted save and selection. */
import {createComponentDefinition,insertComponentInstance,updateComponentDefinition,detachComponentInstance,deleteComponentDefinition,componentInstanceForLayer} from './components-model.js';
export function componentPanelState(project,pageId,selectedId,componentId){
 const page=project?.pages?.find(p=>p.id===pageId),selected=page?.elements?.find(n=>n.id===selectedId),definitions=project?.componentDefinitions||[],instances=project?.componentInstances||[],definition=definitions.find(d=>d.id===componentId)||definitions[0]||null;
 const linked=project&&selected?componentInstanceForLayer(project,pageId,selected.id):null;
 const masterPage=definition&&project.pages.find(p=>p.id===definition.sourcePageId),master=masterPage?.elements?.find(n=>n.id===definition.sourceRootId);
 return {page,selected,definitions,instances,definition,linked,canCreate:!!selected&&!linked,canInsert:!!page&&!!definition,canUpdate:!!master,canDetach:!!linked,canDelete:!!definition&&!instances.some(i=>i.componentId===definition.id)};
}
export function runComponentPanelAction(project,pageId,selectedId,componentId,action,options={}){
 const state=componentPanelState(project,pageId,selectedId,componentId);
 if(action==='create'&&state.canCreate){const r=createComponentDefinition(project,pageId,selectedId,options.name||state.selected.name);return{...r,selectedId,label:'Create component'}}
 if(action==='insert'&&state.canInsert){const place=options.placement||{x:40,y:40,z:Math.max(0,...state.page.elements.filter(n=>!n.parentId).map(n=>n.z||0))+1,parentId:null};const r=insertComponentInstance(project,state.definition.id,pageId,place);return{...r,componentId:state.definition.id,selectedId:r.rootId,label:'Insert component'}}
 if(action==='update'&&state.canUpdate)return{project:updateComponentDefinition(project,state.definition.id),componentId:state.definition.id,selectedId,label:'Update component instances'};
 if(action==='detach'&&state.canDetach)return{project:detachComponentInstance(project,state.linked.id),componentId:state.linked.componentId,selectedId,label:'Detach component instance'};
 if(action==='delete'&&state.canDelete)return{project:deleteComponentDefinition(project,state.definition.id),componentId:null,selectedId,label:'Delete component definition'};
 throw Error('Component action is unavailable for this selection.');
}
/* Mount under the editor's inspector/library DOM. Commit receives complete
 * immutable project and action label/selectedId/componentId metadata. */
export function createComponentPanel({document:doc,getProject,getPageId,getSelectedId,commit,onError=()=>{},getPlacement}){
 if(!doc?.createElement||![getProject,getPageId,getSelectedId,commit].every(x=>typeof x==='function'))throw Error('Component panel requires editor callbacks.');
 const root=doc.createElement('section');root.className='zs-inspector-section zs-components-panel';root.setAttribute('aria-label','Reusable components');
 const title=doc.createElement('h3');title.textContent='Components';root.append(title);
 const field=(name,type)=>{const label=doc.createElement('label');label.className='zs-field';const caption=doc.createElement('span');caption.textContent=name;const control=doc.createElement(type);label.append(caption,control);root.append(label);return control};
 const name=field('Component name','input');name.type='text';name.maxLength=100;name.placeholder='Name selected component';
 const select=field('Library','select');const actions=doc.createElement('div');actions.className='zs-inspector-actions';root.append(actions);
 const status=doc.createElement('p');status.setAttribute('role','status');root.append(status);
 const buttons=new Map,labels={create:'Create from selection',insert:'Insert',update:'Update instances',detach:'Detach instance',delete:'Delete definition'};let chosen=null;
 const refresh=()=>{
  const p=getProject(),pageId=getPageId(),selectedId=getSelectedId(),state=componentPanelState(p,pageId,selectedId,chosen);
  select.replaceChildren();if(!state.definitions.length){const empty=doc.createElement('option');empty.value='';empty.textContent='No components';select.append(empty)}else for(const definition of state.definitions){const option=doc.createElement('option');option.value=definition.id;option.textContent=definition.name;select.append(option)}
  chosen=state.definition?.id||null;select.value=chosen||'';select.disabled=!state.definitions.length;name.disabled=!state.canCreate;
  for(const [action,button] of buttons)button.disabled=!state['can'+action[0].toUpperCase()+action.slice(1)];
  status.textContent=state.linked?'Linked instance. Use detach for direct structural edits.':state.definition?state.instances.filter(i=>i.componentId===state.definition.id).length+' linked instances':state.selected?'Select Create to save this subtree.':'Select a layer to create a component.';
 };
 for(const [action,label] of Object.entries(labels)){const button=doc.createElement('button');button.type='button';button.textContent=label;button.dataset.componentAction=action;button.addEventListener('click',()=>{
  try{const result=runComponentPanelAction(getProject(),getPageId(),getSelectedId(),chosen,action,{name:name.value.trim(),placement:action==='insert'?getPlacement?.():undefined});chosen=result.componentId||null;commit(result.project,{label:result.label,selectedId:result.selectedId,componentId:chosen});if(action==='create')name.value='';refresh()}catch(error){status.textContent=error.message;onError(error)}
 });buttons.set(action,button);actions.append(button);}
 select.addEventListener('change',()=>{chosen=select.value||null;refresh()});refresh();
 return {element:root,refresh};
}
