import test from 'node:test';
import assert from 'node:assert/strict';
import {EXPANDED_MOTION_SPECS as specs} from '../assets/motion-expansion-v2.js';
const by=id=>specs.find(x=>x.id===id);
test('57 distinct native source spec identities and actual distinct default frames',()=>{
 assert.equal(specs.length,57);assert.equal(new Set(specs.map(s=>s.sourceRef)).size,specs.length);assert.equal(new Set(specs.map(s=>s.make(100))).size,specs.length);
 for(const s of specs){assert.equal(s.id,'m'+s.sourceRef.slice(1));assert.equal(s.trigger,'load');assert.equal(s.mode,'animation');assert.equal(s.iterations,1);assert.match(s.make(100),/^0%\{/);assert.match(s.make(100),/100%\{[^}]+\}$/);assert.notEqual(s.make(50),s.make(100),s.id);assert.doesNotMatch(s.make(200),/NaN|Infinity|undefined|url\(|[<>]/);}
});
test('masked directional translate and opposing clipping, actual central and diagonal geometry',()=>{
 assert.match(by('m010').make(100),/translate:0% 100%;clip-path:inset\(0 0 100% 0\)/);
 assert.match(by('m012').make(100),/translate:-100% 0%;clip-path:inset\(0 0 0 100%\)/);
 assert.match(by('m014').make(100),/translate:70px 70px/);
 assert.match(by('m081').make(100),/inset\(0 50% 0 50%\)/);
 assert.match(by('m076').make(100),/inset\(100% 0 0 0\)/);
});
test('edge hinge and anchored scale preserve true origin and settle to neutral',()=>{
 assert.match(by('m054').make(100),/transform-origin:center top;transform:perspective\(900px\) rotateX\(-70deg\)/);
 assert.match(by('m056').make(100),/transform-origin:left center;transform:perspective\(900px\) rotateY\(70deg\)/);
 assert.match(by('m043').make(100),/transform-origin:left center;scale:0.001 1/);
 assert.match(by('m037').make(100),/53%\{translate:0px 16.15px;opacity:1\}/);
});
