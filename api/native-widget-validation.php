<?php
declare(strict_types=1);
function native_widget_content_check(stdClass $c,string $type,array $rules):void {
 if(!isset($rules['nativeWidgetDefaults'][$type]))return;
 $d=(array)$rules['nativeWidgetDefaults'][$type];$v=array_replace($d,get_object_vars($c));
 foreach($v as $k=>$x){if(!array_key_exists($k,$d))invalid_project('Unknown native widget field.');if(is_int($d[$k])&&(!is_int($x)&&!(is_float($x)&&floor($x)===$x)))invalid_project('Native widget integer required.');if(is_string($d[$k])){if(!is_string($x)||strlen(mb_convert_encoding($x,'UTF-16LE','UTF-8'))/2>($k==='itemsText'?12000:2000)||preg_match('/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/',$x))invalid_project('Invalid native widget string.');if(str_ends_with(strtolower($k),'href')&&$x!=='')safe_url($x,'Native widget link',false);}}
 if(in_array($type,['icon-action','share-action','skip-link','quick-navigation','password-reveal','telephone-prefix','counted-textarea'],true)&&trim($v['label'])==='')invalid_project('Accessible label required.');
 if($type==='typing-title'&&($len=mb_strlen($v['text'],'UTF-8'))>120||$type==='typing-title'&&$len*$v['milliseconds']>15000)invalid_project('Typing title exceeds bounds.');
 if($type==='code39-barcode'&&!preg_match('/\A[0-9A-Z .\-\x24\x2f+%]{1,40}\z/D',$v['text']))invalid_project('Invalid Code39 value.');
 if($type==='skip-link'&&!preg_match('/\A#[A-Za-z0-9_-]+\z/D',$v['href']))invalid_project('Invalid skip anchor.');
 $spec=['split-action'=>2,'mega-menu'=>3,'center-logo-nav'=>3,'utility-header'=>3,'sidebar-menu'=>3,'collapsible-rail'=>3,'locale-links'=>3,'quick-navigation'=>2,'alphabet-index'=>2,'local-question-wizard'=>3,'telephone-prefix'=>2][$type]??null;if($spec===null)return;
 $rows=array_values(array_filter(preg_split('/\r\n|\r|\n/',$v['itemsText']),fn($s)=>trim($s)!==''));if(!$rows||count($rows)>40)invalid_project('Native widget rows out of bounds.');$seen=[];
 foreach($rows as $row){$r=array_map('trim',explode('|',$row));if(count($r)!==$spec)invalid_project('Invalid native row arity.');foreach($r as $cell)if($cell===''||strlen(mb_convert_encoding($cell,'UTF-16LE','UTF-8'))/2>300)invalid_project('Invalid native row cell.');if(!in_array($type,['telephone-prefix','local-question-wizard'],true))safe_url($r[count($r)-1],'Native row link',false);
 if(($type==='center-logo-nav'&&!in_array($r[0],['left','right'],true))||($type==='utility-header'&&!in_array($r[0],['utility','main'],true))||($type==='collapsible-rail'&&!in_array($r[0],['arrow','home','chart','gear','mail','check'],true))||($type==='locale-links'&&!preg_match('/\A[a-z]{2,3}(?:-[A-Z]{2})?\z/D',$r[0]))||($type==='alphabet-index'&&(!preg_match('/\A[A-Z]\z/D',$r[0])||!preg_match('/\A#[A-Za-z0-9_-]+\z/D',$r[1])))||($type==='local-question-wizard'&&(!in_array($r[1],['text','email','textarea'],true)||!in_array($r[2],['true','false'],true)))||($type==='telephone-prefix'&&!preg_match('/\A\+[0-9]{1,5}\z/D',$r[0])))invalid_project('Invalid typed native row.');
 if(in_array($type,['alphabet-index','locale-links','telephone-prefix'],true)){if(isset($seen[$r[0]]))invalid_project('Duplicate native row identity.');$seen[$r[0]]=true;}}
}
function validate_context_motion(stdClass $n,string $id,mixed $m):void {
 $c=$n->content??new stdClass;
 if(($id==='m283'&&($c->variant??'')!=='filter')||($id==='m284'&&($c->placement??'modal')!=='modal')||($id==='m285'&&($c->placement??'')!=='drawer')||($id==='m286'&&($c->placement??'')!=='bottom')||($id==='m197'&&($c->variant??'')==='vote')||($id==='m246'&&($c->variant??'')==='results'))invalid_project('Motion requires matching widget state.');
 if(!is_object($m)||!in_array($id,['m050','m156','m196','m280','m281','m282','m283','m284','m285','m286','m288','m112','m197','m198','m246','m299'],true))return;
 if(($m->delay??0)!==0||($m->iterations??1)!==1)invalid_project('Contextual timing is fixed.');
 if(isset($m->duration))number_value($m->duration,'Contextual duration',100,1500);
 if(in_array($id,['m112','m156','m196','m280','m282','m285'],true)&&($m->intensity??100)!==100)invalid_project('This contextual intensity is fixed.');
 if($id==='m112'&&(($m->duration??420)!==420||($m->easing??'ease-out')!=='ease-out'))invalid_project('Reading progress has no timing controls.');
}
