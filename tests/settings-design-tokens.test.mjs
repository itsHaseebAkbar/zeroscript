import test from 'node:test';
import assert from 'node:assert/strict';
import {DESIGN_TOKEN_SETTINGS,COLOR_TOKEN_IDS,COLOR_BINDING_PROPERTIES,Z_TIER_IDS,designResetPrelude,globalColorPalette,bindColorToken,unlinkColorToken,resolveGlobalDesignStyle,linkedColorCss,withDefaultColorBindings,assignZTier,unassignZTier,stackingBandSize,resolveGlobalZIndex,compareGlobalZ,designTokenSettingsOutput,DESIGN_EDITOR_OVERLAY_Z} from '../assets/settings-design-tokens.js';
import {elementStyle,createElement} from '../assets/catalog.js';
const p=settings=>({settings});
const palette={enabled:true,primary:'#112233',secondary:'#445566',accent:'#778899',surface:'#f1f2f3',background:'#fafbfc',text:'#0a0b0c',muted:'#778899',border:'#b0c0d0'};
test('three exact settings and real selectable reset baseline CSS',()=>{
 assert.deepEqual(DESIGN_TOKEN_SETTINGS.map(x=>x.id),['S052','S055','S058']);
 assert.equal(designResetPrelude(p({})),'');assert.equal(designResetPrelude(p({S052:{enabled:false,mode:'modern'}})),'');
 const modern=designResetPrelude(p({S052:{enabled:true,mode:'modern'}})),normalize=designResetPrelude(p({S052:{enabled:true,mode:'normalize'}})),zero=designResetPrelude(p({S052:{enabled:true,mode:'zero'}}));
 assert.match(modern,/line-height:1.5/);assert.match(modern,/h1,h2,h3,h4,h5,h6,p,figure,blockquote,dl,dd/);assert.match(modern,/box-sizing:border-box/);
 assert.match(normalize,/line-height:1.15/);assert.match(normalize,/sub,sup/);assert.match(normalize,/type=number/);assert.notEqual(modern,normalize);assert.equal(zero,'');
 const o=designTokenSettingsOutput({settings:{S052:{enabled:true,mode:'normalize'}}});assert.equal(o.preludeCss,normalize);assert.equal(o.css,'');assert.equal(o.script,'');
});
test('actual linked colors update rendered typed CSS without overwriting authored base or unrelated properties',()=>{
 const project=p({S055:palette}),source=createElement('button',{style:{background:'#dc2626',color:'#fefefe',borderColor:'#000000',borderWidth:2}}),before=structuredClone(source);
 let linked=bindColorToken(source,'background','primary');linked=bindColorToken(linked,'borderColor','muted');
 assert.deepEqual(source,before);assert.deepEqual(linked.style,before.style);
 let style=resolveGlobalDesignStyle(linked,project);assert.equal(style.background,'#112233');assert.equal(style.borderColor,'#778899');assert.equal(style.color,'#fefefe');assert.equal(style.borderWidth,2);
 let real=elementStyle({...linked,style});assert.equal(real.background,'#112233');assert.equal(real['border-color'],'#778899');
 const changed=p({S055:{...palette,primary:'#abcdef'}});style=resolveGlobalDesignStyle(linked,changed);assert.equal(style.background,'#abcdef');assert.equal(linked.style.background,'#dc2626');
 assert.deepEqual(linkedColorCss(linked,changed),{background:'var(--zs-color-primary)','border-color':'var(--zs-color-muted)'});
 assert.match(designTokenSettingsOutput({project:changed}).css,/--zs-color-primary:#abcdef;/);
 const unlinked=unlinkColorToken(linked,'background');assert.equal(resolveGlobalDesignStyle(unlinked,changed).background,'#dc2626');assert.equal(resolveGlobalDesignStyle(unlinked,changed).borderColor,'#778899');
 assert.deepEqual(resolveGlobalDesignStyle(linked,p({S055:{enabled:false}})),before.style);assert.deepEqual(linkedColorCss(linked,p({})),{});
 assert.throws(()=>bindColorToken(source,'fontFamily','primary'));assert.throws(()=>bindColorToken(source,'color','url(https://evil.invalid)'));assert.throws(()=>unlinkColorToken(linked,'bad'));
});
test('all palette roles are fixed safe hex tokens, defaults only explicitly affect new elements',()=>{
 assert.equal(COLOR_TOKEN_IDS.length,8);assert.deepEqual(COLOR_BINDING_PROPERTIES,['background','color','borderColor']);
 const hostile=p({S055:{enabled:true,primary:'red;position:fixed',text:'</style><script>alert(1)</script>',accent:'#ABCDEF'}});
 const colors=globalColorPalette(hostile);assert.equal(colors.primary,'#2ec4b6');assert.equal(colors.text,'#17212d');assert.equal(colors.accent,'#abcdef');
 const css=designTokenSettingsOutput({project:hostile}).css;assert.doesNotMatch(css,/position:fixed|<script>/);assert.equal((css.match(/--zs-color-/g)||[]).length,8);
 const e=createElement('card',{style:{background:'#abcdef'}}),auto=p({S055:{...palette,autoBindNew:true}});
 const a=withDefaultColorBindings(e,auto);assert.deepEqual(a.colorBindings,{background:'surface',color:'text',borderColor:'border'});assert.equal(a.style.background,'#abcdef');assert.equal(resolveGlobalDesignStyle(a,auto).background,palette.surface);
 assert.deepEqual(withDefaultColorBindings(bindColorToken(e,'background','accent'),auto).colorBindings,{background:'accent',color:'text',borderColor:'border'});
 assert.equal(withDefaultColorBindings(e,p({S055:{...palette,autoBindNew:false}})).colorBindings,undefined);
 const malicious={...e,colorBindings:{background:'evil',filter:'primary',color:'text',borderColor:'border;position:fixed'}};
 assert.deepEqual(linkedColorCss(malicious,hostile),{color:'var(--zs-color-text)'});
});
test('actual named z-index bands never overlap extreme authored values and preserve raw order',()=>{
 assert.deepEqual(Z_TIER_IDS,['base','sticky','dropdown','drawer','modal','toast']);const base={id:'e',z:991,w:30,h:30},project=p({S058:{enabled:true,bandSize:2000001}});
 for(let i=0;i<Z_TIER_IDS.length;i++){
  const tier=Z_TIER_IDS[i],a=assignZTier(base,tier);assert.equal(a.z,base.z);assert.equal(resolveGlobalZIndex(a,project),base.z+i*2000001);assert.equal(a.w,30);
  if(i>0){const lower={z:1000000,zTier:Z_TIER_IDS[i-1]},upper={z:-1000000,zTier:tier};assert.ok(compareGlobalZ(upper,lower,project)>0);}
 }
 const modal=assignZTier(base,'modal');assert.equal(resolveGlobalZIndex(modal,p({S058:{enabled:false}})),991);assert.deepEqual(unassignZTier(modal),base);assert.equal(resolveGlobalZIndex({...base,zTier:'invalid'},project),991);assert.throws(()=>assignZTier(base,'evil'));
 assert.equal(stackingBandSize(p({S058:{bandSize:-10}})),2000001);assert.equal(stackingBandSize(p({S058:{bandSize:1e99}})),10000000);
 const max=resolveGlobalZIndex({z:1000000,zTier:'toast'},p({S058:{enabled:true,bandSize:1e99}}));assert.ok(max<DESIGN_EDITOR_OVERLAY_Z.guide&&DESIGN_EDITOR_OVERLAY_Z.guide<DESIGN_EDITOR_OVERLAY_Z.ghost);
 const before={z:20,zTier:'drawer'},after={z:21,zTier:'drawer'};assert.ok(compareGlobalZ(before,after,project)<0);assert.equal(base.z,991);
});
