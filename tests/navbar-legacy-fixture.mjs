import * as c from '../assets/catalog.js';import {NAVBAR_PRESETS} from '../assets/navbar-presets.js';
// Synthetic prior saved model only. No production insertion route.
export function priorNavbarElement(d,placement={},width=1000){const base=c.createElement('prebuilt-navbar'),rail=d.variant==='rail';return c.createElement('prebuilt-navbar',{...placement,name:d.label+' navbar',w:rail?Math.min(d.w,width):Math.max(1,width-(placement.x||0)-16),h:d.h,anchor:rail?'left':'stretch',style:{...d.style},content:{...base.content,...d.content,variant:d.variant}});}
