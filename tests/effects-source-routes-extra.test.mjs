import test from 'node:test';import assert from 'node:assert/strict';
import {EXTRA_EFFECT_SOURCE_ROUTES as R,EXTRA_EFFECT_SOURCE_HELD as H} from '../assets/effects-source-routes-extra.js';
import {EFFECT_PRESETS as E,BACKGROUND_PRESETS as B,EFFECT_SOURCE_ROUTES as prior,elementStyle,createElement,safeBackground} from '../assets/catalog.js';
import {getPresetSettings,resolveEffectPreset,resolveBackgroundPreset} from '../assets/effects-library.js';
import {stateCss} from '../assets/effects-state.js';
const preset=(r)=>(r.kind==='background'?B:E).find(p=>p.id===r.presetId);
const output=(p,s,r)=>r.kind==='background'?resolveBackgroundPreset(p,s):JSON.stringify({style:elementStyle(createElement((r.types||p.types||['shape'])[0],{style:resolveEffectPreset(p,s)})),state:stateCss(p,s,'.zs-p0-e1-content')});
test('31 distinct normalized exact source route candidates, existing engine not inflated',()=>{
 assert.equal(Object.keys(R).length,31);const seen=new Map();
 for(const [id,r]of Object.entries(R)){
  assert.ok(!prior[id]||prior[id].presetId===r.presetId,id);assert.ok(!H[id],id);
  const p=preset(r);assert.ok(p?.controls?.length,id+' has typed controls');const normalized=getPresetSettings(p,r.settings),defaults=getPresetSettings(p,{});
  for(const [key,val]of Object.entries(r.settings))assert.equal(normalized[key],val,id+' '+key+' normalized exactly');
  assert.notDeepEqual(normalized,defaults,id+' distinct from default');
  if(r.types)for(const type of r.types)assert.ok(!p.types||p.types.includes(type),id+' target '+type);
  const actual=output(p,normalized,r);assert.ok(actual,id);assert.notEqual(actual,output(p,defaults,r),id+' actual differs from default');
  for(const [otherId,other]of Object.entries(prior))if(otherId!==id&&other.presetId===r.presetId&&other.kind===r.kind){if(other.aliasOf===id)assert.deepEqual(getPresetSettings(p,other.settings),normalized,id+' explicit alias '+otherId);else assert.notDeepEqual(getPresetSettings(p,other.settings),normalized,id+' differs from '+otherId);}
  const key=r.presetId+'|'+actual;assert.ok(!seen.has(key),id+' actual duplicate '+seen.get(key));seen.set(key,id);
  if(r.kind==='background')assert.equal(safeBackground(actual,'invalid'),actual,id);
 }
});
test('representative genuine CSS effects and background patterns; duplicate or missing context held',()=>{
 assert.match(output(preset(R.E018),R.E018.settings,R.E018),/grayscale\(1\).*contrast\(2.25\)/);
 assert.match(output(preset(R.E070),R.E070.settings,R.E070),/12px 12px 0/);
 assert.match(output(preset(R.E074),R.E074.settings,R.E074),/:hover/);
 assert.match(output(preset(R.E101),R.E101.settings,R.E101),/blur\(12px\)/);
 assert.match(output(preset(R.E181),R.E181.settings,R.E181),/56px 56px.*14px 14px/);
 assert.match(output(preset(R.E188),R.E188.settings,R.E188),/repeating-radial-gradient/);
 assert.match(H.E330.reason,/duplicate/);assert.match(H.E428.reason,/duplicate/);assert.match(H.E163.reason,/no shimmer/);
});