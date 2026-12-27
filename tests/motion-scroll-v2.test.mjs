import test from 'node:test';
import assert from 'node:assert/strict';
import {SCROLL_MOTION_SPECS as specs,scrollMotionPresetCss} from '../assets/motion-scroll-v2.js';
test('12 source-specific reversible view timeline frames, genuine intensity channel',()=>{
 assert.equal(specs.length,12);assert.equal(new Set(specs.map(s=>s.make(100))).size,12);
 for(const s of specs){assert.equal(s.trigger,'scroll');assert.equal(s.category,'scrub');assert.notEqual(s.make(50),s.make(100));const css=scrollMotionPresetCss('zs-p0-e1',{id:s.id,intensity:100,easing:'linear'});assert.match(css,/view-timeline-name:--zs-view-zs-p0-e1;view-timeline-axis:block/);assert.match(css,/\.zs-p0-e1-motion\{/);assert.match(css,/animation-timeline:--zs-view-zs-p0-e1;animation-range:cover 0% cover 100%/);assert.match(css,/prefers-reduced-motion:no-preference/);assert.match(css,/html:not\(\[data-zs-force-reduce=true\]\)/);assert.match(css,/@supports/);assert.doesNotMatch(css,/undefined|NaN|Infinity/);}
});
test('unknown IDs and untrusted CSS cannot enter scroll compiler',()=>{
 assert.equal(scrollMotionPresetCss('zs-node',{id:'fake'}),'');assert.throws(()=>scrollMotionPresetCss('zs-x}{body',{id:'m101'}));assert.doesNotMatch(scrollMotionPresetCss('zs-x',{id:'m101',easing:'x;evil',intensity:'x;evil'}),/evil/);
});
