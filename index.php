<?php
// Local editor module URLs are content-addressed as a complete import graph.
// A top-level version alone would still permit stale transitive dependencies.
header('Cache-Control: no-store, max-age=0');
header('Pragma: no-cache');
$editorImports=[];
foreach(glob(__DIR__.'/assets/*.js')?:[] as $file){
    $name=basename($file);
    if(!preg_match('/\A[A-Za-z0-9_-]+\.js\z/D',$name))continue;
    $hash=hash_file('sha256',$file);
    if($hash===false)continue;
    $url='./assets/'.$name;
    $editorImports[$url]=$url.'?v='.$hash;
}
ksort($editorImports,SORT_STRING);
$editorEntry=$editorImports['./assets/editor.js']??'./assets/editor.js';
$editorCssHash=hash_file('sha256',__DIR__.'/assets/editor.css');
$editorCss='./assets/editor.css'.($editorCssHash!==false?'?v='.$editorCssHash:'');
$editorMap=json_encode(['imports'=>$editorImports],JSON_UNESCAPED_SLASHES|JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT|JSON_THROW_ON_ERROR);
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="color-scheme" content="dark">
  <meta name="referrer" content="no-referrer">
  <title>ZeroScript — Visual Website Editor</title>
  <link rel="stylesheet" href="<?= htmlspecialchars($editorCss,ENT_QUOTES,'UTF-8') ?>">
  <script type="importmap"><?= $editorMap ?></script>
  <script>window.addEventListener('error',function(event){if(event.target&&event.target.id==='editor-module'){const status=document.getElementById('status');if(status)status.textContent='Editor module failed to load. Reload the local page; if it persists, check the local service.';}},true);</script>
  <script id="editor-module" type="module" src="<?= htmlspecialchars($editorEntry,ENT_QUOTES,'UTF-8') ?>"></script>
</head>
<body>
<div class="editor-shell">
  <header class="topbar" aria-label="Editor toolbar">
    <div class="topbar-group topbar-project">
      <div class="brand" aria-label="ZeroScript"><svg class="brand-symbol" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v5L9 16h11v4H4v-5L15 8H4z" fill="currentColor"/></svg><span>ZeroScript</span></div>
      <span class="toolbar-divider" aria-hidden="true"></span>
      <label class="sr-only" for="project-select">Current project</label>
      <select id="project-select" class="project-select" title="Choose a local project"><option value="">Loading projects…</option></select>
      <button id="new-project" class="tool-button icon-only" type="button" title="New project" aria-label="New project"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>
      <button id="delete-project" class="tool-button icon-only danger-control" type="button" title="Delete project" aria-label="Delete current project"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10 10v7M14 10v7"/></svg></button>
    </div>
    <div class="topbar-group topbar-tools">
      <button id="undo" class="tool-button icon-only" type="button" title="Undo (Ctrl+Z)" aria-label="Undo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6 3 12l6 6M3 12h11a5 5 0 0 1 5 5v1"/></svg></button>
      <button id="redo" class="tool-button icon-only" type="button" title="Redo (Ctrl+Y)" aria-label="Redo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6 6 6-6 6M21 12H10a5 5 0 0 0-5 5v1"/></svg></button>
      <span class="toolbar-divider" aria-hidden="true"></span>
      <label class="snap-control" title="Enable magnetic snapping"><input type="checkbox" id="snap-toggle" checked><span class="snap-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 14V7a3 3 0 0 1 3-3h2v6H8v4a4 4 0 0 0 8 0v-4h-2V4h2a3 3 0 0 1 3 3v7a7 7 0 0 1-14 0Z"/><path d="M5 10h3m8 0h3"/></svg></span><span>Snap</span></label>
      <span class="toolbar-divider responsive-divider" aria-hidden="true"></span>
      <label class="tool-select" for="viewport-width" title="Canvas viewport width"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M8 22h8M12 19v3"/></svg><span class="sr-only">Viewport width</span><select id="viewport-width"><option value="320">320 px</option><option value="390">390 px</option><option value="768">768 px</option><option value="1024">1024 px</option><option value="1440" selected>1440 px</option><option value="1920">1920 px</option></select></label>
      <label class="tool-select zoom-control" for="zoom" title="Canvas zoom"><span class="sr-only">Zoom</span><select id="zoom"><option value="fit" selected>Fit</option><option value="25">25%</option><option value="50">50%</option><option value="75">75%</option><option value="100">100%</option><option value="125">125%</option><option value="150">150%</option><option value="200">200%</option></select></label>
    </div>
    <span id="zen-project-name" aria-label="Current project"></span><div class="topbar-group topbar-actions"><button id="zen-exit" class="tool-button" type="button" aria-pressed="false" aria-keyshortcuts="Control+Shift+F" title="Exit focus canvas (Ctrl+Shift+F)" hidden disabled>Exit focus</button>
      <button id="save-project" class="tool-button" type="button" title="Save project (Ctrl+S)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h12l4 4v14H3V3h2Z"/><path d="M7 3v6h10V3M7 21v-8h10v8"/></svg><span>Save</span></button>
      <button id="editor-commands" class="tool-button" type="button" title="Search commands (Ctrl+K)" aria-keyshortcuts="Control+K Meta+K" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/></svg><span>Commands</span></button><button id="website-settings" class="tool-button" type="button" title="Website settings"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16M8 4v6M16 9v6M10 14v6"/></svg><span>Settings</span></button><button id="preview" class="tool-button" type="button" title="Preview the current website"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4zM10 9l5 3-5 3z"/></svg><span>Preview</span></button>
      <button id="export" class="tool-button primary-button" type="button" title="Export editable website files"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></svg><span>Export</span></button>
    </div>
  </header>
  <main class="editor-workspace">
    <aside id="workspace-library" class="left-sidebar" aria-label="Workspace panels"><div id="workspace-library-resize" class="zs-dock-resize" role="separator" aria-label="Resize library" aria-orientation="vertical" aria-controls="workspace-library" tabindex="0"></div>
      <input class="panel-radio" type="radio" name="workspace-panel" id="view-elements" checked>
      <input class="panel-radio" type="radio" name="workspace-panel" id="view-layers">
      <input class="panel-radio" type="radio" name="workspace-panel" id="view-pages">
      <nav class="sidebar-tabs" aria-label="Workspace view">
        <label for="view-elements" title="Element library"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M17 14v6m-3-3h6"/></svg><span>Elements</span></label>
        <label for="view-layers" title="Page layers"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5"/></svg><span>Layers</span></label>
        <label for="view-pages" title="Pages and project settings"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8l4 4v14H6V3zM14 3v5h4M9 12h6m-6 4h6"/></svg><span>Pages</span></label>
      </nav>
      <section class="sidebar-panel catalogue-panel" data-panel="elements" aria-label="Element library">
        <div class="panel-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 4 4"/></svg><label class="sr-only" for="catalog-search">Search elements</label><input type="search" id="catalog-search" placeholder="Find an element…" autocomplete="off"></div>
        <div id="catalog-list" class="catalogue-list" aria-label="Available elements"></div>
      </section>
      <section class="sidebar-panel layers-panel" data-panel="layers" aria-label="Page layers"><div id="layers-list" class="layer-list" aria-label="Layers"></div></section>
      <section class="sidebar-panel pages-panel" data-panel="pages" aria-label="Project and pages">
        <div class="section-block"><h2>Project</h2><label class="field-row" for="project-name"><span>Name</span><input id="project-name" type="text" maxlength="120" autocomplete="off" placeholder="Project name"></label><div class="project-backup-actions"><button id="download-project-backup" class="tool-button" type="button" title="Download all editable project data" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></svg><span>Download backup</span></button><button id="brand-palette" class="tool-button" type="button">Brand palette</button><button id="project-assets" class="tool-button" type="button" title="Review embedded project media references">Project assets</button><button id="project-revision-history" class="tool-button" type="button" title="Review the last 30 committed revisions">Revision history</button><button id="import-project-backup" class="tool-button" type="button" title="Import a backup as a new editable project" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4m-5 5 5-5 5 5M4 16v5h16v-5"/></svg><span>Import backup</span></button><button id="local-datasets" type="button" class="tool-button">Local datasets</button><button id="import-local-html" type="button" class="tool-button" title="Create a new editable project from selected local HTML">Import local HTML</button><button id="migrate-legacy-project" class="tool-button" type="button">Migrate old project</button><input id="project-backup-file" type="file" accept=".zeroscript.json,.json,application/json" hidden></div></div>
        <div class="section-block">
          <details class="zs-health-panel" id="project-time"><summary>Local editing time</summary><p>Opt in per project. Counts only while visible and focused, with recent editor input within 60 seconds. Reload starts paused. This is a local estimate, not historical work time.</p><output id="project-time-value">00:00:00</output><p id="project-time-status">Open a project.</p><div class="zs-time-actions"><button id="project-time-start" class="tool-button compact" type="button" disabled>Start</button><button id="project-time-pause" class="tool-button compact" type="button" disabled>Pause</button><button id="project-time-reset" class="tool-button compact" type="button" disabled>Reset time</button></div></details><details id="project-health" class="zs-health-panel"><summary>Project / page health</summary><div id="project-health-content"></div></details><div class="section-heading"><h2>Pages</h2><button id="new-page" class="tool-button icon-only compact" type="button" title="Add page" aria-label="Add page"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button><button id="duplicate-page" class="tool-button icon-only compact" type="button" title="Duplicate page" aria-label="Duplicate page"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="1"/><path d="M16 8V4H4v12h4"/></svg></button><button id="delete-page" class="tool-button icon-only compact danger-control" type="button" title="Delete page" aria-label="Delete page"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10 10v7M14 10v7"/></svg></button></div>
          <label class="sr-only" for="pages-list">Select page</label><select id="pages-list" size="5" class="page-list" aria-label="Pages"></select><label class="field-row page-name-row" for="page-name"><span>Name</span><input id="page-name" type="text" maxlength="120" autocomplete="off" placeholder="Page name"></label>
        </div>
      </section>
    </aside>
    <section class="canvas-workspace" aria-label="Visual design canvas">
      <div class="canvas-topline"><span class="canvas-context"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 10h16M10 10v10"/></svg><span>Design canvas</span></span><div class="zs-workspace-controls" aria-label="Workspace layout"><button id="workspace-library-toggle" class="tool-button compact" type="button" aria-controls="workspace-library" aria-pressed="true">Library</button><button id="workspace-inspector-toggle" class="tool-button compact" type="button" aria-controls="workspace-inspector" aria-pressed="true">Properties</button><button id="workspace-swap" class="tool-button compact" type="button" aria-pressed="false">Swap docks</button><button id="workspace-reset" class="tool-button compact" type="button">Reset layout</button><button id="snap-options" class="tool-button compact" type="button">Snap options</button><button id="zen-toggle" class="tool-button compact" type="button" aria-pressed="false" aria-keyshortcuts="Control+Shift+F" title="Focus canvas (Ctrl+Shift+F)" disabled>Focus canvas</button><label class="zs-custom-width">Width <input id="custom-viewport-width" type="number" min="200" max="2400" step="1" value="1440" aria-label="Custom canvas viewport width"></label><button id="custom-viewport-apply" class="tool-button compact" type="button">Apply</button></div><span class="canvas-context-label">Free placement</span></div>
      <div id="canvas-viewport" class="canvas-viewport" aria-label="Scrollable canvas">
        <div class="board-stage">
          <div id="canvas-board" class="canvas-board" aria-label="Website page canvas">
            <div id="canvas-empty" class="canvas-empty"><svg viewBox="0 0 40 40" aria-hidden="true"><rect x="5" y="5" width="30" height="30" rx="4" stroke-dasharray="3 3"/><path d="M20 13v14m-7-7h14"/></svg><span>Drag an element onto the canvas</span></div>
          </div>
        </div>
      </div>
    </section>
    <aside id="workspace-inspector" class="right-sidebar" aria-label="Element properties"><div id="workspace-inspector-resize" class="zs-dock-resize" role="separator" aria-label="Resize properties" aria-orientation="vertical" aria-controls="workspace-inspector" tabindex="0"></div>
      <div class="inspector-heading">
        <h2>Properties</h2>
        <div class="inspector-tools" aria-label="Selected element actions">
          <button id="bring-front" class="tool-button icon-only compact" type="button" title="Bring to front" aria-label="Bring to front"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="8" width="13" height="13" rx="1"/><path d="M8 8V3h13v13h-5M11 11l5-5m-5 0h5v5"/></svg></button>
          <button id="send-back" class="tool-button icon-only compact" type="button" title="Send to back" aria-label="Send to back"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="3" width="13" height="13" rx="1"/><path d="M8 8H3v13h13v-5M13 11l-5 5m0-5v5h5"/></svg></button>
          <button id="duplicate-element" class="tool-button icon-only compact" type="button" title="Duplicate element" aria-label="Duplicate element"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="1"/><path d="M16 8V4H4v12h4"/></svg></button>
          <button id="delete-element" class="tool-button icon-only compact danger-control" type="button" title="Delete element" aria-label="Delete element"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10 10v7M14 10v7"/></svg></button>
        </div>
      </div>
      <div class="inspector-scroll">
        <div id="inspector-empty" class="inspector-empty"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 4H4v5M25 4h3v5M4 23v5h5M28 23v5h-5"/><rect x="10" y="10" width="12" height="12" rx="2"/></svg><p>Open or create a project.</p></div>
        <div id="inspector-form" class="inspector-form" aria-label="Selected element properties" hidden></div>
      </div>
    </aside>
  </main>
  <footer class="statusbar"><span id="status" role="status" aria-live="polite">Loading editor…</span><span id="save-status" class="save-status" role="status" aria-live="polite">Loading local workspace</span></footer>
</div>
<dialog id="preview-dialog" class="preview-dialog" aria-labelledby="preview-title">
  <div class="preview-toolbar"><h2 id="preview-title">Website preview</h2><div class="zs-preview-controls"><label>Width <input id="preview-width" type="number" min="280" max="2400" step="1" aria-label="Preview viewport width"></label><button id="preview-apply-width" type="button" class="tool-button compact">Apply</button><button id="preview-refresh" type="button" class="tool-button compact" title="Reload the selected Design page; visitor-local temporary state resets">Refresh</button><span id="preview-measured-width" role="status"></span></div><button id="preview-close" class="tool-button icon-only" type="button" title="Close preview" aria-label="Close preview"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>
  <div class="preview-viewport" aria-label="Scrollable exact-width website preview" tabindex="0"><iframe id="preview-frame" title="Generated website preview" sandbox="allow-scripts" referrerpolicy="no-referrer"></iframe></div>
</dialog>
</body>
</html>
