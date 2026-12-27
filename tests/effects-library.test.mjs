import test from 'node:test';
import assert from 'node:assert/strict';
import {ADDITIONAL_EFFECT_PRESETS as effects,ADDITIONAL_BACKGROUND_PRESETS as backgrounds,getPresetSettings,resolveEffectPreset,resolveBackgroundPreset} from '../assets/effects-library.js';
import {elementStyle,safeBackground,createElement} from '../assets/catalog.js';
const keys={background:'background',borderColor:'border-color',borderWidth:'border-width',borderRadius:'border-radius',boxShadow:'box-shadow',textShadow:'text-shadow',backdropFilter:'backdrop-filter',filter:'filter',color:'color',overflow:'overflow'};
const variant=control=>control.type==='color'?(control.default.toLowerCase()==='#e90017'?'#102030':'#e90017'):(control.default===control.max?control.min:control.max);
const cssValue=(k,v)=>typeof v==='number'&&['borderWidth','borderRadius'].includes(k)?v+'px':String(v);
function checkEffect(p,settings={}){
 const o=resolveEffectPreset(p,settings),e=createElement(p.types[0],{style:o}),css=elementStyle(e);
 for(const [k,v] of Object.entries(o)){
  assert.ok(keys[k],p.id+' unsupported typed property '+k);
  assert.equal(css[keys[k]],cssValue(k,v),p.id+' '+k+' was removed or transformed by safe typed CSS');
 }
 return JSON.stringify(o);
}
function checkBackground(p,settings={}){const value=resolveBackgroundPreset(p,settings);assert.equal(safeBackground(value,'REJECTED'),value,p.id+' background rejected');assert.ok(value.length<=1800,p.id+' background too large');return value;}
test('22 real distinct effect variants, supported target roles and bounded controls',()=>{
 assert.equal(effects.length,22);assert.equal(new Set(effects.map(p=>p.id)).size,effects.length);
 const seen=new Set();
 for(const p of effects){
  assert.ok(p.types.length>0&&p.controls.length>0,p.id);
  const baseline=checkEffect(p);
  assert.deepEqual(resolveEffectPreset(p),p.style);
  assert.ok(!seen.has(baseline),p.id+' duplicate effect style');seen.add(baseline);
  for(const c of p.controls){const changed=checkEffect(p,{[c.key]:variant(c)});assert.notEqual(changed,baseline,p.id+' control '+c.key+' made no real change')}
  const allMin=Object.fromEntries(p.controls.map(c=>[c.key,c.type==='color'?'#000000':c.min]));
  const allMax=Object.fromEntries(p.controls.map(c=>[c.key,c.type==='color'?'#ffffff':c.max]));
  checkEffect(p,allMin);checkEffect(p,allMax);
 }
});
test('20 distinct real gradient/pattern backgrounds and all controls affect output',()=>{
 assert.equal(backgrounds.length,20);assert.equal(new Set(backgrounds.map(p=>p.id)).size,backgrounds.length);
 const seen=new Set();
 for(const p of backgrounds){
  const baseline=checkBackground(p);assert.equal(baseline,p.value);assert.ok(!seen.has(baseline),p.id+' duplicate background');seen.add(baseline);
  for(const c of p.controls){assert.notEqual(checkBackground(p,{[c.key]:variant(c)}),baseline,p.id+' control '+c.key+' made no change')}
  checkBackground(p,Object.fromEntries(p.controls.map(c=>[c.key,c.type==='color'?'#000000':c.min])));
  checkBackground(p,Object.fromEntries(p.controls.map(c=>[c.key,c.type==='color'?'#ffffff':c.max])));
 }
});
test('parameter normalization rejects hostile strings, coerces only bounded numeric values, ignores unknown properties',()=>{
 for(const p of [...effects,...backgrounds]){
  const bad=Object.fromEntries(p.controls.map(c=>[c.key,'red;url(https://evil.invalid/)']));
  bad.unknown='javascript:alert(1)';
  assert.deepEqual(getPresetSettings(p,bad),getPresetSettings(p),p.id+' injection changed parameter');
  const values=p.controls.filter(c=>c.type==='number');
  for(const c of values){assert.equal(getPresetSettings(p,{[c.key]:Infinity})[c.key],c.default);assert.equal(getPresetSettings(p,{[c.key]:'999999'})[c.key],c.max);assert.equal(getPresetSettings(p,{[c.key]:-1e9})[c.key],c.min);assert.equal(getPresetSettings(p,{[c.key]:true})[c.key],c.default);}
  for(const c of p.controls.filter(c=>c.type==='color')){assert.equal(getPresetSettings(p,{[c.key]:'#ABCDEF'})[c.key],'#abcdef');assert.equal(getPresetSettings(p,{[c.key]:'rgba(0,0,0,1)'})[c.key],c.default)}
 }
});
test('representative independent material, optical, typography and pattern semantics',()=>{
 const ef=id=>effects.find(p=>p.id===id),bg=id=>backgrounds.find(p=>p.id===id);
 assert.match(resolveEffectPreset(ef('smoked-glass'),{blur:21}).backdropFilter,/blur\(21px\)/);
 assert.match(resolveEffectPreset(ef('pressed-soft')).boxShadow,/^inset .*inset /);
 assert.match(resolveEffectPreset(ef('chrome')).background,/linear-gradient\(.*48%.*55%/);
 assert.equal(resolveEffectPreset(ef('organic-curves'),{topLeft:17,topRight:21,bottomRight:42,bottomLeft:35}).borderRadius,'17% 21% 42% 35%');
 assert.match(resolveEffectPreset(ef('neon-letters')).textShadow,/0 0 .*0 0 .*0 0 /);
 assert.equal(resolveEffectPreset(ef('negative-image'),{amount:.65}).filter,'invert(0.65) contrast(1.15)');
 assert.deepEqual(ef('ink-contrast').types,['image','video']);assert.ok(!ef('neon-letters').types.includes('image'));
 assert.match(resolveBackgroundPreset(bg('dot-matrix'),{pitch:30}),/radial-gradient.*0 0 \/ 30px 30px/);
 assert.equal((resolveBackgroundPreset(bg('blueprint')).match(/linear-gradient/g)||[]).length,4);
 assert.match(resolveBackgroundPreset(bg('checkerboard')),/conic-gradient/);
 assert.match(resolveBackgroundPreset(bg('concentric')),/repeating-radial-gradient/);
 assert.match(resolveBackgroundPreset(bg('sunburst')),/repeating-conic-gradient/);
 assert.equal((resolveBackgroundPreset(bg('starfield')).match(/radial-gradient/g)||[]).length,3);
 assert.match(resolveBackgroundPreset(bg('polar-mesh')),/radial-gradient.*conic-gradient/);
});