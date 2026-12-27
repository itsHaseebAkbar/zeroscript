/* Preserve the authored appearance when a trusted catalogue effect is replaced or removed. */
const copy=v=>v===undefined?undefined:typeof structuredClone==='function'?structuredClone(v):JSON.parse(JSON.stringify(v));
export function replacePresetStyle(style={},previous={},previousBase=null,defaults={},next={}){
 const restored={...style};
 for(const [key,applied] of Object.entries(previous||{})){
  // An author edit made while the effect was active takes precedence over the old preset.
  if(!Object.hasOwn(restored,key)||!Object.is(restored[key],applied))continue;
  const stored=previousBase&&Object.hasOwn(previousBase,key)?previousBase[key]:null;
  if(stored&&typeof stored.present==='boolean'){
   if(stored.present)restored[key]=copy(stored.value);else delete restored[key];
  }else if(Object.hasOwn(defaults,key))restored[key]=copy(defaults[key]);else delete restored[key];
 }
 const base={};
 for(const key of Object.keys(next||{})){base[key]=Object.hasOwn(restored,key)?{present:true,value:copy(restored[key])}:{present:false};}
 return {style:{...restored,...next},base};
}