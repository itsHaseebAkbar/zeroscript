/* Original source route expansion, not new engines.
 * All exact candidates use already implemented parameterized families.
 * types narrows source application, not the underlying reusable preset.
 * Browser acceptance remains independent of these source/normalization tests.
 */
const e=(presetId,settings,types,scope)=>Object.freeze({presetId,settings:Object.freeze(settings),kind:'effect',...(types?{types:Object.freeze(types)}:{}),scope});
const b=(presetId,settings,scope)=>Object.freeze({presetId,settings:Object.freeze(settings),kind:'background',scope});
const media=['image','video'],text=['heading','text','link'];
export const EXTRA_EFFECT_SOURCE_ROUTES=Object.freeze({
 E016:e('washed-matte',{brightness:1.25,contrast:.92,saturation:.75},media,'Lifted exposure, gentle contrast and desaturation on authored media.'),
 E018:e('ink-contrast',{contrast:2.25,brightness:.96},media,'Full monochrome plus high contrast.'),
 E069:e('extruded-text',{color:'#f7dfaf',shadow:'#273a49',depth:3},text,'Short hard-offset solid retro display lettering.'),
 E070:e('extruded-text',{color:'#eef4f8',shadow:'#304963',depth:12},text,'Twelve stacked 1px diagonal solid shadow steps.'),
 E074:e('hover-lift',{color:'#263e54',distance:2,blur:34,duration:400},['card','container','callout','feature-card','pricing-card'],'Actual hover elevation and shadow, focus-within and reduced-motion fallback.'),
 E076:e('shadow-studio',{color:'#2ec4b6',x:0,y:0,blur:38,spread:7,opacity:.36},['card','container','shape'],'Concentric colored outer aura on the authored surface.'),
 E077:e('neon-letters',{glow:'#38e8ff',core:'#f4ffff',radius:14},text,'Three native colored text shadows create bright tube-style core and halo.'),
 E094:e('glass-studio',{tint:'#e3f6ff',opacity:.23,blur:20,saturation:1.2,rim:.85,highlight:.18,radius:13},['shape','card','container','button'],'Translucent frosted surface with bright inner hairline illumination.'),
 E101:e('glass-studio',{tint:'#ffffff',opacity:.16,blur:12,saturation:1.05,rim:.45,highlight:0,radius:14},['shape','card','container','button'],'Twelve-pixel native backdrop blur and translucent white rim.'),
 E104:e('smoked-glass',{tint:'#06111e',opacity:.68,blur:20,radius:14},['shape','card','container','button'],'Dark translucent glass with native backdrop filter and border.'),
 E127:e('pressed-soft',{base:'#d6dfe8',depth:10,radius:18},['shape','card','container','button'],'Opposed light and dark inset shadows for a recessed soft-UI well.'),
 E130:e('clay-depth',{base:'#c5b6ef',depth:14,radius:32},['card','container','shape'],'Rounded pastel material, plush inner bottom shading and ambient elevation.'),
 E131:e('clay-depth',{base:'#f5baca',depth:6,radius:42},['button'],'Smaller raised glossy pastel clay button material, not a second engine.'),
 E135:e('beveled-metal',{base:'#91a0af',depth:5,radius:6},['shape','card','container','button'],'Multi-stop metallic gradient with actual bevel highlights.'),
 E139:e('layered-paper',{upper:'#e2dfd8',lower:'#b9b4aa',offset:5},['shape','card','container'],'Successive hard offset sheet edges.'),
 E152:b('tri-tone',{a:'#ee7b79',b:'#efb35e',c:'#8c61bc',angle:130,mid:48},'Coral, amber and violet multi-stop sunset gradient.'),
 E155:b('diagonal-bands',{base:'#f5d459',line:'#343741',angle:135,width:18},'Repeating alternating solid warning-bar stripes.'),
 E161:b('two-spot-light',{base:'#10172b',a:'#743bb0',b:'#1c8c9a',spread:68},'Actual contrasting radial light pools anchored at opposite corners.'),
 E165:e('chrome',{base:'#a8b3be',angle:110,radius:4},['shape','card','container','button'],'Reflective silver and slate gradient bands, not optical refraction.'),
 E175:b('concentric',{base:'#203447',line:'#4b83a5',pitch:28,weight:5,x:50,y:50},'Static repeated radial bands; no ambient animated ripple claim.'),
 E178:b('dot-matrix',{base:'#f2f5f8',line:'#8297a9',pitch:16,radius:1},'Regular tiny dots on a technical canvas.'),
 E179:b('blueprint',{base:'#f5f8fa',line:'#6c8294',pitch:24,major:8,opacity:.23},'Thin horizontal and vertical drafting gridlines, subtle major subdivisions.'),
 E181:b('blueprint',{base:'#fffcf5',line:'#819cb5',pitch:14,major:4,opacity:.42},'Classic light graph paper with visible minor and major grid subdivisions.'),
 E182:b('pinstripes',{base:'#f1f1ec',line:'#b9b7ae',pitch:9,weight:.5,angle:45},'Fine repeated diagonal hatch lines.'),
 E183:b('crosshatch',{base:'#ede8dc',line:'#827968',pitch:12,opacity:.23},'Two actual intersecting diagonal line directions.'),
 E184:b('checkerboard',{base:'#fafafa',line:'#e6e8eb',pitch:24},'Alternating low-contrast conic-gradient cells.'),
 E185:b('blueprint',{base:'#123e6a',line:'#e3faff',pitch:20,major:5,opacity:.38},'White/cyan-tinted drafting lattice on deep cobalt.'),
 E188:b('concentric',{base:'#0d2028',line:'#306d73',pitch:42,weight:1,x:50,y:62},'Fine concentric static radar contours behind authored preview content; no expanding animation claim.'),
 E193:e('crt-surface',{base:'#102c24',line:'#06190e',spacing:3,strength:.25},['shape','card','container'],'Actual fine phosphor-like repeated horizontal scanlines.'),
 E197:b('sunburst',{base:'#f7df92',line:'#dc954e',angle:12,width:26,x:50,y:60},'Alternating broad conic ray wedges.'),
 E331:e('crisp-text-shadow',{color:'#0b1728',x:0,y:4,blur:9,opacity:.45},['heading','text','link','quote'],'Soft editorial text shadow with no replacement of the headline.'),
});
// These do not count as exact source routes. Existing concepts are offered only with their scope honestly displayed.
export const EXTRA_EFFECT_SOURCE_HELD=Object.freeze({
 E023:{relatedPreset:'filter-chain',reason:'Normalized grayscale is the existing E008 route; no distinct independent automatic logo normalization.'},
 E055:{relatedPreset:'shadow-studio',reason:'Actual modal dialog surface and backdrop required; generic shadow is not modal elevation.'},
 E071:{relatedPreset:'shadow-studio',reason:'Actual tooltip placement/ownership required.'},
 E090:{relatedPreset:'five-point-mesh',reason:'Static radial mesh does not create the source’s oversized blurred ribbons.'},
 E095:{relatedPreset:'link-line-grow',reason:'Requires actual selected navigation state, not hover-only underline.'},
 E107:{relatedPreset:'glass-studio',reason:'Actual floating scroll-following navigation bar not owned by this effect.'},
 E110:{relatedPreset:'prism-glass',reason:'Specular colors approximate diagonal gradient refraction; no exact optical edge behavior.'},
 E113:{relatedPreset:'glass-studio',reason:'Actual liquid refraction not implemented; material candidate partial only.'},
 E119:{relatedPreset:'glass-studio',reason:'Badge target not permitted by existing family; no floating image relationship.'},
 E124:{relatedPreset:'prism-glass',reason:'Current colored edge is not actual prism gradient border across glass.'},
 E126:{relatedPreset:'neumorphic',reason:'Baseline static preset lacks the requested independent configurable matched shadow family; not counted.'},
 E140:{relatedPreset:'modern-polaroid',reason:'No actual rotation of the whole framed photograph; E221 covers static frame.'},
 E153:{relatedPreset:'vignette',reason:'Current background uses elliptical gradient; source specifically circular.'},
 E163:{relatedPreset:'iridescent',reason:'Static foil color bands only; no shimmer.'},
 E171:{relatedPreset:'gradient-text',reason:'Existing baseline fixed style, not counted as another configurable source variant.'},
 E190:{relatedPreset:'halftone-surface',reason:'Uniform dots not graduated-size shading.'},
 E191:{relatedPreset:'paper-matte',reason:'Crossed line texture is not organic fiber speckles.'},
 E192:{relatedPreset:'svg-film-grain',reason:'Grain alone not combined with actual frosted glass.'},
 E195:{relatedPreset:'basket-weave',reason:'Basket weave not a repeating chevron V shape.'},
 E215:{relatedPreset:'double-ring',reason:'Static rings not actual focus-triggered double halo.'},
 E273:{relatedPreset:'capsule-morph',reason:'Current morph effect only native action controls, not thumbnail corner hover.'},
 E315:{relatedPreset:'link-line-grow',reason:'Current left-origin underline retracts left, not exits right.'},
 E327:{relatedPreset:'outlined-text',reason:'Existing fixed baseline; not counted as configurable route.'},
 E330:{relatedPreset:'neon-letters',reason:'Exact semantic duplicate of E077, no inflated second source variant.'},
 E428:{relatedPreset:'crt-surface',reason:'Exact semantic duplicate of E193, no inflated second route.'}
});