import {rootSelection} from './root-multiselect-model.js';
export function eligibleRootGroup(project,pageId,ids,{breakpoint='',viewport}={}){
 const result=rootSelection(project,pageId,ids,{breakpoint});
 if(breakpoint)throw Error('Switch to Base for grouped editing.');
 if(viewport!==undefined&&viewport!==result.page.width)throw Error('Group editing requires the authored Base page width.');
 if(result.selected.some(e=>e.containerVariant?.id==='aspect'))throw Error('Aspect-ratio roots must be edited individually.');
 return result;
}
export function selectedRootGroup(state,page){
 const g=state.group;if(!g||!page||g.projectId!==state.project?.id||g.pageId!==page.id||state.breakpoint||state.viewport!==page.width||g.ids.length<2||!g.ids.includes(state.selected)||g.ids.some(id=>!page.elements.some(e=>e.id===id)))return [];
 return g.ids;
}
export function toggleRootGroup(state,page,id){
 const existing=selectedRootGroup(state,page),prior=existing.length?existing:state.selected?[state.selected]:[];
 if(prior.includes(id)){const ids=prior.filter(x=>x!==id);return ids;}
 const ids=[...prior,id];eligibleRootGroup(state.project,page.id,ids,{breakpoint:state.breakpoint,viewport:state.viewport});return ids;
}
export function setRootGroup(state,page,ids){
 state.selected=ids.at(-1)||null;state.group=ids.length>1?{projectId:state.project.id,pageId:page.id,ids:[...ids]}:null;
}
export function groupMovePreview(selection,dx,dy){
 const {bounds:b,page:p}=selection;if(!Number.isFinite(dx)||!Number.isFinite(dy)||b.left< -1e-7||b.top< -1e-7||b.right>p.width+1e-7||b.bottom>p.height+1e-7)throw Error('Bring selected root boxes inside the Base canvas first.');
 return{x:Math.min(p.width-b.right,Math.max(-b.left,dx)),y:Math.min(p.height-b.bottom,Math.max(-b.top,dy))};
}
