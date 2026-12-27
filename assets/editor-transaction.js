/* Synchronous model/render transaction. The caller owns actual persistence
 * scheduling. Never advance history/dirty state if projection fails. */
const clone=v=>structuredClone(v);
export function runEditorTransaction(state,{mutate,validate=()=>{},render=()=>{},mark=()=>{},restoreSchedule=()=>{},notify=()=>{},message='Changed'}={}){
 if(!state?.project||state.drag||typeof mutate!=='function')return false;
 const checkpoint={project:clone(state.project),selected:state.selected,group:state.group?clone(state.group):null,viewport:state.viewport,breakpoint:state.breakpoint,zoom:state.zoom,fitZoom:state.fitZoom,dirty:state.dirty,epoch:state.epoch,undo:state.history.undoStack.slice(),redo:state.history.redoStack.slice()};
 let touchedDirty=false;
 try{mutate();validate(state.project,checkpoint.project);const changed=JSON.stringify(checkpoint.project)!==JSON.stringify(state.project);if(!changed){state.group=checkpoint.group;state.selected=checkpoint.selected;return false;}
  render();if(!state.history.push(checkpoint.project,state.project))throw Error('History did not commit the changed model.');touchedDirty=true;mark();notify(message);return true;
 }catch(error){state.project=checkpoint.project;state.selected=checkpoint.selected;state.group=checkpoint.group;state.viewport=checkpoint.viewport;state.breakpoint=checkpoint.breakpoint;state.zoom=checkpoint.zoom;state.fitZoom=checkpoint.fitZoom;state.dirty=checkpoint.dirty;state.epoch=checkpoint.epoch;state.history.undoStack=checkpoint.undo;state.history.redoStack=checkpoint.redo;if(touchedDirty)try{restoreSchedule(checkpoint)}catch{}try{render()}catch{}notify(error?.message||'Edit could not be applied.');return false;}
}