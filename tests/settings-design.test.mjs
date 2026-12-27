import test from 'node:test';
import assert from 'node:assert/strict';
import {DESIGN_SETTINGS,designSettingsOutput,applyDesignDefaults,applyDesignPageDefaults,designBreakpoints,designMotionDefaults} from '../assets/settings-design.js';
const output=(settings,mode='preview')=>designSettingsOutput({settings,mode});
const on=(id,value={})=>({[id]:{enabled:true,...value}});
test('all 30 source rows mapped to explicit available or reasoned hold',()=>{
 assert.equal(DESIGN_SETTINGS.length,30);assert.deepEqual(DESIGN_SETTINGS.map(d=>d.id),Array.from({length:30},(_,i)=>'S'+String(i+46).padStart(3,'0')));
 for(const d of DESIGN_SETTINGS)if(d.status==='available'){assert.equal(d.controls[0].key,'enabled');assert.equal(d.controls[0].default,false)}else assert.ok(d.reason);
 assert.equal(DESIGN_SETTINGS.filter(d=>d.status==='available').length,24);
});
test('new-only defaults preserve authored elements and all shadow tiers vary',()=>{
 const card={type:'card',style:{color:'#fff',padding:17}},settings={...on('S048',{padding:36}),...on('S049',{gap:21}),...on('S056',{lg:30}),...on('S057',{medium:35,deep:68,soft:12,opacity:30})};
 const changed=applyDesignDefaults(card,settings);assert.equal(changed.style.borderRadius,30);assert.equal(changed.style.padding,17);assert.equal(changed.style.boxShadow,'0 11.67px 35px rgba(15,23,42,0.3)');assert.equal(card.style.borderRadius,undefined);
 const container=applyDesignDefaults({type:'container',style:{}},settings);assert.equal(container.style.padding,36);assert.equal(container.style.gap,21);assert.match(container.style.boxShadow,/12px/);
 assert.match(applyDesignDefaults({type:'pricing-card',style:{}},settings).style.boxShadow,/68px/);
 assert.deepEqual(applyDesignPageDefaults({width:1440},on('S047',{width:1140})),{width:1140});
 assert.deepEqual(applyDesignDefaults(card,{}),card);
});
test('breakpoints stable IDs; invalid order rejected; motion timing defaults genuinely scoped',()=>{
 assert.deepEqual(designBreakpoints(on('S050')), [{id:'widescreen',width:1920},{id:'desktop',width:1440},{id:'tablet',width:1024},{id:'mobile',width:480}]);
 assert.equal(designBreakpoints(on('S050',{desktop:800,tablet:1024})),null);assert.equal(designBreakpoints({}),null);
 const timing=on('S070',{fast:250,base:420,slow:900});
 assert.deepEqual(designMotionDefaults({trigger:'hover-focus'},timing),{duration:250});
 assert.deepEqual(designMotionDefaults({category:'attention'},timing),{duration:900});assert.deepEqual(designMotionDefaults({category:'entrance'},timing),{duration:420});
});
test('root sizing, responsive heading scale, link and native typography CSS truly differ',()=>{
 const v=output({...on('S046',{mode:'percent',percent:62.5}),...on('S047',{width:1280}),...on('S051',{base:18,ratio:1.3}),...on('S053'),...on('S059',{rest:'#123456',hover:'#654321',underline:'hover',duration:230}),...on('S060')});
 for(const expected of ['font-size:62.5%','max-width:1280px','h1.zs-content{font-size:clamp','figcaption','font-smoothing:antialiased','color:#123456','color:#654321','230ms','tabular-nums'])assert.ok(v.css.includes(expected),expected);
});
test('force reduced motion neutralizes actual wrapper and prevents view transitions',()=>{
 const v=output({...on('S065'),...on('S066'),...on('S067'),...on('S068')});
 assert.equal(v.htmlAttrs['data-zs-force-reduce'],'true');assert.equal(v.htmlAttrs['data-zs-view-transition'],undefined);assert.equal(v.htmlAttrs['data-zs-route-progress'],undefined);
 assert.match(v.css,/html:root \.zs-motion\{animation:none!important;transition:none!important;transform:none!important;translate:none!important;rotate:none!important;scale:none!important/);
 const active=output({...on('S065',{duration:600}),...on('S066',{color:'#123456',duration:850}),...on('S067')});
 assert.equal(active.htmlAttrs['data-zs-view-transition'],'true');assert.equal(active.htmlAttrs['data-zs-route-progress'],'true');assert.match(active.css,/zs-route-cover 850ms/);assert.match(active.css,/zs-route-uncover/);assert.match(active.css,/background:#123456/);
});
test('preloader modes and local safe runtime include actual load safety, visibility, idle, fallback and prefetch safeguards',()=>{
 const settings={...on('S061',{label:'</script><script>bad()</script>'}),...on('S062',{preset:'bar'}),...on('S063',{ms:1000}),...on('S064',{ms:1200}),...on('S072',{label:'<img onerror=x>'}),...on('S073'),...on('S074'),...on('S075')};
 const v=output(settings,'export');assert.ok(!v.script.includes('</script>'));assert.doesNotThrow(()=>new Function(v.script));
 for(const expected of ['"preset":"bar"','"minimum":1000','"timeout":1200','"prefetch":true','window.addEventListener(\'load\'','setTimeout(remove,p.timeout)','data:image/svg+xml','visibilitychange','navigator.connection?.saveData','u.origin===location.origin','setInterval'])assert.ok(v.script.includes(expected),expected);
 assert.ok(!output(settings,'preview').script.includes('"prefetch":true'));
 assert.match(v.css,/zs-loader-bar/);assert.equal(v.files.size,0);
});
