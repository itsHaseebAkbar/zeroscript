const stable=v=>v===undefined?'undefined':v===null||typeof v!=='object'?JSON.stringify(v):Array.isArray(v)?'['+v.map(stable).join(',')+']':'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+stable(v[k])).join(',')+'}';
const changed=(a,b)=>stable(a)!==stable(b);
const fields=(obj,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(obj||{},k)).map(k=>[k,obj[k]]));
const mapBy=(values,key)=>new Map(values.map(v=>[key(v),v]));
const diffSet=(a,b)=>({added:[...b.keys()].filter(k=>!a.has(k)).length,removed:[...a.keys()].filter(k=>!b.has(k)).length});
const layers=p=>mapBy((p.pages||[]).flatMap(pg=>(pg.elements||[]).map(v=>({pageId:pg.id,v}))),x=>x.v.id);
const geometry=['x','y','w','h','z','rotation','anchor','anchors','parentId','layout','layoutSpan','containerVariant','hidden','locked','responsive','overrides','responsiveOverrides'];
const content=['type','name','content'];
const style=['style','effect','effectSettings','effectSourceRef','motion','motionSettings','colorBindings','zTier','backgroundPreset','backgroundSettings'];
export function compareRevisionModels(before,after){
 if(!before||!after||before.id!==after.id||!Array.isArray(before.pages)||!Array.isArray(after.pages))throw Error('Compare two revisions from the same project.');
 const a=mapBy(before.pages,p=>p.id),b=mapBy(after.pages,p=>p.id),la=layers(before),lb=layers(after),pages=diffSet(a,b),nodes=diffSet(la,lb);let pageMetadata=0,geometryChanged=0,contentChanged=0,styleChanged=0,otherLayerChanged=0;
 for(const [id,p]of a){const q=b.get(id);if(q){const {elements:ae,...ar}=p,{elements:be,...br}=q;if(changed(ar,br))pageMetadata++;}}
 for(const [id,x]of la){const y=lb.get(id);if(!y)continue;const g=x.pageId!==y.pageId||changed(fields(x.v,geometry),fields(y.v,geometry)),c=changed(fields(x.v,content),fields(y.v,content)),s=changed(fields(x.v,style),fields(y.v,style));if(g)geometryChanged++;if(c)contentChanged++;if(s)styleChanged++;const known=new Set(['id',...geometry,...content,...style]);if(changed(Object.fromEntries(Object.entries(x.v).filter(([k])=>!known.has(k))),Object.fromEntries(Object.entries(y.v).filter(([k])=>!known.has(k)))))otherLayerChanged++;}
 const ak=before.settings||{},bk=after.settings||{},settingsChanged=[...new Set([...Object.keys(ak),...Object.keys(bk)])].filter(k=>changed(ak[k],bk[k])).length;
 const extra=p=>Object.fromEntries(Object.entries(p).filter(([key])=>!['pages','settings','id'].includes(key)));
 return {pagesAdded:pages.added,pagesRemoved:pages.removed,pageMetadataChanged:pageMetadata,layersAdded:nodes.added,layersRemoved:nodes.removed,geometryChanged,contentChanged,styleChanged,otherLayerChanged,settingsChanged,otherProjectMetadataChanged:changed(extra(before),extra(after))};
}
export function showRevisionComparison(doc,summary,from,to){
 return new Promise((resolve,reject)=>{const make=(t,v)=>{const n=doc.createElement(t);if(v!==undefined)n.textContent=v;return n;},d=make('dialog');d.className='zs-revision-dialog';d.setAttribute('aria-labelledby','zs-revision-comparison-heading');const h=make('h2','Revision comparison: '+from+' → '+to);h.id='zs-revision-comparison-heading';const list=make('dl');list.id='zs-revision-comparison-results';for(const [k,label]of [['pagesAdded','Pages added'],['pagesRemoved','Pages removed'],['pageMetadataChanged','Existing pages changed (metadata)'],['layersAdded','Layers added'],['layersRemoved','Layers removed'],['geometryChanged','Existing layers changed (geometry/structure/responsive)'],['contentChanged','Existing layers changed (name/type/content)'],['styleChanged','Existing layers changed (style/effect/motion)'],['otherLayerChanged','Existing layers changed (other fields)'],['settingsChanged','Website setting IDs changed'],['otherProjectMetadataChanged','Other project metadata changed']]){const dt=make('dt',label),dd=make('dd',typeof summary[k]==='boolean'?(summary[k]?'Yes':'No'):String(summary[k]));dd.dataset.revisionMetric=k;list.append(dt,dd);}
 const close=make('button','Close');close.id='zs-revision-comparison-close';close.className='tool-button';close.type='button';close.onclick=()=>d.close();d.append(h,make('p','Exact committed snapshots, compared by stable IDs. Counts may overlap when a layer changes multiple groups. Responsive overrides are counted with geometry/structure. No content values or textual changelog are displayed.'),list,close);d.addEventListener('close',()=>{d.remove();resolve()},{once:true});doc.body.append(d);try{d.showModal();close.focus()}catch(error){d.remove();reject(error);}
 });
}
