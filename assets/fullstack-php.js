/* Local PHP/MariaDB static-site form starter. Explicit opt-in only.
 * Does not create a database, deploy, collect data, or run a service.
 */
const ID=/^[A-Za-z0-9_-]{1,64}$/;const safeId=v=>typeof v==='string'&&ID.test(v);
const cleanText=(v,f,max=160)=>typeof v==='string'&&v.trim()?v.trim().slice(0,max):f;
const supported=new Set(['input','textarea','select','checkbox']);const nativeFields=new Set(['input','textarea','select','checkbox','radio-group','checklist','range','color-picker','file-input']);
const copy=v=>typeof structuredClone==='function'?structuredClone(v):JSON.parse(JSON.stringify(v));
export const PHP_FORM_FORMAT='php-mariadb';
export function phpFormsEnabled(settings){return settings?.S145?.format===PHP_FORM_FORMAT;}
function descendant(page,e,ancestor){const map=new Map(page.elements.map(x=>[x.id,x]));let p=e.parentId,seen=new Set();while(p){if(p===ancestor)return true;if(seen.has(p))return false;seen.add(p);p=map.get(p)?.parentId;}return false;}
export function preparePhpForms(project){
 const authored=project?.fullStackForms;if(!Array.isArray(authored)||!authored.length)throw Error('PHP/MariaDB export requires at least one explicitly configured form.');
 if(authored.length>20)throw Error('At most 20 local forms per package.');
 const ids=new Set(),owners=new Set(),forms=[];
 for(const raw of authored){
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).some(k=>!['id','label','pageId','containerId','fieldIds','submitId'].includes(k))||!safeId(raw.id)||ids.has(raw.id)||!safeId(raw.pageId)||!safeId(raw.containerId)||!safeId(raw.submitId)||!Array.isArray(raw.fieldIds)||raw.fieldIds.length<1||raw.fieldIds.length>12)throw Error('Invalid or duplicate local form definition.');
  ids.add(raw.id);const page=project.pages?.find(p=>p.id===raw.pageId);if(!page||!Array.isArray(page.elements))throw Error('Local form page not found.');
  const byId=new Map(page.elements.map(e=>[e.id,e])),container=byId.get(raw.containerId),submit=byId.get(raw.submitId);
  if(container?.type!=='container'||submit?.type!=='button'||submit.content?.href||!descendant(page,submit,container.id))throw Error('A local form requires a real authored container and descendant native button without navigation.');
  const owner=(id)=>raw.pageId+'\u001f'+id;
  for(const k of [raw.containerId,raw.submitId,...raw.fieldIds]){if(typeof k!=='string'||!ID.test(k)||owners.has(owner(k)))throw Error('Form controls cannot be shared or repeated.');owners.add(owner(k));}
  for(const old of forms.filter(f=>f.pageId===raw.pageId)){if(descendant(page,container,old.containerId)||descendant(page,byId.get(old.containerId),container.id))throw Error('Nested bound forms are not permitted.');}
  for(const node of page.elements)if(nativeFields.has(node.type)&&descendant(page,node,container.id)&&!raw.fieldIds.includes(node.id))throw Error('Every native field inside a bound form must be explicitly bound. Move unsupported or unbound controls outside the form.');
  const fields=[];
  for(const [i,key] of raw.fieldIds.entries()){
   const e=byId.get(key);if(!e||!supported.has(e.type)||!descendant(page,e,container.id))throw Error('Each bound field must be a supported descendant of the form container.');
   const c=e.content||{},type=e.type==='input'?(c.inputType||'text'):e.type;if(!['text','email','textarea','select','checkbox'].includes(type))throw Error('Only text, email, textarea, select and checkbox are supported for local submission.');
   const field={elementId:key,key:'f'+String(i+1).padStart(2,'0'),type,label:cleanText(c.label,'Field '+(i+1)),required:c.required===true,maxLength:type==='email'?254:type==='textarea'?2000:type==='text'?300:0};
   if(type==='select'){const options=String(c.itemsText||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);if(!options.length||options.length>50||options.some(x=>x.length>160))throw Error('Local select requires 1–50 options, each at most 160 characters; no options are silently truncated.');field.options=options.map((label,j)=>({value:String(j),label}));}
   fields.push(field);
  }
  forms.push({id:raw.id,label:cleanText(raw.label,container.name||'Local form'),pageId:raw.pageId,containerId:raw.containerId,submitId:raw.submitId,submitLabel:cleanText(submit.content?.text,'Submit',80),fields});
 }
 return forms;
}
/** The existing rendered content node is a section with actual native descendants.
 * Replace it with FORM, preserving every attribute, child and authored geometry.
 * Validation must complete before calling; use exact element-ID→rendered node mapping.
 */
export function bindPhpForm(doc,spec,containerNode,fieldNodeMap,submitNode){
 if(!doc?.createElement||!containerNode||containerNode.tagName!=='SECTION'||!(fieldNodeMap instanceof Map)||!spec||!safeId(spec.id))throw Error('Invalid rendered local form container.');
 const controls=spec.fields.map(f=>{const host=fieldNodeMap.get(f.elementId),node=host?.matches?.('input,textarea,select')?host:host?.querySelector?.('input,textarea,select');if(!node||!containerNode.contains(node))throw Error('Rendered form field is missing.');
  if(f.type==='textarea'&&node.tagName!=='TEXTAREA'||f.type==='select'&&node.tagName!=='SELECT'||['text','email','checkbox'].includes(f.type)&&(node.tagName!=='INPUT'||node.type!==f.type))throw Error('Rendered field type changed.');
  if(f.type==='select'){const values=[...node.options].map(o=>o.value);if(values.length!==f.options.length||values.some((v,i)=>v!==f.options[i].value))throw Error('Rendered select options changed.');}return {f,node};});
 const submit=submitNode?.matches?.('button')?submitNode:submitNode?.querySelector?.('button');if(!submit||!containerNode.contains(submit))throw Error('Rendered native submit control is missing.');
 const bound=new Set(controls.map(x=>x.node));if(containerNode.querySelector?.('form'))throw Error('Nested rendered forms are not permitted.');for(const control of containerNode.querySelectorAll?.('input,textarea,select,button')||[]){if(bound.has(control)||control===submit)continue;if(control.name||control.required||control.tagName==='BUTTON'&&control.type==='submit')throw Error('Unexpected unbound native control inside rendered form.');}const form=doc.createElement('form');for(const a of containerNode.attributes)form.setAttribute(a.name,a.value);
 form.method='post';form.action='forms/form.php?id='+encodeURIComponent(spec.id);form.setAttribute('data-zs-fullstack-form',spec.id);form.setAttribute('aria-label',spec.label);
 for(const {f,node} of controls){node.name=f.key;node.required=f.required;if(f.maxLength)node.maxLength=f.maxLength;if(f.type==='checkbox')node.value='1';}
 submit.type='submit';
 // Keep all authored layout descendants intact. Unbound controls remain local-only.
 while(containerNode.firstChild)form.append(containerNode.firstChild);
 const status=doc.createElement('div');status.className='zs-local-form-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.hidden=true;form.append(status);
 const fallback=doc.createElement('noscript'),a=doc.createElement('a');a.href='forms/form.php?id='+encodeURIComponent(spec.id);a.textContent='Open the local form without JavaScript';fallback.append(a);form.append(fallback);
 containerNode.replaceWith(form);return form;
}
const CLIENT=`/* ZeroScript local-only form client. No analytics or third-party requests. */
(() => {
 "use strict";
 const forms=document.querySelectorAll("form[data-zs-fullstack-form]");
 for(const form of forms){
  if(form.dataset.zsBound)continue;form.dataset.zsBound="true";
  const status=form.querySelector(".zs-local-form-status"),button=form.querySelector('button[type="submit"]');
  let busy=false;
  const say=(text,error=false)=>{if(status){status.hidden=false;status.textContent=text;status.dataset.error=error?"true":"false";}};
  form.addEventListener("submit",async e=>{
   e.preventDefault();if(busy||!form.reportValidity())return;
   if(!/^https?:$/.test(location.protocol)){say("Open this website through its local XAMPP server before submitting.",true);return;}
   busy=true;if(button)button.disabled=true;say("Saving locally...");
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
   try{
    const formId=form.dataset.zsFullstackForm,url=new URL("forms/api.php",document.baseURI);
    if(url.origin!==location.origin)throw Error("Local endpoint origin mismatch.");
    url.searchParams.set("action","token");url.searchParams.set("form",formId);
    const response=await fetch(url,{credentials:"same-origin",cache:"no-store",redirect:"error",signal:controller.signal,headers:{Accept:"application/json"}});
    const token=await response.json();if(!response.ok||typeof token.csrf!=="string")throw Error("Local form token could not be acquired.");
    const values={};for(const [k,v] of new FormData(form)){if(/^f[0-9]{2}$/.test(k)&&typeof v==="string")values[k]=v;}
    url.searchParams.delete("form");url.searchParams.set("action","submit");
    const result=await fetch(url,{method:"POST",credentials:"same-origin",cache:"no-store",redirect:"error",signal:controller.signal,headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({form_id:formId,csrf:token.csrf,values})});
    const answer=await result.json();if(!result.ok||answer.ok!==true){say(typeof answer.message==="string"?answer.message:"Local submission failed.",true);return;}
    say("Saved in the local database.");
   }catch{say("Local submission failed. Check XAMPP and the database configuration.",true);}
   finally{clearTimeout(timeout);busy=false;if(button)button.disabled=false;}
  });
 }
})();`;
const CSS='.zs-local-form-status:not([hidden]){position:fixed;right:16px;bottom:16px;max-width:min(340px,calc(100vw - 32px));padding:12px 16px;background:#102321;color:#fff;border:1px solid #2ec4b6;border-radius:8px;font:14px system-ui;z-index:2147482000;white-space:normal}.zs-local-form-status[data-error="true"]{background:#451a1a;border-color:#f87171}';
const COMMON='<?php\n'+String.raw`declare(strict_types=1);
const ZS_BODY_LIMIT=327680;
function zs_h(string $s):string{return htmlspecialchars($s,ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8');}
function zs_headers():void{
 header('Cache-Control: no-store');header('X-Content-Type-Options: nosniff');header('Referrer-Policy: same-origin');header('X-Frame-Options: DENY');
 header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
}
function zs_local():string{
 $ip=$_SERVER['REMOTE_ADDR']??'';$host=strtolower($_SERVER['HTTP_HOST']??'');
 if(!in_array($ip,['127.0.0.1','::1','::ffff:127.0.0.1'],true)||!preg_match('/^(localhost|127\.0\.0\.1|\[::1\])(:[0-9]{1,5})?$/D',$host)){http_response_code(403);exit('Local use only.');}
 $scheme=(!empty($_SERVER['HTTPS'])&&$_SERVER['HTTPS']!=='off')?'https':'http';
 $site=$_SERVER['HTTP_SEC_FETCH_SITE']??'';if($site==='cross-site'){http_response_code(403);exit('Cross-site request denied.');}
 return $scheme.'://'.$host;
}
function zs_session():void{
 ini_set('session.use_strict_mode','1');ini_set('session.use_only_cookies','1');
 session_name('ZSFORM_'.substr(hash('sha256',__DIR__),0,12));
 $path=dirname($_SERVER['SCRIPT_NAME']??'/forms/api.php');if($path==='.'||$path==='\\')$path='/';
 session_set_cookie_params(['lifetime'=>0,'path'=>$path,'secure'=>(!empty($_SERVER['HTTPS'])&&$_SERVER['HTTPS']!=='off'),'httponly'=>true,'samesite'=>'Strict']);
 session_start();
 if(!isset($_SESSION['csrf'])||!is_string($_SESSION['csrf']))$_SESSION['csrf']=bin2hex(random_bytes(32));
}
function zs_schema():array{
 $raw=file_get_contents(__DIR__.'/schema.json');if($raw===false||strlen($raw)>262144)throw new RuntimeException('Invalid form schema.');
 $s=json_decode($raw,true,20,JSON_THROW_ON_ERROR);if(!is_array($s)||!isset($s['forms'])||!is_array($s['forms']))throw new RuntimeException('Invalid form schema.');
 return $s['forms'];
}
function zs_form(string $id):?array{
 if(!preg_match('/^[A-Za-z0-9_-]{1,64}$/D',$id))return null;
 foreach(zs_schema() as $f)if(is_array($f)&&($f['id']??null)===$id)return $f;return null;
}
function zs_origin(string $expected):bool{
 $origin=strtolower($_SERVER['HTTP_ORIGIN']??'');if($origin!=='')return hash_equals($expected,$origin);
 $ref=$_SERVER['HTTP_REFERER']??'';if($ref==='')return false;$p=parse_url($ref);if(!$p||!isset($p['scheme'],$p['host']))return false;
 $actual=strtolower($p['scheme'].'://'.$p['host'].(isset($p['port'])?':'.$p['port']:''));return hash_equals($expected,$actual);
}
function zs_pdo():PDO{
 $path=__DIR__.'/config.local.php';if(!is_file($path))throw new RuntimeException('Local database configuration missing.');
 $cfg=require $path;if(!is_array($cfg))throw new RuntimeException('Invalid local database configuration.');
 $host=$cfg['host']??'';$port=$cfg['port']??3306;$db=$cfg['database']??'';$user=$cfg['user']??'';$pass=$cfg['password']??'';
 if(!in_array($host,['127.0.0.1','localhost','::1'],true)||!is_int($port)||$port<1||$port>65535||!is_string($db)||!preg_match('/^[A-Za-z0-9_]{1,64}$/D',$db)||!is_string($user)||$user===''||strtolower($user)==='root'||!is_string($pass)||$pass==='')throw new RuntimeException('Use a dedicated local database account with a password.');
 $pdo=new PDO('mysql:host='.$host.';port='.$port.';dbname='.$db.';charset=utf8mb4',$user,$pass,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,PDO::ATTR_TIMEOUT=>5]);
 $pdo->exec("SET time_zone = '+00:00'");return $pdo;
}
function zs_validate(array $form,array $input):array{
 $keys=array_column($form['fields'],'key');foreach($input as $key=>$v)if(!is_string($key)||!in_array($key,$keys,true)||!is_string($v))throw new InvalidArgumentException('Unexpected form field.');
 $values=[];
 foreach($form['fields'] as $f){$key=$f['key'];$type=$f['type'];$v=$input[$key]??'';
  if(!is_string($v)||strlen($v)>8000||!preg_match('//u',$v)||preg_match('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/',$v))throw new InvalidArgumentException('Invalid field value.');
  if($type==='checkbox'){if($v!==''&&$v!=='1')throw new InvalidArgumentException('Invalid checkbox value.');if($f['required']&&$v!=='1')throw new InvalidArgumentException('Complete the required checkbox.');$values[$key]=$v==='1';continue;}
  $v=trim($v);if($f['required']&&$v==='')throw new InvalidArgumentException('Complete all required fields.');
  if($type==='select'){if($v===''){$values[$key]='';continue;}$opts=array_column($f['options'],'value');if(!in_array($v,$opts,true))throw new InvalidArgumentException('Invalid selection.');$values[$key]=$v;continue;}
  $length=function_exists('mb_strlen')?mb_strlen($v,'UTF-8'):preg_match_all('/./us',$v,$unused);
  if($length>$f['maxLength'])throw new InvalidArgumentException('A field exceeds its length limit.');
  if($type==='email'&&$v!==''&&!filter_var($v,FILTER_VALIDATE_EMAIL))throw new InvalidArgumentException('Enter a valid email address.');
  $values[$key]=$v;
 }
 return $values;
}
function zs_save(string $id,array $values):void{
 $minute=intdiv(time(),60);$rate=$_SESSION['rate'][$id]??['minute'=>$minute,'count'=>0];if(($rate['minute']??0)!==$minute)$rate=['minute'=>$minute,'count'=>0];$rate['count']++;$_SESSION['rate'][$id]=$rate;
 if($rate['count']>8){session_write_close();throw new OverflowException('Too many local submissions. Try again in a minute.');}
 session_write_close();$pdo=zs_pdo();$pdo->beginTransaction();
 try{
  $q=$pdo->prepare('INSERT INTO zs_form_rate(form_key,bucket_start,attempts) VALUES(?,?,1) ON DUPLICATE KEY UPDATE attempts=attempts+1');$q->execute([$id,$minute]);
  $q=$pdo->prepare('SELECT attempts FROM zs_form_rate WHERE form_key=? AND bucket_start=? FOR UPDATE');$q->execute([$id,$minute]);$attempts=(int)$q->fetchColumn();
  if($attempts>30){$pdo->commit();throw new OverflowException('Too many local submissions. Try again in a minute.');}
  $q=$pdo->prepare('INSERT INTO zs_form_submissions(form_key,received_at,payload) VALUES(?,?,?)');$q->execute([$id,gmdate('Y-m-d H:i:s'),json_encode($values,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE)]);
  $q=$pdo->prepare('DELETE FROM zs_form_rate WHERE bucket_start < ?');$q->execute([$minute-1440]);$pdo->commit();
 }catch(Throwable $e){if($pdo->inTransaction())$pdo->rollBack();throw $e;}
}
`;
const API='<?php\n'+String.raw`declare(strict_types=1);require __DIR__.'/common.php';zs_headers();$origin=zs_local();
$method=$_SERVER['REQUEST_METHOD']??'';$action=$_GET['action']??'';$json=str_contains($_SERVER['CONTENT_TYPE']??'','application/json')||$action==='token';
function zs_reply(int $status,string $message, bool $ok=false):never{
 global $json;http_response_code($status);
 if($json){header('Content-Type: application/json; charset=utf-8');echo json_encode(['ok'=>$ok,'message'=>$message],JSON_UNESCAPED_UNICODE);exit;}
 header('Content-Type: text/html; charset=utf-8');echo '<!doctype html><html lang="en"><meta charset="utf-8"><title>Local form</title><main><h1>'.zs_h($message).'</h1><p><a href="../index.html">Return to the website</a></p></main></html>';exit;
}
try{
 if($method==='GET'&&$action==='token'){zs_session();$id=$_GET['form']??'';if(!is_string($id)||!zs_form($id))zs_reply(404,'Form not found.');header('Content-Type: application/json; charset=utf-8');echo json_encode(['csrf'=>$_SESSION['csrf']]);session_write_close();exit;}
 if($method!=='POST'||$action!=='submit')zs_reply(405,'Method not allowed.');
 if(!zs_origin($origin))zs_reply(403,'Origin validation failed.');
 $length=$_SERVER['CONTENT_LENGTH']??'';if(!is_string($length)&&!is_int($length)||!ctype_digit((string)$length)||(int)$length>ZS_BODY_LIMIT)zs_reply(413,'Submission is too large.');
 $type=strtolower(trim(explode(';',$_SERVER['CONTENT_TYPE']??'')[0]));
 if($type==='application/json'){$raw=file_get_contents('php://input',false,null,0,ZS_BODY_LIMIT+1);if($raw===false||strlen($raw)>ZS_BODY_LIMIT)zs_reply(413,'Submission is too large.');$data=json_decode($raw,true,12,JSON_THROW_ON_ERROR);if(!is_array($data)||array_diff(array_keys($data),['form_id','csrf','values'])||!isset($data['values'])||!is_array($data['values']))zs_reply(400,'Invalid submission.');$values=$data['values'];}
 elseif($type==='application/x-www-form-urlencoded'){$data=$_POST;$values=$data;unset($values['form_id'],$values['csrf']);}
 else zs_reply(415,'Unsupported submission format.');
 $id=$data['form_id']??'';$token=$data['csrf']??'';if(!is_string($id)||!is_string($token)||!preg_match('/^[a-f0-9]{64}$/D',$token))zs_reply(400,'Invalid form request.');
 zs_session();if(!hash_equals($_SESSION['csrf'],$token))zs_reply(403,'Form token validation failed.');$form=zs_form($id);if(!$form)zs_reply(404,'Form not found.');
 $validated=zs_validate($form,$values);zs_save($id,$validated);zs_reply(201,'Saved in the local database.',true);
}catch(InvalidArgumentException|JsonException $e){zs_reply(422,'Check the form values and try again.');}
catch(OverflowException $e){zs_reply(429,'Too many local submissions. Try again in a minute.');}
catch(Throwable $e){zs_reply(503,'Local database is unavailable. Check its configuration.');}
`;
const FORM='<?php\n'+String.raw`declare(strict_types=1);require __DIR__.'/common.php';zs_headers();$origin=zs_local();
$method=$_SERVER['REQUEST_METHOD']??'';if(!in_array($method,['GET','POST'],true)){http_response_code(405);exit('Method not allowed.');}
try{$id=$_GET['id']??'';$form=is_string($id)?zs_form($id):null;if(!$form){http_response_code(404);exit('Form not found.');}$prefill=[];
 if($method==='POST'){
  if(!zs_origin($origin)){http_response_code(403);exit('Origin validation failed.');}
  $length=$_SERVER['CONTENT_LENGTH']??'';$type=strtolower(trim(explode(';',$_SERVER['CONTENT_TYPE']??'')[0]));
  if(!ctype_digit((string)$length)||(int)$length>ZS_BODY_LIMIT){http_response_code(413);exit('Submission is too large.');}
  if($type!=='application/x-www-form-urlencoded'){http_response_code(415);exit('Unsupported form format.');}
  // Progressive fallback: validate and re-render submitted values, but never write
  // until the visitor confirms the native form with a session CSRF token.
  $prefill=zs_validate($form,$_POST);
 }
 zs_session();$token=$_SESSION['csrf'];session_write_close();header('Content-Type: text/html; charset=utf-8');
 echo '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'.zs_h($form['label']).'</title><style>body{font:16px system-ui;max-width:560px;margin:2rem auto;padding:1rem}label{display:block;margin:1rem 0}input:not([type=checkbox]),textarea,select{display:block;width:100%;box-sizing:border-box;padding:8px;margin-top:4px}button{padding:10px 18px}</style></head><body><main><h1>'.zs_h($form['label']).'</h1><form method="post" action="api.php?action=submit"><input type="hidden" name="form_id" value="'.zs_h($form['id']).'"><input type="hidden" name="csrf" value="'.zs_h($token).'">';
 if($method==='POST')echo '<p>Confirm the values below to save them in the local database.</p>';
 foreach($form['fields'] as $f){$key=zs_h($f['key']);$label=zs_h($f['label']);$required=$f['required']?' required':'';$type=$f['type'];$value=$prefill[$f['key']]??'';echo '<label>'.$label;
  if($type==='textarea')echo '<textarea name="'.$key.'" maxlength="'.(int)$f['maxLength'].'"'.$required.'>'.zs_h((string)$value).'</textarea>';
  elseif($type==='select'){echo '<select name="'.$key.'"'.$required.'><option value="">Choose an option</option>';foreach($f['options'] as $o)echo '<option value="'.zs_h($o['value']).'"'.($value===$o['value']?' selected':'').'>'.zs_h($o['label']).'</option>';echo '</select>';}
  elseif($type==='checkbox')echo '<input type="checkbox" name="'.$key.'" value="1"'.($value===true?' checked':'').$required.'>';
  else echo '<input type="'.($type==='email'?'email':'text').'" name="'.$key.'" value="'.zs_h((string)$value).'" maxlength="'.(int)$f['maxLength'].'"'.$required.'>';
  echo '</label>';}
 echo '<button type="submit">'.zs_h($form['submitLabel']).'</button></form><p><a href="../index.html">Return to website</a></p></main></body></html>';
}catch(Throwable $e){http_response_code(503);exit('Local form is unavailable.');}
`;
const SQL=`-- Import into a dedicated MariaDB database selected by you.
-- No CREATE USER, credentials, or automatic data deletion.
CREATE TABLE IF NOT EXISTS zs_form_submissions (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
 form_key VARCHAR(64) NOT NULL,
 received_at DATETIME NOT NULL,
 payload JSON NOT NULL,
 INDEX zs_form_received (form_key, received_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS zs_form_rate (
 form_key VARCHAR(64) NOT NULL,
 bucket_start BIGINT UNSIGNED NOT NULL,
 attempts INT UNSIGNED NOT NULL,
 PRIMARY KEY (form_key, bucket_start)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
`;
const CONFIG='<?php\n'+String.raw`// Copy to config.local.php and enter your dedicated LOCAL database account.
return ['host'=>'127.0.0.1','port'=>3306,'database'=>'zeroscript_forms','user'=>'','password'=>''];
`;
const HTACCESS=`Options -Indexes
Require local
LimitRequestBody 327680
<FilesMatch "^(config\\.(local|example)\\.php|schema\\.(json|sql)|common\\.php)$">
 Require all denied
</FilesMatch>
`;
const README=`# Local PHP / MariaDB form starter
This package retains generated static HTML/CSS/JS pages and adds actual local form submission endpoints. It does not create or deploy a database, send email, support file/password fields, authenticate visitors, or include a production admin dashboard. The PHP endpoint accepts loopback requests only; this is deliberately not an internet-facing production backend.

1. Copy the exported website folder into your local XAMPP Apache document root.
2. Create a dedicated MariaDB database and a non-root user with a password. Give it access to the two tables only (SELECT, INSERT, UPDATE and DELETE on the rate table; SELECT/INSERT on submissions as needed). Import forms/schema.sql into that database using your authorized local database management tool.
3. Copy forms/config.example.php to forms/config.local.php and set local database name, dedicated user and password. Never commit config.local.php to a public repo. Ensure Apache actually executes PHP; do not expose this package through a static-only server. phpMyAdmin/local MariaDB administration is separate.
4. Start Apache and MariaDB in XAMPP yourself. Open the website using http://localhost/<folder>/index.html. Submit an explicitly bound form. Successful responses are returned only after a database insert commits. Inspect records through your own local database tooling.
5. Without JavaScript the authored form posts to a local confirmation page that preserves validated values, then the visitor confirms the CSRF-protected save. The generated forms/form.php?id=<form-id> link also opens the native form directly. Preview in ZeroScript never submits or accesses the database.

The included forms/.htaccess requires local access, disables directory indexing, bounds request bodies, and denies direct access to schema/config/common files under Apache. Keep these rules enabled; if your Apache denies the directives, configure equivalent virtual-host restrictions before use. Server checks exact same-origin POST, session CSRF, strict cookie, bounded body/field types, prepared statements, and per-session/per-form database rate limits. The source manifest describes public field labels only. No external network providers or uploaded credentials are used. The original project and static export formats are unchanged.
`;
export function phpFormPackage(project,settings){
 if(!phpFormsEnabled(settings))return {enabled:false,forms:[],files:new Map(),css:'',scriptFile:''};if(settings?.S134?.enabled)throw Error('PHP/MariaDB forms cannot use the static offline cache. Disable S134; backend endpoints, schema and credentials must never be cached.');
 const forms=preparePhpForms(project);
 const manifest={version:1,forms:forms.map(f=>({id:f.id,label:f.label,submitLabel:f.submitLabel,fields:f.fields.map(({elementId,...field})=>field)}))};
 const schema=JSON.stringify(manifest,null,2);if(new TextEncoder().encode(schema).length>262144)throw Error('Local form schema exceeds 256 KiB.');
 return {enabled:true,forms,css:CSS,scriptFile:'forms/client.js',files:new Map([['forms/common.php',COMMON],['forms/api.php',API],['forms/form.php',FORM],['forms/client.js',CLIENT],['forms/schema.json',schema],['forms/schema.sql',SQL],['forms/config.example.php',CONFIG],['forms/README.md',README],['forms/.htaccess',HTACCESS]])};
}
