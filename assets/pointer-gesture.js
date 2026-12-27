// Pointer capture is an optimization; the stable document owns the gesture lifecycle.
// Lost capture (including stale/bubbled events) is not a pointer release or cancellation.
export function bindPointerGesture(doc,win,active,move,finish){
 const matches=e=>active()!==null&&e.pointerId===active();
 doc.addEventListener('pointermove',e=>{if(!matches(e))return;if(e.buttons===0){finish(e,true);return}move(e)},{capture:true});
 doc.addEventListener('pointerup',e=>{if(matches(e))finish(e,false)},{capture:true});
 doc.addEventListener('pointercancel',e=>{if(matches(e))finish(e,true)},{capture:true});
 win.addEventListener('blur',()=>{const pointerId=active();if(pointerId!==null)finish({pointerId},true)});
}