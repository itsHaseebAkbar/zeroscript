/* Ephemeral focus mode changes only the editor shell presentation. Dock
 * controller preferences remain untouched, including hidden panels and widths. */
export function createZenController({document,window,shell,button,exitButton,projectLabel,onChange=()=>{},canToggle=()=>true}){
 let active=false,origin=null,generation=0;
 const snapshotFocus=()=>{const node=document.activeElement;if(!node)return null;return {node,id:node.id||null,layerId:node.dataset?.id||null,layer:node.classList?.contains('zs-layer')||false};};
 const focusable=node=>!!node&&node.isConnected!==false&&!node.hidden&&!node.disabled&&(!node.getClientRects||node.getClientRects().length>0);
 const restoreFocus=()=>{let node=origin?.node;if(!focusable(node)&&origin?.id)node=document.getElementById(origin.id);if(!focusable(node)&&origin?.layer&&origin.layerId)node=Array.from(shell.querySelectorAll('.zs-layer[data-id]')).find(n=>n.dataset.id===origin.layerId);if(!focusable(node))node=button;node?.focus({preventScroll:true});origin=null;};
 const paint=()=>{if(active)shell.dataset.zsZen='true';else delete shell.dataset.zsZen;button.setAttribute('aria-pressed',String(active));exitButton.hidden=!active;exitButton.setAttribute('aria-pressed',String(active));};
 const toggle=()=>{if(!canToggle())return false;if(!active)origin=snapshotFocus();active=!active;paint();const ticket=++generation;window.requestAnimationFrame(()=>{if(ticket!==generation)return;onChange(active);if(active)exitButton.focus({preventScroll:true});else restoreFocus();});return true;};
 button.addEventListener('click',toggle);exitButton.addEventListener('click',toggle);
 document.addEventListener('keydown',e=>{if(e.defaultPrevented||e.repeat||!(e.ctrlKey||e.metaKey)||!e.shiftKey||e.altKey||String(e.key).toLowerCase()!=='f'||e.target?.closest?.('input,textarea,select,[contenteditable=true]'))return;if(toggle()){e.preventDefault();e.stopPropagation();}});
 paint();
 return {active:()=>active,toggle,setProjectName:name=>{projectLabel.textContent=name?String(name):'No project';}};
}
