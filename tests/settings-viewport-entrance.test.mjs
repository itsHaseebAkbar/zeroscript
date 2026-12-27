import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {VIEWPORT_ENTRANCE_SETTING,viewportEntranceSettings,viewportMotionAttributes,viewportEntranceOutput} from '../assets/settings-viewport-entrance.js';
import {motionDefinition} from '../assets/motion-library.js';
const enabled={S069:{enabled:true,offset:90,threshold:20}};
function harness({reduce=false,forced=false,observer=true}={}){
 const make=hidden=>{const attrs=new Map();return {hidden,attrs,setAttribute(k,v){attrs.set(k,v)},removeAttribute(k){attrs.delete(k)},closest(){return this.hidden?this:null}}};
 const visible=make(false),hidden=make(true),nodes=[visible,hidden],listeners=new Map(),mediaListeners=new Map();
 let instance;
 class IO{constructor(callback,options){this.callback=callback;this.options=options;this.observed=new Set();instance=this}observe(e){this.observed.add(e)}unobserve(e){this.observed.delete(e)}disconnect(){this.observed.clear();this.closed=true}emit(target,isIntersecting,intersectionRatio){this.callback([{target,isIntersecting,intersectionRatio}])}}
 const media={matches:reduce,addEventListener(k,v){mediaListeners.set(k,v)},removeEventListener(k){mediaListeners.delete(k)}};
 const document={querySelectorAll:()=>nodes,documentElement:{getAttribute:()=>forced?'true':null}},window={IntersectionObserver:observer?IO:undefined,matchMedia:()=>media,addEventListener(k,v){listeners.set(k,v)},removeEventListener(k){listeners.delete(k)}};
 const context=vm.createContext({window,document});vm.runInContext(viewportEntranceOutput(enabled).script,context);
 return {get io(){return instance},visible,hidden,media,mediaListeners,listeners,document,context};
}
test('S069 only marks actual load entrance wrapper; bounded typed settings; force reduced disables registration',()=>{
 assert.equal(VIEWPORT_ENTRANCE_SETTING.id,'S069');assert.equal(viewportEntranceSettings({}),null);
 assert.deepEqual(viewportEntranceSettings({S069:{enabled:true,offset:999,threshold:-3}}),{offset:320,threshold:0});
 assert.deepEqual(viewportMotionAttributes(motionDefinition({id:'slide-down'}),enabled),{'data-zs-viewport-enter':'true'});
 for(const id of ['hover-lift','hover-pop','shake-x','float'])assert.deepEqual(viewportMotionAttributes(motionDefinition({id}),enabled),{},id);
 assert.equal(viewportEntranceSettings({...enabled,S068:{enabled:true}}),null);
 assert.deepEqual(viewportEntranceOutput({...enabled,S068:{enabled:true}}),{css:'',script:''});
});
test('no-js and unavailable IntersectionObserver stay static; no hidden opacity/display manipulation',()=>{
 const out=viewportEntranceOutput(enabled);assert.match(out.css,/animation:none!important/);assert.doesNotMatch(out.css,/opacity|display|visibility/);
 for(const config of [{observer:false},{reduce:true},{forced:true}]){const h=harness(config);assert.equal(h.io,undefined);assert.equal(h.visible.attrs.size,0)}
});
test('real observer registration and threshold/offset gating, hidden page defers until revealed, one-shot',()=>{
 const h=harness();assert.equal(h.io.options.root,null);assert.equal(h.io.options.rootMargin,'90px 0px 90px 0px');assert.equal(h.io.options.threshold,.2);
 assert.equal(h.io.observed.size,2);
 h.io.emit(h.visible,false,0);h.io.emit(h.visible,true,.15);assert.equal(h.visible.attrs.size,0);
 h.io.emit(h.visible,true,.2);assert.equal(h.visible.attrs.get('data-zs-visible-enter'),'true');assert.equal(h.io.observed.has(h.visible),false);
 h.io.emit(h.hidden,true,.8);assert.equal(h.hidden.attrs.size,0);assert.equal(h.io.observed.has(h.hidden),true);
 h.hidden.hidden=false;h.io.emit(h.hidden,true,.7);assert.equal(h.hidden.attrs.get('data-zs-visible-enter'),'true');assert.equal(h.io.observed.size,0);
 vm.runInContext(viewportEntranceOutput(enabled).script,h.context);assert.equal(h.io.observed.size,0);
});
test('dynamic OS reduce cancels registered and active entrances, cleans listeners, no replay',()=>{
 const h=harness();h.io.emit(h.visible,true,.6);h.media.matches=true;h.mediaListeners.get('change')({matches:true});
 assert.equal(h.io.closed,true);assert.equal(h.visible.attrs.size,0);assert.equal(h.hidden.attrs.size,0);assert.equal(h.listeners.size,0);assert.equal(h.mediaListeners.size,0);
 h.io.emit(h.hidden,true,.8);assert.equal(h.hidden.attrs.size,0);
});
test('pagehide preserves bfcache, disconnects on actual disposal',()=>{
 const h=harness();const close=h.listeners.get('pagehide');close({persisted:true});assert.equal(h.io.closed,undefined);
 close({persisted:false});assert.equal(h.io.closed,true);assert.equal(h.listeners.size,0);assert.equal(h.mediaListeners.size,0);
});
