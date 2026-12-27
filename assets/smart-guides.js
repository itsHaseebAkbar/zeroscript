const KEY='zeroscript.snap.v1';
export const DEFAULT_SNAP_PREFERENCES=Object.freeze({enabled:true,step:8,tolerance:8,gridFallback:true});
export function normalizeSnapPreferences(value={}){const n=(v,min,max,f)=>Number.isInteger(v)&&v>=min&&v<=max?v:f;return {enabled:typeof value?.enabled==='boolean'?value.enabled:true,step:n(value?.step,1,64,8),tolerance:n(value?.tolerance,1,32,8),gridFallback:typeof value?.gridFallback==='boolean'?value.gridFallback:true};}
export function loadSnapPreferences(storage){try{return normalizeSnapPreferences(JSON.parse(storage?.getItem(KEY)||'{}'));}catch{return {...DEFAULT_SNAP_PREFERENCES}}}
export function saveSnapPreferences(storage,value){const prefs=normalizeSnapPreferences(value);try{storage?.setItem(KEY,JSON.stringify(prefs));}catch{}return prefs;}
export function snapTranslation({x,y,w,h,parent,siblings=[],zoom=1,preferences=DEFAULT_SNAP_PREFERENCES,bypass=false}){
 const prefs=normalizeSnapPreferences(preferences);if(bypass||!prefs.enabled)return{x,y,guides:{}};
 if(![x,y,w,h,parent?.w,parent?.h,zoom].every(Number.isFinite)||w<=0||h<=0||parent.w<=0||parent.h<=0||zoom<=0)throw Error('Invalid guide geometry.');
 const guides={},out={x,y};
 for(const axis of ['x','y']){
  const horizontal=axis==='x',initial=out[axis],length=horizontal?w:h,pLength=horizontal?parent.w:parent.h,edges=horizontal?['left','center','right']:['top','middle','bottom'];const offsets=[0,length/2,length],cand=[0,pLength/2,pLength].map((value,i)=>({value,edge:edges[i],name:parent.name||'Parent'}));
  for(const o of siblings){const start=horizontal?o.x:o.y,extent=horizontal?o.w:o.h;if(!Number.isFinite(start)||!Number.isFinite(extent)||extent<=0)continue;for(const [i,t]of [0,extent/2,extent].entries())cand.push({value:start+t,edge:edges[i],name:o.name||'Layer'});}
  const limit=prefs.tolerance/zoom;let best=null;for(let i=0;i<offsets.length;i++)for(const target of cand){const delta=target.value-(initial+offsets[i]),distance=Math.abs(delta);if(distance<=limit+1e-9&&(!best||distance<best.distance-1e-9))best={...target,offset:offsets[i],from:edges[i],delta,distance};}
  if(best){out[axis]=initial+best.delta;guides[axis]={coordinate:best.value,from:best.from,to:best.edge,target:best.name,delta:best.delta,kind:'magnetic'};}
  else if(prefs.gridFallback){out[axis]=Math.round(initial/prefs.step)*prefs.step;guides[axis]={coordinate:out[axis],delta:out[axis]-initial,step:prefs.step,kind:'grid'};}
 }
 return {...out,guides};
}
export function guideLabel(info){if(!info)return '';const delta=Math.round(info.delta*100)/100,signed=(delta>0?'+':'')+delta+' px';return info.kind==='grid'?'Grid '+info.step+' px · Δ '+signed:info.from+' → '+info.target+' '+info.to+' · Δ '+signed;}
export function showSnapOptions(doc,current){
 return new Promise((resolve,reject)=>{const make=(t,v)=>{const e=doc.createElement(t);if(v!==undefined)e.textContent=v;return e;};const d=make('dialog');d.className='zs-snap-dialog';d.setAttribute('aria-labelledby','zs-snap-heading');const title=make('h2','Smart guide preferences');title.id='zs-snap-heading';const inputs={};for(const [key,label,type,min,max]of [['enabled','Magnetic snapping','checkbox'],['step','Grid step (authored px)','number',1,64],['tolerance','Magnetic tolerance (screen CSS px)','number',1,32],['gridFallback','Round to grid when no magnetic guide is near','checkbox']]){const l=make('label',label),x=make('input');x.type=type;x.id='snap-pref-'+key;if(type==='checkbox')x.checked=!!current[key];else{x.min=String(min);x.max=String(max);x.step='1';x.value=String(current[key]);}l.append(x);d.append(l);inputs[key]=x;}
 d.prepend(title,make('p','Local editor preferences only. Applies to eligible axis-aligned left-anchored Base free placement, not group, resize, rotated, linked or breakpoint gestures. Hold Ctrl during a drag to bypass snapping. Δ is the authored correction to the proposed position.'));
 const out=make('p');out.setAttribute('role','status');const row=make('div');row.className='zs-snap-actions';const button=(id,label,fn)=>{const b=make('button',label);b.id=id;b.type='button';b.className='tool-button';b.onclick=fn;row.append(b);};
 let value=null;button('snap-options-reset','Reset defaults',()=>{for(const [key,x]of Object.entries(inputs))if(x.type==='checkbox')x.checked=DEFAULT_SNAP_PREFERENCES[key];else x.value=String(DEFAULT_SNAP_PREFERENCES[key]);out.textContent='Defaults loaded; choose Apply to save.'});
 button('snap-options-cancel','Cancel',()=>d.close());button('snap-options-apply','Apply',()=>{const a=Number(inputs.step.value),b=Number(inputs.tolerance.value);if(!/^\d+$/.test(inputs.step.value)||!/^\d+$/.test(inputs.tolerance.value)||!Number.isInteger(a)||a<1||a>64||!Number.isInteger(b)||b<1||b>32){out.textContent='Grid step 1–64 and tolerance 1–32 whole pixels required.';return;}value=normalizeSnapPreferences({enabled:inputs.enabled.checked,step:a,tolerance:b,gridFallback:inputs.gridFallback.checked});d.close();});d.append(out,row);d.addEventListener('close',()=>{d.remove();resolve(value)},{once:true});doc.body.append(d);try{d.showModal();inputs.enabled.focus()}catch(error){d.remove();reject(error);}
 });
}
