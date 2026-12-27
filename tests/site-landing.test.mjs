import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read=name=>fs.readFileSync(new URL('../site/'+name,import.meta.url),'utf8');
const html=read('index.html'), css=read('style.css'), js=read('script.js');

test('public static landing uses self-contained relative assets, valid local fragments and actual source links',()=>{
  const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(ids.length,new Set(ids).size);
  for(const [,ref] of html.matchAll(/\b(?:href|src)="([^"]+)"/g)){
    if(ref.startsWith('#'))assert.ok(ids.includes(ref.slice(1)),ref);
    else if(ref.startsWith('https:'))assert.ok(ref.startsWith('https://github.com/itsHaseebAkbar/zeroscript'),ref);
    else assert.ok(['style.css','script.js','mark.svg'].includes(ref),ref);
  }
  assert.match(html,/aria-label="Main navigation"/);
  assert.match(html,/archive\/refs\/heads\/main\.zip/);
  assert.match(html,/not the full editor/);
  assert.match(html,/728/);
  assert.match(html,/133/);
  assert.match(html,/Start-ZeroScript-Web\.cmd/);
  assert.doesNotMatch(html,/\b(?:onclick|onload)=/i);
});
test('responsive and reduced-motion rules exist with balanced CSS',()=>{
  assert.match(css,/@media\(max-width:600px\)/);
  assert.match(css,/@media\(max-width:355px\)/);
  assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
  assert.match(css,/:focus-visible/);
  assert.equal((css.match(/{/g)||[]).length,(css.match(/}/g)||[]).length);
});
test('interactive demo changes actual accent and orb opacity and restores defaults',()=>{
  const make=()=>({attrs:{},events:{},style:{},addEventListener(k,fn){this.events[k]=fn},setAttribute(k,v){this.attrs[k]=v}});
  const artwork=make(); artwork.style.setProperty=(k,v)=>artwork.style[k]=v;
  const orb=make(),slider=make(),output=make(),reset=make();
  slider.value='100';
  const buttons=['#2ec4b6','#ffb86c','#8c9dff','#f2f5ef'].map(color=>Object.assign(make(),{dataset:{color}}));
  vm.runInNewContext(js,{document:{getElementById:id=>({artwork,orb,opacity:slider,'opacity-value':output,reset}[id]),querySelectorAll:q=>{assert.equal(q,'[data-color]'); return buttons;}}});
  assert.equal(artwork.style['--demo-accent'],'#2ec4b6');
  assert.equal(orb.style.opacity,'1');
  buttons[2].events.click();
  assert.equal(artwork.style['--demo-accent'],'#8c9dff');
  assert.equal(buttons[2].attrs['aria-pressed'],'true');
  assert.equal(buttons[0].attrs['aria-pressed'],'false');
  slider.value='0';slider.events.input();
  assert.equal(orb.style.opacity,'0');
  assert.equal(output.value,'0%');
  slider.value='42';slider.events.input();
  assert.equal(orb.style.opacity,'0.42');
  reset.events.click();
  assert.equal(orb.style.opacity,'1');
  assert.equal(output.value,'100%');
  assert.equal(artwork.style['--demo-accent'],'#2ec4b6');
});