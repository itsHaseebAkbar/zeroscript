import test from 'node:test';
import assert from 'node:assert/strict';
import {Script} from 'node:vm';
import {INTERACTION_SETTINGS,interactionSettingsOutput} from '../assets/settings-interaction.js';
const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/ZokAAAAASUVORK5CYII=';
const output=(settings,mode='export')=>interactionSettingsOutput({project:{id:'qa-site',settings},settings,mode});
const enabled=(id,more={})=>({[id]:{enabled:true,...more}});
test('all exact S001-S045 source IDs are distinct, typed and honest',()=>{
 assert.equal(INTERACTION_SETTINGS.length,45);assert.deepEqual(INTERACTION_SETTINGS.map(d=>d.id),Array.from({length:45},(_,i)=>'S'+String(i+1).padStart(3,'0')));
 assert.deepEqual(INTERACTION_SETTINGS.filter(d=>d.status==='unsupported').map(d=>d.id),['S002','S003','S005','S009','S011','S030']);
 for(const d of INTERACTION_SETTINGS){assert.ok(d.label&&d.description);if(d.status==='available'){assert.ok(d.controls.some(c=>c.key==='enabled'&&c.type==='checkbox'));assert.equal(new Set(d.controls.map(c=>c.key)).size,d.controls.length)}else{assert.ok(d.reason);assert.equal(d.controls.length,0)}}
 const o=output({});assert.equal(o.css,'');assert.equal(o.script,'');assert.equal(o.head,'');assert.equal(o.headScript,'');assert.equal(o.files.size,0);
});
test('each supported interaction lock produces an actual scoped CSS/markup/runtime route',()=>{
 const cases=[
  ['S001',{},'script',/contextmenu/],['S004',{},'css',/user-select:none.*input,textarea.*user-select:text/],
  ['S006',{},'script',/draggable=false/],['S007',{},'css',/img\[alt=""\].*pointer-events:none.*a img,button img\{pointer-events:auto/],
  ['S008',{message:'<Private & print>'},'before',/&lt;Private &amp; print&gt;/],
  ['S010',{},'script',/e.button===1&&!actionable/],['S012',{},'css',/overscroll-behavior-y:none/],
  ['S013',{},'css',/img\[alt=""\].*-webkit-touch-callout:none/],['S014',{},'script',/setAttribute\("autocomplete","off"\)/],
  ['S015',{text:'<img src=x>',opacity:.2},'before',/&lt;img src=x&gt;/]
 ];
 for(const [id,settings,key,pattern] of cases){const o=output(enabled(id,settings));assert.match(o[key],pattern,id);if(o.script)new Script(o.script);}
 assert.match(output(enabled('S008')).css,/@media print\{body>\*:not\(.zs-print-restriction\)\{display:none!important/);
 const w=output(enabled('S015',{opacity:5,angle:-999}));assert.equal((w.before.match(/<span>/g)||[]).length,24);assert.match(w.css,/pointer-events:none/);assert.match(w.css,/opacity:0.35/);assert.match(w.css,/rotate:-45deg/);
 for(const id of ['S002','S003','S005','S009','S011','S030']){const o=output(enabled(id));assert.equal(o.css+o.script+o.before+o.head+o.after,'',id)}
});
test('each supported scrolling setting generates actual browser CSS or restoration script',()=>{
 const cases=[
 ['S016',{},/scrollbar-width:none!important/],['S017',{},/overflow:hidden!important/],
 ['S018',{mode:'custom',width:17},/::-webkit-scrollbar\{width:17px;height:17px/],
 ['S019',{color:'#112233'},/scrollbar-track\{background:#112233/],['S020',{color:'#123456',hover:'#654321'},/scrollbar-thumb:hover\{background:#654321/],
 ['S021',{radius:11},/border-radius:11px/],['S022',{},/scrollbar-gutter:stable/],
 ['S023',{},/scroll-behavior:smooth.*prefers-reduced-motion:reduce.*scroll-behavior:auto/],
 ['S024',{top:101},/scroll-padding-top:101px/],['S025',{},/overscroll-behavior:none/],
 ['S026',{},/scroll-snap-type:y mandatory.*data-zs-type="container".*scroll-snap-align:start/],
 ['S028',{},/overflow-x:clip/],['S029',{},/\.zs-page::before.*min-height:100vh;min-height:100dvh/]];
 for(const [id,settings,pattern] of cases)assert.match(output(enabled(id,settings)).css,pattern,id);
 const r=output(enabled('S027',{mode:'manual'}));assert.match(r.script,/history.scrollRestoration=s.restore/);assert.match(r.after,/manual/);assert.equal(output(enabled('S027',{mode:'manual'}),'preview').script,'');
 assert.doesNotMatch(output({S016:{enabled:true},S018:{enabled:true,mode:'custom'},S020:{enabled:true}}).css,/scrollbar-thumb|scrollbar\{width/);
 assert.doesNotMatch(output({S017:{enabled:true},S026:{enabled:true}}).css,/scroll-snap/);
 assert.doesNotMatch(output({S023:{enabled:true},S068:{enabled:true}}).css,/smooth/);
});
test('each cursor/browser appearance setting produces exact typed output and assets',()=>{
 const cases=[
 ['S031',{background:'#102030',foreground:'#ffffff'},/::selection\{background:#102030;color:#ffffff/],
 ['S032',{png,hotX:999,hotY:999},/cursor:url\("data:image\/png;base64,.*"\) 0 0,auto/],
 ['S033',{shape:'dot',size:31,color:'#123456'},/width:31px;height:31px.*background:#123456/],
 ['S035',{opacity:.3,color:'#112233'},/-webkit-tap-highlight-color:rgba\(17,34,51,0.3\)/],
 ['S040',{width:1,offset:4,color:'#123456',style:'dashed'},/outline:2px dashed #123456!important;outline-offset:4px/],
 ['S043',{mode:'dark'},/color-scheme:dark/],['S044',{color:'#123456'},/caret-color:#123456/],['S045',{color:'#123456'},/accent-color:#123456/]
 ];
 for(const [id,settings,pattern] of cases)assert.match(output(enabled(id,settings)).css,pattern,id);
 const follower=output({S033:{enabled:true},S034:{enabled:true}});assert.match(follower.after,/&quot;hide&quot;:true/);assert.match(follower.css,/prefers-reduced-motion:reduce/);assert.match(follower.script,/pointerType!=="mouse"/);assert.match(follower.script,/cancelAnimationFrame/);new Script(follower.script);
 assert.equal(output(enabled('S034')).css,'');assert.equal(output({S033:{enabled:true},S068:{enabled:true}}).css,'');
 const themeColor=output(enabled('S036',{light:'#123456',dark:'#abcdef'}));assert.match(themeColor.head,/content="#123456" media="\(prefers-color-scheme: light\)"/);assert.match(themeColor.head,/content="#abcdef" media="\(prefers-color-scheme: dark\)"/);
 const icons=output({S037:{enabled:true,png},S038:{enabled:true,png},S039:{enabled:true,name:'App <&>',shortName:'App',display:'standalone'}});
 assert.ok(icons.files.get('assets/site-favicon.png') instanceof Uint8Array);assert.deepEqual(icons.files.get('assets/site-favicon.png'),icons.files.get('assets/apple-touch-icon.png'));
 assert.match(icons.head,/rel="icon".*assets\/site-favicon.png/);assert.match(icons.head,/rel="apple-touch-icon".*assets\/apple-touch-icon.png/);assert.match(icons.head,/rel="manifest" href="manifest.webmanifest"/);
 const manifest=JSON.parse(icons.files.get('manifest.webmanifest'));assert.equal(manifest.name,'App <&>');assert.equal(manifest.start_url,'./index.html');assert.equal(manifest.display,'standalone');assert.equal(manifest.icons.length,2);assert.ok(!icons.files.has('service-worker.js'));
 const preview=output({S037:{enabled:true,png},S038:{enabled:true,png},S039:{enabled:true}},'preview');assert.match(preview.head,/data:image\/png;base64/);assert.equal(preview.files.size,0);assert.doesNotMatch(preview.head,/manifest/);
});
test('actual theme defaults, opt-in page colors, native sync, export-only prepaint persistence and safety',()=>{
 const s={S041:{enabled:true,mode:'system',visitorToggle:true,overridePage:false,lightBg:'#f4f5f6',darkBg:'#141c22'},S042:{enabled:true},S043:{enabled:true,mode:'theme'}};
 const o=output(s);assert.match(o.css,/prefers-color-scheme:dark/);assert.match(o.css,/--zs-theme-bg:#141c22/);assert.doesNotMatch(o.css,/\.zs-page\{background:/);assert.match(o.css,/html\[data-zs-theme=dark\]\{color-scheme:dark/);assert.match(o.after,/data-zs-theme-switch/);assert.match(o.head,/name="zs-theme-preference" content="zs-theme-qa-site"/);assert.match(o.headScript,/localStorage.getItem/);assert.match(o.script,/localStorage.setItem/);new Script(o.headScript);new Script(o.script);
 const p=output(s,'preview');assert.equal(p.headScript,'');assert.doesNotMatch(p.head,/zs-theme-preference/);assert.match(p.after,/&quot;remember&quot;:false/);
 const explicit=output({...s,S041:{...s.S041,overridePage:true,mode:'dark'}});assert.match(explicit.css,/\.zs-page\{background:var\(--zs-theme-bg\)!important/);
 assert.equal(output(enabled('S042')).headScript,'');
 const hostile=output({S032:{enabled:true,png:'data:image/svg+xml;base64,AAAA'},S037:{enabled:true,png:'https://evil.invalid/x.png'},S038:{enabled:true,png:'data:image/png;base64,AAAA'},S035:{enabled:true,color:'red;url(https://evil.invalid)'},S015:{enabled:true,text:'</div><script>alert(1)</script>'},S041:{enabled:true,mode:'dark;position:fixed'}});
 assert.equal(hostile.files.size,0);assert.doesNotMatch(hostile.head+hostile.css+hostile.before,/evil\.invalid|<script>alert/);assert.match(hostile.before,/&lt;\/div&gt;&lt;script&gt;/);
});
