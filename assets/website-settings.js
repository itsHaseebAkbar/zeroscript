import {LOCAL_INTEGRITY_SETTING} from './settings-local-integrity.js';
import {PHP_HONEYPOT_SETTING} from './settings-php-honeypot.js';
import {OPTIONAL_SCRIPT_SETTINGS,optionalScriptPlan,optionalScriptGateOutput} from './settings-optional-script-consent.js';
/* Project-wide settings: exact source routes, typed optional fields, legacy absence preserved. */
import {SETTINGS_SOURCE} from './settings-source.js';
import * as interaction from './settings-interaction.js';
import * as design from './settings-design.js';
import * as site from './settings-site.js';
import * as performance from './settings-performance.js';
import * as developer from './settings-developer.js';
import * as tokens from './settings-design-tokens.js';
import * as entrance from './settings-viewport-entrance.js';
import * as widgets from './settings-site-widgets.js';
import * as packageMode from './settings-package-mode.js';
import * as font from './settings-font.js';
import * as media from './settings-media-derivatives.js';
import * as rss from './settings-rss.js';
import * as shared from './shared-site-layout.js';
import * as pruning from './settings-css-pruning.js';
import * as runtimePruning from './settings-runtime-pruning.js';
export {runtimePruningEnabled,compilePrunedRuntime} from './settings-runtime-pruning.js';
import * as customHtml from './settings-custom-html.js';
import * as customCss from './settings-custom-css.js';
import * as customJs from './settings-custom-js.js';
import * as svg from './settings-svg.js';
import * as minifier from './settings-minifier.js';
import * as targets from './settings-export-targets.js';
export {cssNamingStrategy,pageCssClass,nodeClassPlan,createUtilityCompiler,webComponentsPackage} from './settings-export-targets.js';
export {prepareSvgForExport,decodeCanonicalSvgData,verifyStaticSvgFile,SAFE_SVG_PREFIX} from './settings-svg.js';
export {cssPruningEnabled,compilePrunedStyles} from './settings-css-pruning.js';
export {fontDesignCss,verifyLocalFontData,verifyLocalFontFile,LOCAL_FONT_FAMILY} from './settings-font.js';
export {prepareMediaDerivatives,applyMediaDerivativeElement} from './settings-media-derivatives.js';
export {projectWithMasterSections,masterSectionPlan} from './shared-site-layout.js';
export {globalColorPalette,validateColorTokenProject,COLOR_TOKEN_IDS,COLOR_BINDING_PROPERTIES,Z_TIER_IDS,resolveGlobalDesignStyle,linkedColorCss,withDefaultColorBindings,bindColorToken,unlinkColorToken,resolveGlobalZIndex,assignZTier,unassignZTier,compareGlobalZ,DESIGN_EDITOR_OVERLAY_Z} from './settings-design-tokens.js';
export {viewportMotionAttributes} from './settings-viewport-entrance.js';
export {projectForPackageMode} from './settings-package-mode.js';
const groups=[interaction.INTERACTION_SETTINGS,design.DESIGN_SETTINGS,site.SITE_SETTINGS,performance.PERFORMANCE_SETTINGS,developer.DEVELOPER_SETTINGS].flat();
const byId=new Map(groups.map(d=>[d.id,d]));
if(byId.size!==150||groups.length!==150||SETTINGS_SOURCE.length!==150)throw Error('Incomplete or duplicate website settings catalogue');
const replacements=[...tokens.DESIGN_TOKEN_SETTINGS,entrance.VIEWPORT_ENTRANCE_SETTING,...widgets.SITE_WIDGET_SETTINGS,...packageMode.PACKAGE_MODE_SETTINGS,...font.FONT_SETTINGS,...media.MEDIA_DERIVATIVE_SETTINGS,rss.RSS_SETTING,...shared.MASTER_SECTION_SETTINGS,pruning.CSS_PRUNING_SETTING,runtimePruning.RUNTIME_PRUNING_SETTING,...customHtml.CUSTOM_HTML_SETTINGS,customCss.CUSTOM_CSS_SETTING,customJs.CUSTOM_JS_SETTING,...svg.SVG_SETTINGS,minifier.MINIFICATION_SETTING,...targets.EXPORT_TARGET_SETTINGS,LOCAL_INTEGRITY_SETTING,PHP_HONEYPOT_SETTING,...OPTIONAL_SCRIPT_SETTINGS];for(const d of replacements){if(byId.get(d.id)?.status!=='unsupported')throw Error('Unexpected setting replacement '+d.id);byId.set(d.id,{...d,reason:d.reason||d.description});}
export const WEBSITE_SETTINGS=SETTINGS_SOURCE.map(source=>{const d=byId.get(source.id);if(!d)throw Error('Missing '+source.id);return {...source,...d,label:source.label,description:source.description,category:source.category,...(source.id==='S050'?{reason:'Configures the four named editor viewport widths, actual cascading typed per-element visual breakpoint overrides, and Preview/export thresholds. Base geometry remains independently editable.'}:{}),...(source.id==='S122'?{controls:d.controls.map(c=>c.key==='elementId'?{...c,type:'element'}:c)}:{})};});
export const SETTING_MAP=new Map(WEBSITE_SETTINGS.map(s=>[s.id,s]));
const optionValue=o=>Array.isArray(o)?o[0]:typeof o==='object'?o.value:o;
export const optionsFor=(field,project)=>field.type==='page'?[['','Choose page'],...(project?.pages||[]).map(p=>[p.id,p.name])]:field.type==='container'?[['','Choose master container'],...shared.masterSectionCandidates(project).map(c=>[c.id,c.label])]:field.type==='element'?[['','Automatic'],...(project?.pages||[]).flatMap(p=>p.elements.filter(e=>['image','figure'].includes(e.type)).map(e=>[e.id,p.name+' · '+e.name]))]:(field.options||[]).map(o=>[optionValue(o),Array.isArray(o)?o[1]:typeof o==='object'?o.label:o]);
export function validateSetting(id,value,project){
 const def=SETTING_MAP.get(id);if(!def||def.status!=='available'||def.action||!value||Array.isArray(value)||typeof value!=='object')throw Error('Unsupported website setting '+id);
 const controls=new Map((def.controls||[]).map(c=>[c.key,c]));for(const key of Object.keys(value))if(!controls.has(key))throw Error(id+' has an unsupported field');
 const out={};for(const f of controls.values()){
  let v=Object.hasOwn(value,f.key)?value[f.key]:f.default;
  if(f.type==='checkbox'){if(typeof v!=='boolean')throw Error(f.label+' must be on or off');}
  else if(f.type==='number'){if(typeof v!=='number'||!Number.isFinite(v)||v<(f.min??-100000)||v>(f.max??100000))throw Error(f.label+' must be in range');}
  else if(f.type==='color'){if(typeof v!=='string'||!/^#[0-9a-f]{6}$/i.test(v))throw Error(f.label+' must be a six digit hex color');}
  else if(f.type==='select'||f.type==='page'||f.type==='element'||f.type==='container'){if(!optionsFor(f,project).some(o=>o[0]===v))throw Error(f.label+' has an unsupported choice');}
  else if(f.type==='font'){if(typeof v!=='string'||v.length>(f.maxLength||1900000))throw Error('Local font data exceeds bounds');}
  else if(f.type==='image'){if(typeof v!=='string'||v.length>(f.maxLength||1900000)||v&&!/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(v)||v&&f.mime&&!v.startsWith('data:'+f.mime+';'))throw Error(f.label+' must be an embedded local image');}
  else{if(typeof v!=='string'||new TextEncoder().encode(v).length>(f.maxLength||2000)||v.includes('\0'))throw Error(f.label+' is too long or invalid');}
  out[f.key]=v;
 }
 if(id==='S054')font.validateLocalFontSetting(out);
 if(['S136','S137','S138'].includes(id))customHtml.validateCustomHtmlSetting(id,out);
 if(id==='S139'){const result=customCss.validateCustomCssSetting(out);if(!result.ok)throw Error(result.reason);}
 if(id==='S140')customJs.validateCustomJsSetting(out);
 if(id==='S089'&&out.enabled)rss.validateRssSetting(project,{...(project.settings||{}),S089:out});
 if(['S111','S112'].includes(id)&&out.enabled){const plan=shared.masterSectionPlan(project,{...(project.settings||{}),[id]:out});if(plan.issues.length)throw Error(plan.issues.map(x=>x.reason).join(' '));}
 if(['S106','S107'].includes(id)&&out.enabled){const draft={...(project?.settings||{}),[id]:out};packageMode.activePackageMode(draft,project);}
 return out;
}
export function settingDefaults(def,project){return validateSetting(def.id,Object.fromEntries((def.controls||[]).map(c=>[c.key,c.default])),project);}
export function normalizeSettings(project){const out={};for(const [id,v] of Object.entries(project?.settings||{}))out[id]=validateSetting(id,v,project);return out;}
export function applySiteSetting(project,id,values){const candidate={...(project.settings||{})};if(values===null)delete candidate[id];else candidate[id]=validateSetting(id,values,project);const draft={...project,settings:candidate};validateScopedSettings(candidate,project.id);if(candidate.S089?.enabled)rss.validateRssSetting(draft,candidate);const plan=shared.masterSectionPlan(draft,candidate);if(plan.issues.length)throw Error(plan.issues.map(x=>x.reason).join(' '));if(['S136','S137','S138'].some(k=>candidate[k]?.enabled))customHtml.customHtmlSettingsOutput({mode:'export',settings:candidate});if(Object.keys(candidate).length)project.settings=candidate;else delete project.settings;}
export function referencedElementBySettings(project,ids){for(const [id,v] of Object.entries(project.settings||{})){const d=SETTING_MAP.get(id);if(d?.controls?.some(c=>['element','container'].includes(c.type)&&ids.includes(v[c.key])))return id;}return '';}
export function referencedBySettings(project,pageId){if(project.settings?.S089?.enabled&&rss.parseRssEntries(project,project.settings.S089.entries).some(x=>x.pageId===pageId))return 'S089';for(const [id,v] of Object.entries(project.settings||{})){const d=SETTING_MAP.get(id);if(d?.controls?.some(c=>c.type==='page'&&v[c.key]===pageId))return id;}return '';}
export function validateScopedSettings(settings={},projectId='site'){optionalScriptPlan(settings,projectId);if(settings.S095?.enabled&&settings.S145?.format==='react-vite')throw Error('S095 requires final static package bytes, not unbuilt React source.');if(settings.S100?.enabled&&settings.S145?.format!=='php-mariadb')throw Error('S100 requires the local PHP/MariaDB form target.');return true;}
export function settingsOutput(ctx){validateScopedSettings(ctx.settings,ctx.project?.id);const optional=optionalScriptGateOutput(ctx),result={head:'',preludeCss:'',css:'',before:'',after:'',script:'',headScript:'',customBodyStart:'',customBodyEnd:'',customScriptPath:'',files:new Map(),htmlAttrs:{},aliasFiles:[],transforms:[],runtimeModules:[]};
 for(const [compile,defs,moduleId] of [[interaction.interactionSettingsOutput,interaction.INTERACTION_SETTINGS,'interaction'],[design.designSettingsOutput,design.DESIGN_SETTINGS,'design'],[site.siteSettingsOutput,site.SITE_SETTINGS,'site'],[performance.performanceSettingsOutput,performance.PERFORMANCE_SETTINGS,'performance'],[developer.developerSettingsOutput,developer.DEVELOPER_SETTINGS,'developer'],[tokens.designTokenSettingsOutput,tokens.DESIGN_TOKEN_SETTINGS,'tokens'],[ctx=>entrance.viewportEntranceOutput(ctx.settings,ctx.mode),[entrance.VIEWPORT_ENTRANCE_SETTING],'entrance'],[widgets.siteWidgetSettingsOutput,widgets.SITE_WIDGET_SETTINGS,'widgets'],[packageMode.packageModeSettingsOutput,packageMode.PACKAGE_MODE_SETTINGS,'packageMode'],[font.fontSettingsOutput,font.FONT_SETTINGS,'font'],[media.mediaDerivativeSettingsOutput,media.MEDIA_DERIVATIVE_SETTINGS,'media'],[rss.rssSettingsOutput,[rss.RSS_SETTING],'rss'],[customHtml.customHtmlSettingsOutput,customHtml.CUSTOM_HTML_SETTINGS,'customHtml'],[customCss.customCssSettingsOutput,[customCss.CUSTOM_CSS_SETTING],'customCss'],[customJs.customJsSettingsOutput,[customJs.CUSTOM_JS_SETTING],'customJs']]){if(!defs.some(d=>Object.hasOwn(ctx.settings||{},d.id)))continue;const compiledContext=moduleId==='site'&&optional.suppressOriginalPrivacy?{...ctx,settings:{...ctx.settings,S091:{...ctx.settings.S091,enabled:false},S093:{...ctx.settings.S093,enabled:false}}}:ctx;const out=compile(compiledContext)||{};if(moduleId==='customJs'&&optional.suppressDirectCustomScript)out.customScriptPath='';if(out.script)result.runtimeModules.push({id:moduleId,source:out.script});for(const k of ['head','preludeCss','css','before','after','script','headScript','customBodyStart','customBodyEnd','customScriptPath'])if(out[k])result[k]+=(result[k]?'\n':'')+out[k];Object.assign(result.htmlAttrs,out.htmlAttrs||{});if(out.title!==undefined)result.title=out.title;for(const [k,v] of out.files||[])result.files.set(k,v);result.aliasFiles.push(...(out.aliasFiles||[]));if(out.transformDocument)result.transforms.push(out.transformDocument);}
 if(optional.suppressOriginalPrivacy){for(const k of ['after','css','script'])if(optional[k])result[k]+=(result[k]?'\n':'')+optional[k];if(optional.script)result.runtimeModules.push({id:'optional-script-consent',source:optional.script});}return result;}
export const applyDesignDefaults=(el,settings)=>design.applyDesignDefaults?.(el,settings)||el;
export const applyDesignPageDefaults=(page,settings)=>design.applyDesignPageDefaults?.(page,settings)||page;
export const designBreakpoints=settings=>design.designBreakpoints?.(settings)||null;
export const designMotionDefaults=(id,settings)=>design.designMotionDefaults?.(id,settings)||{};
export const applyPerformanceElement=(node,element,ctx)=>performance.applyPerformanceElement?.(node,element,ctx);
export const performanceScriptPlacement=settings=>performance.performanceScriptPlacement?.(settings)||'head-defer';
export const removePerformanceHtmlComments=(doc,settings)=>performance.removePerformanceHtmlComments?.(doc,settings);
export function settingsPackage(files,ctx){developer.developerPackage(files,ctx);performance.performancePackage?.(files,ctx);const report=minifier.minifyGeneratedPackage(files,ctx.settings);if(report.enabled)files.set('minification-report.json',JSON.stringify(report,null,2));return files;}