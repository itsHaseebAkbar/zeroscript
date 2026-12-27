/* Exact source route presets: shared engines, source-specific starting values.
 * These are candidates until integrated browser tests demonstrate rendered behavior. */
const map=new Map();
const add=(id,presetId,settings={},kind='effect')=>map.set(id,Object.freeze({presetId,settings:Object.freeze(settings),kind}));
const neutral={blur:0,brightness:1,contrast:1,saturation:1,gray:0,sepia:0,hue:0,invert:0,opacity:1};
for(const [id,key,value] of [['E001','blur',5],['E002','brightness',1.24],['E003','brightness',.7],['E004','contrast',1.5],['E005','contrast',.72],['E006','saturation',1.6],['E007','saturation',.55],['E008','gray',1],['E009','sepia',.8],['E010','hue',65],['E011','invert',1],['E012','opacity',.55]])add(id,'filter-chain',{...neutral,[key]:value});
add('E025','filter-chain',{...neutral,blur:1,contrast:1.15,saturation:1.3,hue:15});add('E024','contour-shadow',{});
['multiply','screen','overlay','darken','lighten','color-dodge','color-burn','hard-light','soft-light','difference','exclusion','hue','saturation','color','luminosity'].forEach((mode,i)=>add('E'+String(i+26).padStart(3,'0'),'layer-compositing',{mode,opacity:1}));
add('E041','background-composite',{});add('E042','isolate-layer',{});
for(const [id,s]of Object.entries({E051:{x:0,y:1,blur:2,spread:0,opacity:.12},E052:{x:0,y:12,blur:30,spread:0,opacity:.14},E054:{x:7,y:7,blur:0,spread:0,opacity:1,color:'#111827'},E058:{x:10,y:16,blur:22,spread:0},E059:{color:'#2ec4b6',x:0,y:14,blur:24,spread:0,opacity:.5},E060:{x:0,y:20,blur:28,spread:-12}}))add(id,'shadow-studio',s);
add('E053','layered-elevation',{});add('E056','inset-rim',{edge:0,opacity:.3,blur:8});add('E067','inset-rim',{edge:0,opacity:.25,blur:28});add('E063','double-ring',{});
for(const [id,s]of Object.entries({E201:{style:'solid',width:1},E202:{style:'dashed',width:2},E203:{style:'dotted',width:2},E204:{style:'double',width:4},E212:{style:'solid',width:4,color:'#111827'}}))add(id,'frame-style',s);
add('E207','accent-rail',{side:'top'});add('E208','accent-rail',{side:'left'});
for(const [id,shape]of Object.entries({E232:'slant',E233:'hexagon',E234:'octagon',E235:'diamond',E237:'circle',E247:'staircase'}))add(id,'shape-clip',{shape,cut:15});
for(const [id,mode]of Object.entries({E239:'right',E240:'both',E241:'radial',E242:'bottom'}))add(id,'edge-alpha',{mode,span:20});
add('E172','gradient-divider',{});add('E169','split-surface',{angle:90,split:50});add('E170','split-surface',{angle:135,split:50});add('E068','crisp-text-shadow',{});
for(const [id,preset]of Object.entries({E151:'two-color-linear',E154:'conic-wheel',E180:'triangle-lattice',E186:'staggered-dots',E200:'carbon-weave'}))add(id,preset,{},'background');
for(const [id,mode]of Object.entries({E255:'grayscale',E256:'sepia',E257:'blur',E271:'contrast',E272:'hue'}))add(id,'hover-media-reveal',{mode,amount:100});
for(const id of ['E083','E285','E311'])add(id,'hover-halo',{});
for(const id of ['E092','E100'])add(id,'keyboard-focus-glow',{});
for(const [id,preset]of Object.entries({E276:'hover-lift',E277:'hover-scale',E278:'active-compress',E062:'active-hard-sink',E314:'active-hard-sink',E286:'hover-border-brighten',E300:'hover-text-accent',E324:'ghost-to-solid',E322:'capsule-morph',E118:'hover-frost',E295:'hover-frost',E316:'link-line-grow',E325:'link-thickness',E318:'link-marker-fill',E332:'retro-text-stack'}))add(id,preset,id==='E316'?{origin:'center'}:{});
add('E301','action-sweep-fill',{direction:'left'});add('E302','action-sweep-fill',{direction:'bottom'});
export const EXPANDED_EFFECT_SOURCE_ROUTES=Object.freeze(Object.fromEntries(map));
