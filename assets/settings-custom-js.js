/* S140 user-authored source: inert in the builder. Exact UTF-8 source is linked
 * only from explicitly opted-in static export pages. Never evaluate this code,
 * never treat syntax or a stored checkbox as a security guarantee.
 */
export const CUSTOM_JS_MAX_BYTES=32768;
export const CUSTOM_JS_SETTING={id:'S140',status:'available',reason:'Static export only: explicitly include your own JavaScript in scripts/global-custom.js. The builder and Preview never execute it or fetch its dependencies. It runs in visitor browsers after export; authored code may affect page behavior or make requests if allowed by the site CSP. Use only trusted source you have rights to use.',controls:[
 {key:'enabled',label:'Include JavaScript in static export',type:'checkbox',default:false},
 {key:'acknowledged',label:'I understand this authored code executes in exported visitor pages, not Preview',type:'checkbox',default:false},
 {key:'source',label:'JavaScript source (export only)',type:'textarea',default:'',maxLength:CUSTOM_JS_MAX_BYTES}
]};
export function validateCustomJsSetting(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!['enabled','acknowledged','source'].includes(k)))throw Error('Invalid custom JavaScript setting.');
 const config={enabled:value.enabled??false,acknowledged:value.acknowledged??false,source:value.source??''};
 if(typeof config.enabled!=='boolean'||typeof config.acknowledged!=='boolean'||typeof config.source!=='string'||config.source.includes('\0')||new TextEncoder().encode(config.source).length>CUSTOM_JS_MAX_BYTES)throw Error('Custom JavaScript must contain at most 32 KiB of source without NUL bytes.');
 if(config.enabled&&(!config.acknowledged||!config.source.trim()))throw Error('Provide source and acknowledge that it executes only in exported visitor pages.');
 return config;
}
export function customJsSettingsOutput(ctx={}){
 const config=ctx.settings?.S140;if(!config||ctx.mode!=='export')return {};
 const s=validateCustomJsSetting(config);if(!s.enabled)return {};
 // Exact source bytes, separate file. No interpolation into HTML, no parsing
 // through a browser DOM, no Function/eval, no script fetch by ZeroScript.
 const files=new Map([['scripts/global-custom.js',s.source]]);
 if(ctx.record?.i===0)files.set('CUSTOM-CODE.txt','This static package contains author-supplied JavaScript in scripts/global-custom.js. ZeroScript did not execute or validate its behavior. Review it before serving this package. The existing website CSP setting, if enabled, remains in effect and can prevent some browser requests.\n');
 return {files,customScriptPath:'scripts/global-custom.js'};
}