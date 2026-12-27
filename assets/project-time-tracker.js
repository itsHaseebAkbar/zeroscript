const PREFIX='zeroscript.editor-time.v1:',IDLE=60000,MAX_TICK=2500,MAX_TIME=10*365*86400000;
const idOk=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(id);
const bounded=n=>Number.isFinite(n)?Math.max(0,Math.min(MAX_TIME,Math.floor(n))):0;
export function createActiveEditingTimer({now=()=>performance.now(),eligible=()=>true,storage=null}={}){
 let id=null,total=0,pending=0,running=false,last=0,lastActivity=0,wasEligible=false,storageOk=!!storage;const memory=new Map();
 const read=key=>{if(!storageOk)return memory.get(key)||0;try{return bounded(Number(storage.getItem(PREFIX+key)||0));}catch{storageOk=false;return memory.get(key)||0;}};
 const safeNow=()=>{const t=now();return Number.isFinite(t)?Math.max(last,t):last;};
 const flush=()=>{if(!id||!pending)return;const delta=pending;pending=0;if(storageOk)try{const fresh=bounded(read(id)+delta);if(!storageOk)throw Error('Storage unavailable');storage.setItem(PREFIX+id,String(fresh));total=fresh;memory.set(id,total);return;}catch{storageOk=false;}total=bounded(total+delta);memory.set(id,total);};
 const snapshot=()=>({projectId:id,elapsedMs:bounded(total+pending),running,active:running&&!!eligible()&&safeNow()-lastActivity<IDLE,storageOk});
 const tick=()=>{const t=safeNow(),allowed=!!eligible();if(running&&allowed&&wasEligible&&t>=last){const active=Math.min(t-last,MAX_TICK,Math.max(0,lastActivity+IDLE-last));pending=bounded(pending+active);}last=t;wasEligible=allowed;flush();return snapshot();};
 return {tick,snapshot,
 setProject(next){const key=idOk(next)?next:null;if(id===key)return snapshot();if(id)tick();running=false;pending=0;id=key;total=id?read(id):0;last=safeNow();lastActivity=last;wasEligible=false;return snapshot();},
 start(){if(!id)return snapshot();if(!running){last=safeNow();lastActivity=last;wasEligible=!!eligible();running=true;}return snapshot();},
 pause(){tick();running=false;wasEligible=false;return snapshot();},
 activity(){if(running&&eligible()){tick();lastActivity=safeNow();wasEligible=true;}return snapshot();},
 reset(){running=false;pending=0;total=0;last=safeNow();lastActivity=last;wasEligible=false;if(id)memory.set(id,0);if(id&&storageOk)try{storage.setItem(PREFIX+id,'0');}catch{storageOk=false;}return snapshot();}
 };
}
export function formatActiveTime(ms){const s=Math.floor(ms/1000),h=Math.floor(s/3600),m=Math.floor(s/60)%60;return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')+':'+String(s%60).padStart(2,'0');}
export function mountProjectTimeTracker(doc,win,{canCount=()=>true,confirmReset=()=>win.confirm('Reset the local active editing estimate for this project?')}={}){
 let storage=null;try{storage=win.localStorage}catch{}const timer=createActiveEditingTimer({now:()=>win.performance.now(),eligible:()=>!doc.hidden&&doc.hasFocus()&&canCount(),storage});
 const output=doc.getElementById('project-time-value'),status=doc.getElementById('project-time-status'),start=doc.getElementById('project-time-start'),pause=doc.getElementById('project-time-pause'),reset=doc.getElementById('project-time-reset');let interval=null;
 const paint=()=>{const s=timer.snapshot();output.textContent=formatActiveTime(s.elapsedMs);status.textContent=!s.projectId?'Open a project.':(s.running?(s.active?'Counting recent active editing.':'Paused automatically: idle, hidden, unfocused or outside editing.'):'Paused. Start explicitly to count this session.')+(s.storageOk?' Saved only in this browser.':' Local storage unavailable; this estimate is session-only.');start.disabled=!s.projectId||s.running;pause.disabled=!s.running;reset.disabled=!s.projectId;};
 const stop=()=>{if(interval!==null){win.clearInterval(interval);interval=null;}};
 const sync=()=>{timer.tick();paint();};
 start.onclick=()=>{timer.start();if(interval===null)interval=win.setInterval(sync,1000);paint();};
 pause.onclick=()=>{timer.pause();stop();paint();};reset.onclick=()=>{if(confirmReset()){timer.reset();stop();paint();}};
 const activity=e=>{if(e.isTrusted&&e.target?.closest?.('.editor-shell,.zs-settings-dialog'))timer.activity();};
 for(const event of ['pointerdown','keydown','wheel'])doc.addEventListener(event,activity,{capture:true,passive:true});
 doc.addEventListener('visibilitychange',sync);win.addEventListener('focus',sync);win.addEventListener('blur',sync);win.addEventListener('pagehide',()=>{timer.pause();stop();paint();});
 paint();return {setProject(id){if(timer.snapshot().projectId!==id){timer.setProject(id);stop();paint();}},snapshot:()=>timer.snapshot()};
}
