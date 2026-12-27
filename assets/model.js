/* Local, framework-free project model and reversible editor transactions. */
export const uid=()=>globalThis.crypto?.randomUUID?.()||'zs-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
export const clone=v=>JSON.parse(JSON.stringify(v));
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const finite=(v,fallback=0)=>Number.isFinite(Number(v))?Number(v):fallback;
// Width-fit preserves vertical scrolling on long authored pages and never enlarges content.
export function fitWidthScale(availableWidth,horizontalPadding,boardWidth,breathing=8){const w=finite(boardWidth,0),available=finite(availableWidth,0);if(w<=0||available<=0)return 1;const room=Math.max(1,available-Math.max(0,finite(horizontalPadding,0))-Math.max(0,finite(breathing,8)));return clamp(Math.floor(room/w*100)/100,.1,1)}
export const slugify=s=>String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||'page';
export function newPage(name='Home',slug='index'){return {id:uid(),name,slug,width:1440,height:800,background:'#ffffff',elements:[]}}
export function newProject(name='Untitled website'){const p=newPage();return{schemaVersion:1,id:uid(),name,pages:[p],activePageId:p.id,breakpoints:[]}}
export const pageOf=p=>p?.pages?.find(x=>x.id===p.activePageId)||p?.pages?.[0]||null;
export const elementOf=(page,id)=>page?.elements?.find(e=>e.id===id)||null;
export const childrenOf=(page,id=null)=>(page?.elements||[]).filter(e=>(e.parentId||null)===id).sort((a,b)=>(a.z||0)-(b.z||0));
export function descendants(page,id){const out=[];const go=k=>{for(const c of childrenOf(page,k)){out.push(c.id);go(c.id)}};go(id);return out}
export function uniqueSlug(page,project){let s=slugify(page.name),base=s,i=2;while(project.pages.some(p=>p.id!==page.id&&p.slug===s))s=base+'-'+i++;return s}
export function sanitizeGeometry(e){for(const k of ['x','y'])e[k]=clamp(finite(e[k]),-100000,100000);for(const k of ['w','h'])e[k]=clamp(finite(e[k],100),1,100000);e.z=clamp(Math.round(finite(e.z)),0,100000);e.rotation=clamp(finite(e.rotation),-3600,3600);return e}
export function absolutePosition(page,id){let x=0,y=0,e=elementOf(page,id),seen=new Set;while(e&&!seen.has(e.id)){seen.add(e.id);x+=e.x||0;y+=e.y||0;e=elementOf(page,e.parentId)}return{x,y}}
export function reparent(page,id,parentId){const e=elementOf(page,id);if(!e||parentId===id||descendants(page,id).includes(parentId))return false;const parent=parentId?elementOf(page,parentId):null;if(parentId&&(!parent||parent.type!=='container'))return false;const a=absolutePosition(page,id),b=parent?absolutePosition(page,parent.id):{x:0,y:0};e.parentId=parent?.id||null;e.x=a.x-b.x;e.y=a.y-b.y;e.z=childrenOf(page,e.parentId).filter(x=>x.id!==id).length;sanitizeGeometry(e);return true}
export function duplicateTree(page,id,dx=24,dy=24){const root=elementOf(page,id);if(!root)return null;const oldIds=[id,...descendants(page,id)],map=new Map(oldIds.map(i=>[i,uid()]));for(const i of oldIds){const c=clone(elementOf(page,i));c.id=map.get(i);if(i===id){c.name=(c.name||c.type)+' copy';c.x+=dx;c.y+=dy;c.z=Math.max(0,...childrenOf(page,c.parentId||null).map(e=>e.z||0))+1}else c.parentId=map.get(c.parentId);page.elements.push(sanitizeGeometry(c))}return map.get(id)}
export function deleteTree(page,id){const ids=new Set([id,...descendants(page,id)]);page.elements=page.elements.filter(e=>!ids.has(e.id))}
export function reorder(page,id,how){const e=elementOf(page,id);if(!e)return;const arr=childrenOf(page,e.parentId||null),i=arr.indexOf(e);if(i<0)return;arr.splice(i,1);const at=how==='front'?arr.length:how==='back'?0:how==='forward'?Math.min(arr.length,i+1):Math.max(0,i-1);arr.splice(at,0,e);arr.forEach((x,z)=>x.z=z)}
export function anchored(e,parentWidth,authoredWidth){const d=parentWidth-authoredWidth,g={x:e.x,y:e.y,w:e.w,h:e.h};if(e.anchor==='right')g.x+=d;else if(e.anchor==='center')g.x+=d/2;else if(e.anchor==='stretch')g.w=Math.max(1,g.w+d);return g}
export function growPage(page){const nodes=childrenOf(page);const need=Math.max(800,...nodes.map(e=>e.y+e.h+60));if(need>page.height)page.height=Math.min(100000,Math.ceil(need));}
export class History{
 constructor(limit=50){this.limit=limit;this.undoStack=[];this.redoStack=[]}
 clear(){this.undoStack=[];this.redoStack=[]}
 push(before,after){if(JSON.stringify(before)===JSON.stringify(after))return false;this.undoStack.push(clone(before));if(this.undoStack.length>this.limit)this.undoStack.shift();this.redoStack=[];return true}
 undo(now){if(!this.undoStack.length)return null;this.redoStack.push(clone(now));return this.undoStack.pop()}
 redo(now){if(!this.redoStack.length)return null;this.undoStack.push(clone(now));return this.redoStack.pop()}
}

// Reparent to a real target while preserving the current viewport-relative visual box.
// x/y are target-local rendered coordinates; anchor values are converted back to authored coordinates.
export function canReparent(page,id,parentId){const e=elementOf(page,id);if(!e)return false;if(!parentId)return true;const parent=elementOf(page,parentId);return !!parent&&parent.type==='container'&&parent.id!==id&&!descendants(page,id).includes(parentId)}
export function reparentAt(page,id,parentId,box){if(!canReparent(page,id,parentId))return false;const e=elementOf(page,id),parent=elementOf(page,parentId),beforeParent=e.parentId||null,nextParent=parent?.id||null,flow=parent&&['stack','grid'].includes(parent.layout);const delta=finite(box.parentWidth,parent?.w||page.width)-finite(box.authoredWidth,parent?.w||page.width);let x=finite(box.x),w=Math.max(1,finite(box.w,e.w));if(!flow){if(e.anchor==='right')x-=delta;else if(e.anchor==='center')x-=delta/2;else if(e.anchor==='stretch')w=Math.max(1,w-delta);e.w=w;e.h=Math.max(1,finite(box.h,e.h))}e.x=x;e.y=finite(box.y);if(beforeParent!==nextParent)e.rotation=rotationAfterReparent(page,e,nextParent);e.parentId=nextParent;if(beforeParent!==nextParent)e.z=Math.max(0,...childrenOf(page,nextParent).filter(n=>n.id!==id).map(n=>n.z||0))+1;sanitizeGeometry(e);return true}
export function reorderBefore(page,id,beforeId=null){const e=elementOf(page,id);if(!e)return false;const siblings=childrenOf(page,e.parentId||null).filter(n=>n.id!==id);let i=beforeId?siblings.findIndex(n=>n.id===beforeId):-1;if(i<0)i=siblings.length;siblings.splice(i,0,e);siblings.forEach((n,z)=>n.z=z);return true}
export function inverseRotateDelta(x,y,degrees=0){const a=finite(degrees)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return{x:x*c+y*s,y:-x*s+y*c}}
export function angleDelta(next,previous){return ((next-previous+540)%360+360)%360-180}
export function snappedRotation(value,snap=false){const a=finite(value);return snap?Math.round(a/15)*15:Math.round(a*10)/10}

export function worldRotation(page,id){let value=0,e=elementOf(page,id);const seen=new Set;while(e&&!seen.has(e.id)){seen.add(e.id);value+=finite(e.rotation);e=elementOf(page,e.parentId)}return value}
function rotationAfterReparent(page,e,parentId){const angle=finite(e.rotation)+worldRotation(page,e.parentId)-worldRotation(page,parentId);return Math.abs(angle)<=3600?angle:((angle%360)+360)%360}

// Hit order is browser paint order. Prefer the deepest valid target in the
// first painted container branch; never jump through to unrelated siblings.
export function chooseDropTarget(page,rankedIds,movingId=null,extraExcluded=null){
 const elements=new Map((page?.elements||[]).map(e=>[e.id,e]));
 const excluded=new Set([movingId,extraExcluded].filter(Boolean));
 const chainContains=(id,ancestors)=>{const seen=new Set;let e=elements.get(id);while(e&&!seen.has(e.id)){if(ancestors.has(e.id))return true;seen.add(e.id);e=elements.get(e.parentId)}return false};
 let best=null;const visited=new Set;
 for(const id of rankedIds){if(visited.has(id))continue;visited.add(id);const e=elements.get(id);if(e?.type!=='container'||chainContains(id,excluded))continue;if(!best||chainContains(id,new Set([best])))best=id;}
 return best;
}