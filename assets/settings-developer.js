/* Safe, local export controls. Arbitrary injection/provider options remain explicit prerequisites. */
const no=(id,reason)=>({id,status:'unsupported',reason,controls:[]});
const yes=(id,reason,controls=[],extra={})=>({id,status:'available',reason,controls,...extra});
const bool=(key,label,def=true)=>({key,label,type:'checkbox',default:def});
const text=(key,label,def='',maxLength=120)=>({key,label,type:'text',default:def,maxLength});
export const DEVELOPER_SETTINGS=[
 no('S136','Arbitrary head injection requires a separate trusted code workflow.'),
 no('S137','Arbitrary body injection is not part of the safe static compiler.'),
 no('S138','Arbitrary body-end injection is not part of the safe static compiler.'),
 no('S139','Arbitrary global CSS can load remote URLs. Typed styles and settings are available instead.'),
 no('S140','Arbitrary JavaScript execution is not enabled in the local editor.'),
 no('S141','Google analytics/tag manager needs a network provider integration.'),
 no('S142','Analytics providers need their own consent and endpoint integration; no tracking is loaded.'),
 no('S143','Advertising pixels are external tracking integrations; not available.'),
 no('S144','Alternate class naming strategies require a compiler selector migration. Scoped deterministic class names are already generated.'),
 no('S145','Vanilla editable HTML/CSS/JS is the current target; alternate framework, SCSS and component targets are not implemented.'),
 yes('S146','Export only: formats document boundaries with safe line breaks; leaves authored text intact.',[bool('enabled','Readable HTML document boundaries')]),
 yes('S147','Export only: agency name in generated README and optional generator comment.',[text('brand','Agency / author','ZeroScript',120)]),
 yes('S148','Export only: authored version and generated UTC build date in build-info.json and README.',[text('version','Version','1.0.0',64)]),
 yes('S149','Export only: include a Markdown setup and file structure guide in the ZIP.',[bool('enabled','Include README.md')]),
 yes('S150','Portable editable project backup: includes committed settings and embedded assets. This is an action rather than a visitor setting.',[],{action:'backup'})
];
const clean=v=>String(v??'').replace(/[\u0000-\u001f\u007f]/g,' ').slice(0,120);
export function developerSettingsOutput(){return {};}
export function exportReadme(target='static',brand='ZeroScript',version='',date=''){
 const title=clean(brand)||'ZeroScript',stamp=version?'\nVersion: '+clean(version)+'\nBuild UTC: '+date+'\n':'';
 const lead={static:'static website',components:'native Web Components website',php:'local PHP/MariaDB forms starter',react:'editable React / Vite source export'}[target]||'static website';
 const instructions=target==='php'?'See forms/README.md for the local configuration and database setup. Use a dedicated local MariaDB database and scoped credentials; no credentials are bundled. Serve only on loopback using your local PHP server. Preview never submits. No hosted backend is included. Do not open index.html directly to test submission.\n':target==='react'?'Read REACT.md. This package contains editable JSX/Vite source; install the declared dependencies in your own environment and run the documented build. The exporter has not compiled or verified the React build. The React target requires JavaScript; no backend is included.\n':target==='components'?'Open index.html in a browser. Native Web Components use the bundled local components.js; no framework installation, database or build process is required. Semantic content remains available without JavaScript.\n':'Open index.html in a browser. Generated HTML, CSS and JavaScript are editable. No database or build process is required.\n';
 return title+' '+lead+'\n\n'+instructions+'Shared or page-specific assets depend on export settings. Included assets are in assets/ (React: public/assets/ when generated). If author-supplied custom code is included, review CUSTOM-CODE.txt before serving.\n'+stamp;
}
export function developerPackage(files,{settings,target='static'}){
 const brand=clean(settings.S147?.brand||'ZeroScript'),version=clean(settings.S148?.version||''),date=new Date().toISOString();
 if(settings.S146?.enabled){for(const [name,data] of files){if(name.endsWith('.html')&&typeof data==='string')files.set(name,data.replace('</head><body','</head>\n<body').replace('</body></html>','</body>\n</html>\n'));}}
 const notes=exportReadme(target,brand,version,date);
 files.set('README.txt',notes);
 if(settings.S148&&version)files.set('build-info.json',JSON.stringify({version,generatedAt:date,brand},null,2)+'\n');
 if(settings.S149?.enabled)files.set('README.md','# '+brand.replace(/[#<>]/g,'')+' - export guide\n\n'+notes+(target==='react'?'\n- REACT.md: build and dependency instructions\n- src/: editable JSX\n- public/: packaged local media and runtime files\n':target==='php'?'\n- forms/README.md: mandatory local configuration\n- forms/: local PHP form endpoints and SQL setup\n- index.html: authored site entry\n- assets/: bundled media\n':'\n- index.html: entry page\n- Other HTML files: authored pages\n- styles.css: shared styles\n- script.js or page-script-*.js: local behavior (only when needed)\n- assets/: bundled media (when authored)\n'));
 return files;
}