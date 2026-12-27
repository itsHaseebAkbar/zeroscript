import test from 'node:test';
import assert from 'node:assert/strict';
import {RUNTIME_PRUNING_SETTING,runtimePruningEnabled,compilePrunedRuntime} from '../assets/settings-runtime-pruning.js';
import {designSettingsOutput} from '../assets/settings-design.js';
import {viewportEntranceOutput} from '../assets/settings-viewport-entrance.js';
import {siteWidgetSettingsOutput} from '../assets/settings-site-widgets.js';
const enabled={S069:{enabled:true},S118:{enabled:true},S072:{enabled:true},S073:{enabled:true},S128:{enabled:true}};
const nav='(()=>{for(const a of document.querySelectorAll("a[data-zs-page-link]"))a.setAttribute("aria-current","page")})();';
const privacy='(()=>{document.documentElement.dataset.policy="global"})();';
const dom=(...selectors)=>({querySelector:selector=>selectors.includes(selector)?{}:null});
const modules=s=>[{id:'navigation',source:nav},{id:'design',source:designSettingsOutput({settings:s,mode:'export'}).script},{id:'site',source:privacy},{id:'entrance',source:viewportEntranceOutput(s,'export').script},{id:'widgets',source:siteWidgetSettingsOutput({settings:s,mode:'export'}).script}];
const shared=mods=>mods.map(m=>m.source).join('\n');
test('actual emitted design, entrance and widget module bytes omitted on unused routes, global retained',()=>{
 const mods=modules(enabled),pages=[{file:'index.html',dom:dom('a[data-zs-page-link]','[data-zs-viewport-enter="true"]','img[src]','img[data-zs-lightbox-image]'),modules:mods},{file:'about.html',dom:dom(),modules:mods}];
 const r=compilePrunedRuntime({settings:enabled,pages,legacySharedScript:shared(mods)});
 assert.equal(RUNTIME_PRUNING_SETTING.id,'S128');assert.equal(runtimePruningEnabled(enabled),true);assert.equal(runtimePruningEnabled({}),false);
 const home=r.files.get(r.pageScripts.get('index.html')),about=r.files.get(r.pageScripts.get('about.html'));
 assert.equal(home,shared(mods));assert.equal(about,privacy);assert.ok(!about.includes('IntersectionObserver'));assert.ok(!about.includes('zs-lightbox'));
 assert.deepEqual(r.report.pageDeliveredBytes[1].omitted.map(x=>x.id),['navigation','design','entrance','widgets']);
 assert.ok(r.report.pageDeliveredBytes[1].omitted.every(x=>x.bytes>0));assert.ok(r.report.pageDeliveredBytes[1].after<r.report.originalSharedBytes);
});
test('real image without eligible lightbox marker keeps only design fallback; grouped global needs preserved',()=>{
 const mods=modules(enabled),r=compilePrunedRuntime({settings:enabled,pages:[{file:'index.html',dom:dom('img[src]'),modules:mods}],legacySharedScript:shared(mods)});
 const source=r.files.get(r.pageScripts.get('index.html'));assert.equal(source,mods.find(m=>m.id==='design').source+'\n'+privacy);assert.match(source,/config.fallback/);assert.doesNotMatch(source,/data-zs-lightbox-image/);
 const global={...enabled,S061:{enabled:true},S114:{enabled:true}},more=modules(global),out=compilePrunedRuntime({settings:global,pages:[{file:'index.html',dom:dom(),modules:more}],legacySharedScript:shared(more)});
 assert.deepEqual(out.report.pageDeliveredBytes[0].kept,['design','site','widgets']);assert.match(out.files.get(out.pageScripts.get('index.html')),/className|zs-site-loader/);
});
test('identical exact selected scripts deduplicate; no selected runtime emits no script file',()=>{
 const items=[{id:'entrance',source:viewportEntranceOutput(enabled,'export').script}];
 const r=compilePrunedRuntime({settings:enabled,pages:[{file:'index.html',dom:dom(),modules:items},{file:'about.html',dom:dom('[data-zs-viewport-enter="true"]'),modules:items},{file:'contact.html',dom:dom('[data-zs-viewport-enter="true"]'),modules:items}],legacySharedScript:shared(items)});
 assert.equal(r.pageScripts.get('index.html'),null);assert.equal(r.pageScripts.get('about.html'),r.pageScripts.get('contact.html'));assert.equal(r.files.size,1);assert.equal(r.files.values().next().value,items[0].source);
});
test('unknown runtime preserved exact source; invalid/duplicate module and route inputs rejected',()=>{
 const source='function globalFuture(){return 42;} globalFuture();',m={id:'future',source};
 const r=compilePrunedRuntime({settings:enabled,pages:[{file:'index.html',dom:dom(),modules:[m]}],legacySharedScript:source});
 assert.equal(r.files.get(r.pageScripts.get('index.html')),source);
 for(const p of [{file:'../index.html',dom:dom(),modules:[m]},{file:'index.html',dom:null,modules:[m]},{file:'index.html',dom:dom(),modules:[m,m]}])assert.throws(()=>compilePrunedRuntime({settings:enabled,pages:[p],legacySharedScript:source}));
});
