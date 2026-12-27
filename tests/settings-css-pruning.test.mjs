import test from 'node:test';
import assert from 'node:assert/strict';
import {CSS_PRUNING_SETTING,cssPruningEnabled,compilePrunedStyles} from '../assets/settings-css-pruning.js';
import {EXTRA_ELEMENT_CSS} from '../assets/element-expansion.js';
// The integration will supply actual rendered Documents; this fixture
// implements only the DOM class enumeration contract.
const dom=(...classes)=>({getAttribute:()=>null,querySelectorAll:selector=>{assert.equal(selector,'[class]');return classes.map(value=>({getAttribute:name=>name==='class'?value:null}))}});
const base=':root{box-sizing:border-box}\n.zs-motion{position:relative}\n@media(prefers-reduced-motion:reduce){.zs-motion{animation:none!important}}';
const home='.zs-page-0{min-height:800px}.zs-p0-e0{position:absolute;top:25px}.zs-p0-e0-content{color:#123456}@media screen and (prefers-reduced-motion:no-preference){@keyframes zs-motion-zs-p0-e0{0%{opacity:0}100%{opacity:1}}.zs-p0-e0-motion{animation:zs-motion-zs-p0-e0 300ms}}';
const about='.zs-page-1{min-height:900px}.zs-p1-e0{position:absolute;left:12px}@media(max-width:480px){.zs-p1-e0{left:7px}}';
const pages=[{file:'index.html',dom:dom('zs-page zs-page-0','zs-extra zs-extra-card','zs-extra-action'),css:home,preludeCss:':root{--brand:#123456}',settingsCss:'.zs-extra-action:hover{color:red}'},{file:'about.html',dom:dom('zs-page zs-page-1','zs-extra zs-extra-nav','zs-extra-control'),css:about,preludeCss:':root{--brand:#123456}',settingsCss:'.zs-page-1{background:#000}'}];
test('S127 explicit opt-in, actual per-page stylesheet identities and original cascade order',()=>{
 assert.equal(CSS_PRUNING_SETTING.id,'S127');assert.equal(cssPruningEnabled({}),false);assert.equal(cssPruningEnabled({S127:{enabled:true}}),true);
 const r=compilePrunedStyles({baseCss:base,pages});
 assert.deepEqual(r.pageStyles.get('index.html'),['styles.css','page-000.css','site-settings.css']);
 assert.deepEqual(r.pageStyles.get('about.html'),['styles.css','page-001.css','site-settings.css']);
 assert.equal(r.files.get('page-000.css'),home+'\n');assert.equal(r.files.get('page-001.css'),about+'\n');
 assert.ok(!r.files.get('styles.css').includes('zs-p0-e0'));assert.ok(!r.files.get('styles.css').includes('zs-p1-e0'));
 assert.ok(!r.files.get('page-000.css').includes('zs-p1-e0'));assert.ok(!r.files.get('page-001.css').includes('zs-motion-zs-p0-e0'));
 assert.equal(r.files.get('site-settings.css'),pages.map(p=>p.settingsCss).join('\n')+'\n');
 assert.match(r.files.get('styles.css'),/^:root\{--brand:#123456\}/);assert.match(r.files.get('styles.css'),/prefers-reduced-motion:reduce/);
});
test('known semantic selectors absent from actual rendered class inventory removed, dynamic states and grouped alternatives preserved',()=>{
 const r=compilePrunedStyles({baseCss:base,pages}),css=r.files.get('styles.css');
 for(const keep of ['.zs-extra h3','.zs-extra-action:hover','.zs-extra-card{','.zs-extra-nav :is(ul,ol)','.zs-extra-nav[data-direction=column]','.zs-extra-control:is(select,input[type=file])','.zs-extra:focus-within'])assert.ok(css.includes(keep),keep);
 for(const remove of ['.zs-extra-chart','.zs-extra-accordion','.zs-extra-rating','.zs-extra-stat,','.zs-extra-quote','.zs-extra-address'])assert.ok(!css.includes(remove),remove);
 assert.equal(r.report.semanticConservativeFallback,false);assert.ok(r.report.removedSemanticRules>20);assert.ok(r.report.removedSemanticSelectors>20);
 assert.ok(r.report.generatedTotalBytes<r.report.originalSharedBytes);for(const row of r.report.pageDeliveredBytes)assert.ok(row.after<row.before,JSON.stringify(row));
});
test('plain page removes all semantic widget dependencies without touching generated CSS',()=>{
 const r=compilePrunedStyles({baseCss:base,pages:[{file:'index.html',dom:dom('zs-page','zs-node','zs-content'),css:home}]});
 assert.ok(!r.files.get('styles.css').includes('.zs-extra'));assert.equal(r.files.get('page-000.css'),home+'\n');assert.deepEqual(r.pageStyles.get('index.html'),['styles.css','page-000.css']);
 assert.ok(r.report.removedSemanticRules>40);
});
test('unknown or invalid DOM/route input fails closed; no arbitrary stylesheet pruning',()=>{
 for(const invalid of [
 {baseCss:base+EXTRA_ELEMENT_CSS,pages},
 {baseCss:base,pages:[{...pages[0],dom:null}]},
 {baseCss:base,pages:[{...pages[0],file:'../index.html'}]},
 {baseCss:base,pages:[pages[0],pages[0]]},
 {baseCss:base,pages:[{...pages[0],css:null}]}
 ])assert.throws(()=>compilePrunedStyles(invalid));
 const custom='@supports(display:grid){.undefined-in-dom{display:grid}}';
 const r=compilePrunedStyles({baseCss:base+custom,pages});
 assert.ok(r.files.get('styles.css').includes(custom));
});
