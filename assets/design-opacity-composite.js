/* Editor-only compositing. Actual authored child nodes remain in their original
 * child host; a single CSS opacity group wraps surface + host only when needed.
 * Selection chrome is outside that group, not part of visitor content. */
export function designOwnOpacity(element){const v=element?.style?.opacity??1,n=Number(v);return Number.isFinite(n)?Math.max(0,Math.min(1,n)):1;}
export function compositeContainerVisual(doc,owner,surface,host,opacity){if(opacity>=1)return null;const visual=doc.createElement('div');visual.className='zs-design-composite';visual.style.opacity=String(opacity);surface.style.opacity='1';owner.append(visual);visual.append(surface,host);return visual;}
export function designChildHost(owner){return owner?.querySelector(':scope > .zs-container-children, :scope > .zs-design-composite > .zs-container-children')||null;}
export function hasTranslucentContainerAncestor(page,id){const map=new Map((page?.elements||[]).map(e=>[e.id,e])),seen=new Set();let e=map.get(id);while(e?.parentId&&!seen.has(e.parentId)){seen.add(e.parentId);e=map.get(e.parentId);if(e?.type==='container'&&designOwnOpacity(e)<1)return true;}return false;}
export function designSelectionOverlayBox(rect,boardRect,zoom,width,height,angle=0){if(![rect?.left,rect?.top,rect?.width,rect?.height,boardRect?.left,boardRect?.top,zoom,width,height,angle].every(Number.isFinite)||zoom<=0||width<=0||height<=0||rect.width<=0||rect.height<=0)return null;return {left:(rect.left+rect.width/2-boardRect.left)/zoom-width/2,top:(rect.top+rect.height/2-boardRect.top)/zoom-height/2,width,height,angle};}
