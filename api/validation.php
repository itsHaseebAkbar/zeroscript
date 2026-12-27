<?php
declare(strict_types=1);
require_once __DIR__.'/svg-validation.php';require_once __DIR__.'/components-validation.php';require_once __DIR__.'/legacy-widget-validation.php';require_once __DIR__.'/media-slot-validation.php';require_once __DIR__.'/app-widget-validation.php';require_once __DIR__.'/container-variants-validation.php';require_once __DIR__.'/php-form-model-validation.php';require_once __DIR__.'/video-slot-validation.php';require_once __DIR__.'/local-datasets-validation.php';
function invalid_project(string $message): never { error_api(422,'invalid_project',$message); }
function object_value(mixed $v,string $label): stdClass {if(!$v instanceof stdClass)invalid_project($label.' must be an object.');return $v;}
function text_value(mixed $v,string $label,int $max=255,bool $allowEmpty=false): string {if(!is_string($v)||strlen($v)>$max||(!$allowEmpty&&trim($v)==='')||str_contains($v,"\0"))invalid_project($label.' is invalid.');return $v;}
function number_value(mixed $v,string $label,float $min,float $max): float {if((!is_int($v)&&!is_float($v))||!is_finite((float)$v)||$v<$min||$v>$max)invalid_project($label.' is outside its valid range.');return (float)$v;}
function bounded_json(mixed $v,int $depth,int &$count): void {
    if(++$count>150000||$depth>30)invalid_project('Project has too many or overly nested values.');
    if(is_string($v)){if(strlen($v)>2*1024*1024||str_contains($v,"\0"))invalid_project('A project string exceeds its allowed size.');return;}
    if(is_int($v)||is_float($v)){if(!is_finite((float)$v)||abs((float)$v)>1e15)invalid_project('Non-finite or unbounded number.');return;}
    if(is_bool($v)||$v===null)return;
    if(is_array($v)){if(count($v)>10000)invalid_project('Array is too large.');foreach($v as $item)bounded_json($item,$depth+1,$count);return;}
    if($v instanceof stdClass){$members=get_object_vars($v);if(count($members)>3000)invalid_project('Object has too many fields.');foreach($members as $k=>$item){if(strlen((string)$k)>128||in_array($k,['__proto__','prototype','constructor'],true)||preg_match('/[\x00-\x1f\x7f]/',(string)$k))invalid_project('Unsafe object key.');bounded_json($item,$depth+1,$count);}return;}
    invalid_project('Unsupported value.');
}
function safe_url(mixed $v,string $label,bool $image,bool $video=false): void {
    if(!is_string($v)||strlen($v)>2*1024*1024||preg_match('/[\x00-\x1f\x7f]/',$v))invalid_project($label.' is invalid.');if($v==='')return;
    $trim=trim($v);if($trim!==$v||str_contains($v,'\\')||str_starts_with($v,'//'))invalid_project($label.' is unsafe.');
    if($image&&!$video&&str_starts_with($v,'data:image/svg+xml;base64,')){try{validate_canonical_svg_data($v);return;}catch(InvalidArgumentException $e){invalid_project($e->getMessage());}}
    if($image&&preg_match('~\.svg(?:[?#]|$)~i',$v))invalid_project('Use a verified embedded static SVG, not an arbitrary path.');
    if($image&&(($video&&preg_match('/\Adata:video\/(?:mp4|webm);base64,[A-Za-z0-9+\/=]+\z/D',$v))||(!$video&&preg_match('/\Adata:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+\/=]+\z/D',$v))))return;
    // The local editor does not fetch external media; hyperlinks can be authored for static export.
    if(preg_match('/\A([A-Za-z][A-Za-z0-9+.-]*):/',$v,$match)){
        if($image||!in_array(strtolower($match[1]),['https','http','mailto','tel'],true))invalid_project($label.' has an unsupported scheme.');return;
    }
    // Prevent encoded path aliases and traversal. Relative URLs are data only, not filesystem paths.
    if(preg_match('/(?:^|\/)(?:\.\.?|%2e(?:%2e)?)(?:\/|$)/i',$v)||preg_match('/%0[0-9a-f]|%1[0-9a-f]|%7f|%5c|%2f/i',$v))invalid_project($label.' contains unsafe path encoding.');
}
function catalog_schema(): array {
    static $rules=null;if($rules===null){$json=file_get_contents(__DIR__.'/catalog-schema.json');$rules=json_decode($json===false?'':$json,true,32,JSON_THROW_ON_ERROR);if(($rules['version']??null)!==1)throw new RuntimeException('Invalid local catalogue schema');}return $rules;
}
function validate_preset_values(mixed $value,array $controls,string $label): void {
    $object=object_value($value,$label);foreach(get_object_vars($object) as $key=>$setting){if(!array_key_exists($key,$controls))invalid_project($label.' contains an unsupported control.');$rule=$controls[$key];if($rule['type']==='color'){if(!is_string($setting)||!preg_match('/\A#[0-9a-fA-F]{6}\z/D',$setting))invalid_project($label.' color is invalid.');}elseif($rule['type']==='number')number_value($setting,$label.' '.$key,(float)$rule['min'],(float)$rule['max']);elseif($rule['type']==='select'){if(!is_string($setting)||!in_array($setting,$rule['options'],true))invalid_project('Unsupported catalogue choice.');}else invalid_project('Unsupported catalogue parameter type.');}
}
function validate_source_variant(mixed $ref,string $kind,string $preset,mixed $values,array $rules):void {
    if($ref===null||$ref==='')return;if(!is_string($ref)||!isset($rules['sourceRoutes'][$ref]))invalid_project('Unknown source variant.');
    $route=$rules['sourceRoutes'][$ref];if($route['kind']!==$kind||$route['presetId']!==$preset||!$values instanceof stdClass)invalid_project('Source variant does not match its preset.');
    $a=get_object_vars($values);$b=(array)$route['settings'];ksort($a);ksort($b);if(array_keys($a)!==array_keys($b))invalid_project('Source variant control shape differs.');foreach($a as $k=>$v){if(is_int($v)||is_float($v)){if(!is_numeric($b[$k])||abs((float)$v-(float)$b[$k])>1e-10)invalid_project('Source variant setting differs.');}elseif($v!==$b[$k])invalid_project('Source variant setting differs.');}
}
function validate_page_catalogue(stdClass $page,array $rules): void {
    $id=$page->backgroundPreset??'';if(!is_string($id)||($id!==''&&!array_key_exists($id,$rules['backgrounds'])))invalid_project('Unsupported background preset.');
    if(property_exists($page,'backgroundSettings'))validate_preset_values($page->backgroundSettings,$id===''?[]:$rules['backgrounds'][$id]['controls'],'Background settings');validate_source_variant($page->backgroundSourceRef??null,"background",$id,$page->backgroundSettings??null,$rules);
}
function validate_widget_json(mixed $v,int $depth,int &$count):void{if(++$count>512||$depth>12)invalid_project('Widget JSON exceeds bounds.');if(is_array($v)||is_object($v)){if(count((array)$v)>100)invalid_project('Widget JSON object exceeds bounds.');foreach((array)$v as $key=>$item){if(is_string($key)&&(strlen($key)>128||in_array($key,['__proto__','prototype','constructor'],true)))invalid_project('Unsafe JSON field.');validate_widget_json($item,$depth+1,$count);}}}
function widget_date_valid(string $kind,string $v):bool {
    $patterns=['date'=>'!Y-m-d','time'=>strlen($v)===5?'!H:i':'!H:i:s','datetime-local'=>strlen($v)===16?'!Y-m-d\TH:i':'!Y-m-d\TH:i:s'];
    if(!isset($patterns[$kind]))return false;$fmt=$patterns[$kind];$d=DateTimeImmutable::createFromFormat($fmt,$v,new DateTimeZone('UTC'));return $d&&$d->format(substr($fmt,1))===$v&&($kind==='time'||(int)substr($v,0,4)>=1);
}
function widget_numeric(string $v,float $min=0):bool{return preg_match('/\A[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?\z/D',$v)&&is_numeric($v)&&is_finite((float)$v)&&(float)$v>=$min&&(float)$v<=1e9;}
require_once __DIR__.'/native-widget-validation.php';require_once __DIR__.'/content-widget-validation.php';require_once __DIR__.'/utility-widget-validation.php';require_once __DIR__.'/nav-widget-validation.php';require_once __DIR__.'/ambient-effect-validation.php';require_once __DIR__.'/advanced-media-data-validation.php';require_once __DIR__.'/interactive-light-validation.php';require_once __DIR__.'/local-record-validation.php';
function validate_system_svg_path(string $value):void {
  $tokens=[];$pos=0;$len=strlen($value);
  while($pos<$len){
    if(preg_match('/\G[\s,]+/A',$value,$m,0,$pos)){ $skip=$m[0];$next=$pos+strlen($skip);if(preg_match('/,\s*,/',$skip)||str_contains($skip,',')&&(!$tokens||preg_match('/^[A-Za-z]$/',end($tokens))||$next===$len||!preg_match('/^[-+.0-9]/',substr($value,$next))))invalid_project('Invalid vector separators.');$pos=$next;continue; }
    if(!preg_match('/\G(?:[MmZzLlHhVvCcSsQqTtAa]|'.ZS_SVG_NUMBER.')/A',$value,$m,0,$pos))invalid_project('Invalid vector path.');$tokens[]=$m[0];$pos+=strlen($m[0]);
  }
  $path='';$numbers=0;foreach($tokens as $t){if(preg_match('/^[MmZzLlHhVvCcSsQqTtAa]$/',$t)){$path.=($path===''?'':' ').$t;$numbers=0;}else{$path.=($numbers++?' ':'').ltrim($t,'+');}}zs_svg_path($path);
}
function validate_navbar_content(stdClass $c):void {
  $d=['variant'=>'minimal','text'=>'Your brand','href'=>'/','label'=>'Main navigation','itemsText'=>"Home|/\nWork|work\nAbout|about\nContact|contact",'ctaLabel'=>'Contact','secondaryHref'=>'contact','detail'=>'','menuLabel'=>'Menu'];$v=array_merge($d,get_object_vars($c));if(!in_array($v['variant'],['editorial','capsule','split','minimal','disclosure','rail','dock','utility','chapter','grid'],true))invalid_project('Unknown navbar layout.');
  foreach($d as $key=>$fallback){$s=$v[$key];if(!is_string($s)||strlen(mb_convert_encoding($s,'UTF-16LE','UTF-8'))/2>($key==='itemsText'?12000:300)||preg_match('/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/',$s))invalid_project('Invalid navbar field.');}
  foreach(['text','label','menuLabel']as $key)if(trim($v[$key])==='')invalid_project('Navbar labels required.');foreach(['href','secondaryHref']as $key)if($v[$key]!=='')safe_url($v[$key],'Navbar destination',false);if(trim($v['ctaLabel'])!==''&&trim($v['secondaryHref'])==='')invalid_project('CTA destination required.');
  $rows=array_values(array_filter(preg_split('/\r\n|\n|\r/',$v['itemsText']),fn($s)=>trim($s)!==''));if(count($rows)<1||count($rows)>24)invalid_project('Use 1-24 navigation links.');foreach($rows as $line){$parts=array_map('trim',explode('|',$line));if(count($parts)!==2||$parts[0]===''||$parts[1]===''||array_filter($parts,fn($s)=>strlen(mb_convert_encoding($s,'UTF-16LE','UTF-8'))/2>300))invalid_project('Invalid navbar link row.');safe_url($parts[1],'Navbar row destination',false);}
}
function validate_widget_content(stdClass $n,string $type,array $rules):void {
    if(validate_legacy_widget_content(object_value($n->content??null,'Widget content'),$type,$rules))return;if(!isset($rules['widgetFields'][$type]))return;$fields=$rules['widgetFields'][$type];$c=object_value($n->content??null,'Widget content');
    $encodedMedia=0;$mediaWidget=(bool)array_filter($fields,fn($f)=>$f["media"]??false);foreach(get_object_vars($c) as $key=>$v){if(!isset($fields[$key]))invalid_project('Unknown typed widget field.');$f=$fields[$key];if($f['media']??false){if($f['video']??false)validate_embedded_video_slot($v);else validate_embedded_image_slot($v);$encodedMedia+=strlen($v);if($encodedMedia>6*1024*1024)invalid_project('Widget embedded media exceeds 6 MiB.');continue;}if($f['type']==='checkbox'){if(!is_bool($v))invalid_project('Invalid widget boolean.');}elseif($f['type']==='number'){number_value($v,'Widget '.$key,(float)$f['min'],(float)$f['max']);if($mediaWidget&&($f['step']??null)===1&&!is_int($v)&&floor((float)$v)!==(float)$v)invalid_project('Integer widget control required.');}else {text_value($v,'Widget '.$key,80000,true);if(isset($f['maxLength'])&&strlen(mb_convert_encoding($v,'UTF-16LE','UTF-8'))/2>$f['maxLength'])invalid_project('Widget field exceeds its length limit.');}if($f['options']&&!in_array($v,$f['options'],true))invalid_project('Unsupported widget option.');}
    if(in_array($type,['exclusive-accordion','noscript-notice','capability-alert','scroll-progress-ring','pulse-beacon','horizontal-scroll-showcase','inline-vector-path'],true)){foreach(get_object_vars($c)as $k=>$v){if(is_string($v)&&(strlen(mb_convert_encoding($v,'UTF-16LE','UTF-8'))/2>($k==='itemsText'?12000:($k==='path'?6000:2000))||preg_match('/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/',$v)))invalid_project('Invalid system widget text.');if(is_numeric($v)&&!is_string($v)&&floor((float)$v)!==(float)$v)invalid_project('Whole number required.');}if($type==='noscript-notice'&&preg_match('/[<>&]/',$c->text??''))invalid_project('Unsafe noscript notice.');if(isset($c->color)&&!preg_match('/\A#[0-9a-f]{6}\z/iD',$c->color))invalid_project('Invalid system widget color.');if($type==='inline-vector-path'&&isset($c->path)){if(!preg_match('/\A[-+.,\s0-9eE MmZzLlHhVvCcSsQqTtAa]+\z/D',$c->path))invalid_project('Invalid vector path.');try{validate_system_svg_path($c->path);}catch(InvalidArgumentException $error){invalid_project('Invalid authored vector path.');}}if(isset($c->itemsText)){ $rows=array_values(array_filter(array_map('trim',preg_split('/\r\n|\r|\n/',$c->itemsText)),fn($x)=>$x!==''));if(count($rows)<1||count($rows)>20)invalid_project('Use 1-20 rows.');foreach($rows as $row){$cells=array_map('trim',explode('|',$row));if(count($cells)!==2||in_array('',$cells,true)||array_filter($cells,fn($x)=>strlen(mb_convert_encoding($x,'UTF-16LE','UTF-8'))/2>1000))invalid_project('Invalid system widget row.');}}}
    if($type==='prebuilt-navbar')validate_navbar_content($c);
    native_widget_content_check($c,$type,$rules);validate_content_widget($c,$type,$rules);validate_utility_widget($c,$type,$rules);validate_nav_widget($c,$type,$rules);validate_advanced_media_widget($c,$type,$rules);validate_app_widget_content($c,$type);if($type==='image-hotspots'&&isset($c->itemsText)&&$c->itemsText!==''){$rows=array_values(array_filter(array_map('trim',preg_split('/\r?\n/',$c->itemsText)),fn($x)=>$x!==''));if(count($rows)>20)invalid_project('Too many image hotspots.');foreach($rows as $row){$r=array_map('trim',explode('|',$row));if(mb_strlen($row,'UTF-8')>1000||count($r)!==4||$r[2]===''||!preg_match('/\A\d+(?:\.\d+)?\z/D',$r[0])||!preg_match('/\A\d+(?:\.\d+)?\z/D',$r[1])||(float)$r[0]>100||(float)$r[1]>100)invalid_project('Invalid image hotspot coordinates.');}}
    if($type==='date-time'){$kind=$c->inputType??'date';$normalize=fn($v)=>($kind==='time'&&strlen($v)===5)||($kind==='datetime-local'&&strlen($v)===16)?$v.':00':$v;foreach(['value','min','max']as $key){if(($c->$key??'')!==''&&!widget_date_valid($kind,$c->$key))invalid_project('Invalid authored date or time.');}if(($c->min??'')!==''&&($c->max??'')!==''&&$normalize($c->min)>$normalize($c->max)||($c->value??'')!==''&&(($c->min??'')!==''&&$normalize($c->value)<$normalize($c->min)||($c->max??'')!==''&&$normalize($c->value)>$normalize($c->max)))invalid_project('Date/time bounds are unordered.');}
    if(isset($c->itemsText)){if(strlen($c->itemsText)>80000)invalid_project('Widget text exceeds bounds.');$rows=array_values(array_filter(array_map('trim',preg_split('/\r?\n/',$c->itemsText)),fn($x)=>$x!==''));if(count($rows)>100)invalid_project('Too many widget rows.');
        foreach($rows as $row){if(mb_strlen($row,"UTF-8")>2000)invalid_project('Widget row exceeds bounds.');$cells=array_map('trim',explode('|',$row));if(count($cells)>16)invalid_project('Too many widget cells.');if(in_array($type,['column-chart','line-chart','area-chart','pie-chart','doughnut-chart','radar-chart','sparkline','quota-segments','funnel-chart','rating-breakdown','calendar-heatmap'],true)&&count($cells)!==2)invalid_project('Chart row cell count is invalid.');if(in_array($type,['scatter-chart','gantt-chart','invoice-sheet'],true)&&count($cells)!==3)invalid_project('Data row cell count is invalid.');
if($type==='interactive-table'){$headers=array_map('trim',explode('|',$c->headers??''));if(count($headers)<1||count($headers)>16||in_array('',$headers,true)||count(array_unique($headers))!==count($headers)||count($cells)!==count($headers))invalid_project('Data table must be rectangular and headings distinct.');}
if($type==='calendar-heatmap'){if(isset($calendarDays[$cells[0]]))invalid_project('Duplicate calendar day.');$calendarDays[$cells[0]]=true;}
if($type==='radar-chart'&&isset($cells[1])&&is_numeric($cells[1])&&(float)$cells[1]>(float)($c->max??100))invalid_project('Radar value exceeds maximum.');
            if(in_array($type,['menu-disclosure','pagination','sitemap-links'],true)){$i=$type==='sitemap-links'?2:1;if(($cells[$i]??'')!=='')safe_url($cells[$i],'Widget navigation destination',false);}
            if(in_array($type,['column-chart','line-chart','area-chart','pie-chart','doughnut-chart','radar-chart','sparkline','quota-segments','funnel-chart','rating-breakdown'],true)&&(($cells[0]??'')===''||!isset($cells[1])||!widget_numeric($cells[1])))invalid_project('Invalid chart row.');
            if($type==='scatter-chart'&&(($cells[0]??'')===''||!isset($cells[1],$cells[2])||!widget_numeric($cells[1],-1e9)||!widget_numeric($cells[2],-1e9)))invalid_project('Invalid scatter row.');
            if($type==='stacked-chart'){ $series=count(explode('|',$c->headers??''))-1;if($series<1||$series>8||count($cells)!==$series+1||$cells[0]==='')invalid_project('Invalid stacked row.');foreach(array_slice($cells,1)as $cell)if(!widget_numeric($cell))invalid_project('Invalid stacked value.');}
            if($type==='calendar-heatmap'&&(!isset($cells[1])||!widget_date_valid('date',$cells[0])||!widget_numeric($cells[1])))invalid_project('Invalid calendar row.');
            if($type==='gantt-chart'&&(($cells[0]??'')===''||!isset($cells[1],$cells[2])||!widget_date_valid('date',$cells[1])||!widget_date_valid('date',$cells[2])||$cells[2]<$cells[1]))invalid_project('Invalid dated task.');
            if($type==='invoice-sheet'&&(($cells[0]??'')===''||!isset($cells[1],$cells[2])||!widget_numeric($cells[1])||!widget_numeric($cells[2])))invalid_project('Invalid invoice row.');
        }
    }
    if(in_array($type,['progress-ring','gauge-dial','quota-card'],true)&&isset($c->value,$c->max)&&$c->value>$c->max)invalid_project('Current value exceeds maximum.');
if($type==='json-tree'&&isset($c->json)){try{$data=json_decode($c->json,false,13,JSON_THROW_ON_ERROR);$count=0;validate_widget_json($data,0,$count);}catch(JsonException){invalid_project('Invalid authored JSON.');}}
}
function validate_element_catalogue(stdClass $n,string $type,array $rules): void {
    if(!in_array($type,$rules['types'],true))invalid_project('Unsupported element type.');$style=object_value($n->style??null,'Element style');if(property_exists($style,'opacity'))number_value($style->opacity,'Element opacity',0,1);validate_widget_content($n,$type,$rules);validate_widget_source_node($n,$rules);validate_container_variant_node($n);
    if(property_exists($n,'colorBindings'))foreach(get_object_vars(object_value($n->colorBindings,'Color token bindings')) as $key=>$token){if(!in_array($key,['background','color','borderColor'],true)||!in_array($token,$rules['colorTokenIds']??['primary','secondary','accent','surface','background','text','muted','border'],true))invalid_project('Unsupported color token binding.');}
    if(property_exists($n,'zTier')&&!in_array($n->zTier,['base','sticky','dropdown','drawer','modal','toast'],true))invalid_project('Unsupported website stacking tier.');
    $effect=$n->effect??'none';if(!is_string($effect)||!array_key_exists($effect,$rules['effects']))invalid_project('Unsupported effect preset.');$e=$rules['effects'][$effect];if($e['types']!==null&&!in_array($type,$e['types'],true))invalid_project('Effect is incompatible with this element type.');
    if(property_exists($n,'effectSettings'))validate_preset_values($n->effectSettings,$e['controls'],'Effect settings');validate_source_variant($n->effectSourceRef??null,"effect",$effect,$n->effectSettings??null,$rules);validate_precision_effect($n,$effect);validate_ambient_effect($n,$effect);$restriction=$rules['sourceRoutes'][$n->effectSourceRef??'']['types']??null;if($restriction!==null&&!in_array($type,$restriction,true))invalid_project('Source effect is incompatible with this element.');
    if(property_exists($n,'effectBaseStyle')){foreach(get_object_vars(object_value($n->effectBaseStyle,'Effect base style')) as $key=>$record){if(!in_array($key,$e['styleKeys'],true))invalid_project('Effect base style contains an unsupported property.');$r=object_value($record,'Effect base style entry');$keys=array_keys(get_object_vars($r));sort($keys);if(!is_bool($r->present??null)||($r->present&&$keys!==['present','value'])||(!$r->present&&$keys!==['present']))invalid_project('Effect base style entry is malformed.');}}
    $m=$n->motion??null;$motionRef=$n->motionSourceRef??null;if($motionRef!==null&&$motionRef!==''){if(!is_string($motionRef)||!isset($rules['motionSourceRoutes'][$motionRef])||!$m instanceof stdClass)invalid_project('Unknown or invalid motion source variant.');$route=$rules['motionSourceRoutes'][$motionRef];if(($m->id??null)!==$route['presetId']||($route['types']!==null&&!in_array($type,$route['types'],true)))invalid_project('Motion source variant does not match its preset or target.');$actual=get_object_vars($m);unset($actual['id']);$expected=$route['settings'];ksort($actual);ksort($expected);if(array_keys($actual)!==array_keys($expected))invalid_project('Motion source variant control shape differs.');foreach($actual as $k=>$v){if(is_int($v)||is_float($v)){if(!is_numeric($expected[$k])||abs((float)$v-(float)$expected[$k])>1e-10)invalid_project('Motion source variant setting differs.');}elseif($v!==$expected[$k])invalid_project('Motion source variant setting differs.');}}if($m===null)return;if(is_string($m)){if(!array_key_exists($m,$rules['motions']))invalid_project('Unsupported motion preset.');$legacyRule=$rules['motions'][$m];validate_context_motion($n,$m,$m);validate_control_motion($n,$m,$m);validate_reveal_motion($n,$m,$m);validate_linked_event_motion($n,$m,$m);validate_visitor_motion($n,$m,$m);if(($legacyRule['types']??null)!==null&&!in_array($type,$legacyRule['types'],true))invalid_project('Motion is incompatible with element.');return;} $m=object_value($m,'Motion settings');
    $id=$m->id??null;if(!is_string($id)||!array_key_exists($id,$rules['motions']))invalid_project('Unsupported motion preset.');$rule=$rules['motions'][$id];validate_context_motion($n,$id,$m);validate_control_motion($n,$id,$m);validate_reveal_motion($n,$id,$m);validate_linked_event_motion($n,$id,$m);validate_visitor_motion($n,$id,$m);if(($rule['types']??null)!==null&&!in_array($type,$rule['types'],true))invalid_project('Motion is incompatible with element.');if(in_array($id,['m157','m174'],true)&&is_string($n->style->filter??null)&&preg_match('/grayscale\(|sepia\(/i',$n->style->filter))invalid_project('Conflicting authored color filter and motion.');if($rule['trigger']==='scroll'&&(($m->duration??1000)!==1000||($m->delay??0)!==0||($m->iterations??1)!==1))invalid_project('Scroll timeline timing is fixed.');foreach(get_object_vars($m) as $key=>$value){if(!in_array($key,['id','duration','delay','easing','intensity','iterations'],true))invalid_project('Motion settings contain an unsupported control.');}
    if($id==='none'){if(count(get_object_vars($m))!==1)invalid_project('Static motion cannot contain animation settings.');return;}
    // The previous editor persisted just duration and delay, even above the playback clamp.
    // Keep those legacy authored values within the former UI range; all new control records are exact.
    $legacy=$rule['legacy']&&!property_exists($m,'intensity')&&!property_exists($m,'easing')&&!property_exists($m,'iterations');
    $iterations=$m->iterations??$rule['iterations'];if(!is_int($iterations)||($rule['repeatable']?($iterations<1||$iterations>3):$iterations!==$rule['iterations']))invalid_project('Invalid motion cycles.');
    if(property_exists($m,'duration'))number_value($m->duration,'Motion duration',$legacy?50:$rule['durationMin'],$legacy?10000:min((int)floor(5000/$iterations),$rule['trigger']==='pointer'?600:(($rule['mode']??'')==='text-v3'?2000:(in_array($rule['trigger'],['hover-focus','press'],true)?2500:5000))));
    if(property_exists($m,'delay'))number_value($m->delay,'Motion delay',0,$legacy?10000:$rule['delayMax']);
    if(property_exists($m,'easing')&&(!is_string($m->easing)||!in_array($m->easing,$rules['easings'],true)||($rule['trigger']==='pointer'&&$m->easing!=='ease-out')))invalid_project('Unsupported motion easing.');
    if(property_exists($m,'intensity'))number_value($m->intensity,'Motion intensity',10,200);
}
function validate_woff2_data(mixed $value): void {
    $prefix='data:font/woff2;base64,';if(!is_string($value)||strlen($value)>1900000)invalid_project('Local font data exceeds bounds.');if($value==='')return;
    if(!str_starts_with($value,$prefix))invalid_project('Use local WOFF2 font data.');$encoded=substr($value,strlen($prefix));$bytes=base64_decode($encoded,true);
    if($bytes===false||base64_encode($bytes)!==$encoded||strlen($bytes)<50||strlen($bytes)>intdiv(1900000-strlen($prefix),4)*3)invalid_project('Invalid local WOFF2 bytes.');
    $h=unpack('Nsignature/Nflavor/Nlength/ntables/nreserved/Nsfnt/Ncompressed/Nmajor/NmetaOffset/NmetaLength/NmetaOriginal/NprivateOffset/NprivateLength',$bytes);
    if(!$h||$h['signature']!==0x774f4632||!in_array($h['flavor'],[0x00010000,0x4f54544f],true)||$h['length']!==strlen($bytes)||$h['tables']<1||$h['tables']>128||$h['reserved']!==0||$h['sfnt']<12+16*$h['tables']||$h['sfnt']>16777216||$h['compressed']<1||$h['compressed']>$h['length']-48-$h['tables'])invalid_project('Invalid local WOFF2 header.');
    $least=48+$h['tables']+$h['compressed'];$bounds=fn($offset,$size)=>$offset>=$least&&$size>0&&$offset+$size<=$h['length'];
    if($h['metaOffset']===0?($h['metaLength']!==0||$h['metaOriginal']!==0):(!$bounds($h['metaOffset'],$h['metaLength'])||$h['metaOriginal']<1||$h['metaOriginal']>16777216))invalid_project('Invalid WOFF2 metadata bounds.');
    if($h['privateOffset']===0?$h['privateLength']!==0:!$bounds($h['privateOffset'],$h['privateLength']))invalid_project('Invalid WOFF2 private data bounds.');
    if($h['metaOffset']&&$h['privateOffset']&&$h['metaOffset']+$h['metaLength']>$h['privateOffset'])invalid_project('Overlapping WOFF2 metadata.');
}
function validate_rss_project(stdClass $p): void {
    $rss=$p->settings->S089??null;if(!($rss->enabled??false))return;
    $base=$p->settings->S081??null;$url=$base->url??'';$parts=is_string($url)?parse_url($url):false;
    if(!($base->enabled??false)||!$parts||!in_array(strtolower($parts['scheme']??''),['http','https'],true)||empty($parts['host'])||isset($parts['user'])||isset($parts['pass'])||isset($parts['query'])||isset($parts['fragment'])||preg_match('/[\s\\\\]/',$url))invalid_project('RSS requires a valid canonical public base URL.');
    $entries=$rss->entries??'';$lines=array_values(array_filter(array_map('trim',preg_split('/\r?\n/',$entries)),fn($v)=>$v!==''));if(count($lines)<1||count($lines)>50)invalid_project('RSS needs 1–50 publication rows.');
    $seen=[];foreach($lines as $line){$parts=array_map('trim',explode('|',$line));if(count($parts)<3)invalid_project('RSS needs slug, UTC publication date and summary.');$slug=$parts[0];$date=$parts[1];$summary=implode(' | ',array_slice($parts,2));$dt=DateTimeImmutable::createFromFormat('!Y-m-d\TH:i:s\Z',$date,new DateTimeZone('UTC'));if(!$slug||!$dt||$dt->format('Y-m-d\TH:i:s\Z')!==$date||strlen($summary)>1000)invalid_project('Invalid RSS publication row.');$matches=[];$normalized=strtolower(trim($slug,'/'));foreach($p->pages as $page)if($page->id===$slug||strtolower(trim($page->slug,'/'))===$normalized)$matches[]=$page->id;if(count($matches)!==1||isset($seen[$matches[0]]))invalid_project('RSS contains a missing or duplicate page.');$seen[$matches[0]]=true;}
}
function validate_custom_html_record(string $id,stdClass $record,array &$globalIds): void {
    if(!($record->enabled??false))return;if(!($record->acknowledged??false))invalid_project('Acknowledge export-only HTML.');
    $raw=$record->html??'';if(!is_string($raw)||strlen($raw)>16000||preg_match('/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/',$raw))invalid_project('Invalid custom HTML.');
    $head=$id==='S136';$body=['span','strong','em','b','i','small','mark','code','cite','a','time','br','kbd','samp','abbr','sub','sup','div','section','aside','header','footer','p','h1','h2','h3','h4','h5','h6','pre','blockquote','ul','ol','li','dl','dt','dd','hr','address','details','summary'];$void=['meta','br','hr'];$meta=[];$stack=[];$count=0;
    preg_match_all('~<(?:[^<>"\']|"[^"]*"|\'[^\']*\')*>|[^<]+~s',$raw,$tokens);if(implode('',$tokens[0])!==$raw)invalid_project('Malformed custom HTML.');
    foreach($tokens[0] as $token){if($token[0]!=='<'){if($head&&trim($token)!=='')invalid_project('Custom head supports metadata only.');continue;}
        if(++$count>512||!preg_match('~^<(/?)([A-Za-z][A-Za-z0-9-]*)(.*?)>$~s',$token,$m))invalid_project('Invalid custom HTML tag.');
        $tag=strtolower($m[2]);if($head?$tag!=='meta':!in_array($tag,$body,true))invalid_project('Unsupported custom HTML tag.');
        $tail=$m[3];if($m[1]==='/'){if(trim($tail)!==''||array_pop($stack)!==$tag||in_array($tag,$void,true))invalid_project('Unbalanced custom HTML.');continue;}
        $trim=rtrim($tail);if(str_ends_with($trim,'/')){if(!in_array($tag,$void,true))invalid_project('Invalid self-closing custom HTML.');$tail=substr($trim,0,-1);}
        $attrs=[];$off=0;$len=strlen($tail);while($off<$len){
            if(trim(substr($tail,$off))==='')break;
            if(!preg_match('~\G\s+([A-Za-z][A-Za-z0-9-]*)(?:\s*=\s*(?:"([^"]*)"|\'([^\']*)\'))?~s',$tail,$a,PREG_UNMATCHED_AS_NULL,$off)||strlen($a[0])===0)invalid_project('Invalid custom HTML attribute.');
            $off+=strlen($a[0]);$name=strtolower($a[1]);$v=html_entity_decode($a[2]??$a[3]??'',ENT_QUOTES|ENT_HTML5,'UTF-8');if(isset($attrs[$name])||preg_match('/[\x00-\x1f\x7f]/',$v)||strlen($v)>1000||count($attrs)>=10)invalid_project('Invalid custom HTML attribute value.');
            if($head){if(!in_array($name,['name','content'],true))invalid_project('Unsupported custom head attribute.');}
            else{
                $ok=in_array($name,['id','class','title','aria-label','lang','dir','aria-hidden'],true)||($tag==='a'&&$name==='href')||($tag==='time'&&$name==='datetime')||($tag==='ol'&&in_array($name,['start','reversed'],true))||($tag==='li'&&$name==='value')||($tag==='details'&&$name==='open');
                if(!$ok)invalid_project('Unsupported custom body attribute.');
                if($name==='id'){if(!preg_match('/\Acustom-[A-Za-z0-9_-]{1,80}\z/D',$v)||isset($globalIds[$v]))invalid_project('Duplicate or invalid custom ID.');$globalIds[$v]=true;}
                if($name==='class'&&!preg_match('/\Acustom-[A-Za-z0-9_-]{1,80}(?:\s+custom-[A-Za-z0-9_-]{1,80}){0,7}\z/D',trim($v)))invalid_project('Only custom-* class names are allowed.');
                if($name==='href'&&!preg_match('~\A(?:\#[A-Za-z0-9_-]{0,128}|(?:\./)?[A-Za-z0-9][A-Za-z0-9_-]{0,79}\.html(?:\#[A-Za-z0-9_-]{1,128})?)\z~D',$v))invalid_project('Only local custom HTML links are allowed.');
                if($name==='dir'&&!in_array($v,['ltr','rtl','auto'],true))invalid_project('Invalid custom direction.');
                if($name==='aria-hidden'&&!in_array($v,['true','false'],true))invalid_project('Invalid custom visibility.');
            }$attrs[$name]=$v;
        }
        if($head){$name=strtolower($attrs['name']??'');if(count($attrs)!==2||!array_key_exists('content',$attrs)||!in_array($name,['author','keywords','copyright','application-name','category','subject','publisher','rights'],true)||isset($meta[$name]))invalid_project('Unsupported or duplicate custom metadata.');$meta[$name]=true;}
        if($tag==='a'&&!isset($attrs['href']))invalid_project('Custom local link requires href.');if(!in_array($tag,$void,true)){$stack[]=$tag;if(count($stack)>16)invalid_project('Custom HTML nesting too deep.');}
    }
    if(count($stack))invalid_project('Unbalanced custom HTML.');
}
function validate_custom_css_record(stdClass $record): void {
    if(!($record->enabled??false))return;if(!($record->acknowledged??false))invalid_project('Acknowledge export-only CSS.');
    $raw=$record->source??'';if(!is_string($raw)||strlen($raw)>32768||trim($raw)===''||preg_match('~[\\\\\x00-\x08\x0b\x0c\x0e-\x1f\x7f<]|\xEF\xBB\xBF~',$raw))invalid_project('Invalid local custom CSS.');
    // Analyze quoted strings and comments conservatively, preserving the stored source.
    $text=preg_replace_callback('~"[^"\r\n]*"|\'[^\'\r\n]*\'|/\*.*?\*/~s',fn($m)=>str_starts_with($m[0],'/*')?'':$m[0],$raw);
    if($text===null||preg_match('~(?:https?|ftp|file|data|javascript|vbscript|blob):|//~i',$text)||str_contains($text,'/*')||str_contains($text,'*/'))invalid_project('Remote/resource CSS is not allowed.');
    preg_match_all('/@([A-Za-z0-9_-]+)/',$text,$ats);foreach($ats[1] as $at)if(!in_array(strtolower($at),['media','supports','layer','container','keyframes','-webkit-keyframes','scope','starting-style','page'],true))invalid_project('Unsupported CSS at-rule.');
    if(preg_match('/(?:^|[^A-Za-z0-9_-])(?:url|src|image|image-set|-webkit-image-set|cross-fade|-webkit-cross-fade|paint|element|-moz-element|attr|expression|local|format|tech)\s*\(/i',$text)||preg_match('/(?:^|[^A-Za-z0-9_-])(?:behavior|-ms-behavior|-moz-binding)\s*:/i',$text))invalid_project('Resource-bearing or unsafe custom CSS.');
    $plain=preg_replace('~"[^"\r\n]*"|\'[^\'\r\n]*\'~','',$text);if($plain===null||str_contains($plain,'"')||str_contains($plain,"'")||!str_contains($plain,'{'))invalid_project('Malformed custom CSS.');
    $stack=[];$close=[')'=>'(',']'=>'[','}'=>'{'];foreach(str_split($plain) as $c){if(in_array($c,['(','[','{'],true)){if(count($stack)>=64)invalid_project('Custom CSS nesting too deep.');$stack[]=$c;}elseif(isset($close[$c])&&array_pop($stack)!==$close[$c])invalid_project('Unbalanced custom CSS.');}if(count($stack))invalid_project('Unbalanced custom CSS.');
}
function validate_custom_code_project(stdClass $p): void {
    $ids=[];foreach(['S136','S137','S138'] as $id){$r=$p->settings->$id??null;if($r instanceof stdClass)validate_custom_html_record($id,$r,$ids);}
    $css=$p->settings->S139??null;if($css instanceof stdClass)validate_custom_css_record($css);
    $js=$p->settings->S140??null;if(($js->enabled??false)&&(!($js->acknowledged??false)||trim($js->source??'')===''))invalid_project('Acknowledge and supply export-only JavaScript.');
}
function validate_website_settings(stdClass $p,array $pageIds,array $imageIds,array $containerIds): void {
    if(!property_exists($p,'settings'))return;
    $raw=file_get_contents(__DIR__.'/website-settings-schema.json');$manifest=json_decode($raw===false?'':$raw,true,32,JSON_THROW_ON_ERROR);
    if(($manifest['version']??null)!==1)throw new RuntimeException('Invalid website settings schema');
    foreach(get_object_vars(object_value($p->settings,'Website settings')) as $id=>$value){
        if(!array_key_exists($id,$manifest['settings']))invalid_project('Unsupported website setting '.$id);
        $rules=$manifest['settings'][$id];$members=get_object_vars(object_value($value,'Website setting '.$id));
        foreach($members as $key=>$v){
            if(!array_key_exists($key,$rules))invalid_project('Unsupported website setting field '.$id.'.'.$key);
            $r=$rules[$key];$t=$r['type'];$label=$id.'.'.$key;
            if($t==='checkbox'){if(!is_bool($v))invalid_project($label.' must be boolean.');}
            elseif($t==='number')number_value($v,$label,(float)$r['min'],(float)$r['max']);
            elseif($t==='color'){if(!is_string($v)||!preg_match('/\A#[0-9a-fA-F]{6}\z/D',$v))invalid_project($label.' must be a hex color.');}
            elseif($t==='select'){if(!in_array($v,$r['options'],true))invalid_project($label.' is unsupported.');}
            elseif($t==='page'||$t==='element'||$t==='container'){if(!is_string($v)||($v!==''&&!isset(($t==='page'?$pageIds:($t==='container'?$containerIds:$imageIds))[$v])))invalid_project($label.' references a missing item.');}
            elseif($t==='font')validate_woff2_data($v);
            elseif($t==='image'){text_value($v,$label,min(2*1024*1024,(int)$r['maxLength']),true);if($v!==''&&(!preg_match('/\Adata:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+\/=]+\z/Di',$v)||($r['mime']!==null&&!str_starts_with($v,'data:'.$r['mime'].';'))))invalid_project($label.' must be an embedded image.');}
            elseif($t==='text'||$t==='textarea')text_value($v,$label,(int)$r['maxLength'],true);
            else invalid_project('Unsupported website field type.');
        }
        if($id==='S050'&&($members['enabled']??false)===true){$a=$members['widescreen']??1920;$b=$members['desktop']??1440;$c=$members['tablet']??1024;$d=$members['mobile']??480;if(!($a>$b&&$b>$c&&$c>$d))invalid_project('Breakpoint widths must strictly descend.');}
    }
    $font=$p->settings->S054??null;if(($font->enabled??false)&&empty($font->data))invalid_project('Enable a verified local font only after uploading WOFF2 data.');
    $masters=[];foreach(['S111','S112'] as $id){$record=$p->settings->$id??null;if(!($record->enabled??false))continue;$root=$record->containerId??'';if(!isset($containerIds[$root])||isset($masters[$root]))invalid_project('Shared header and footer require distinct valid root containers.');$masters[$root]=true;}
    validate_rss_project($p);validate_custom_code_project($p);
    $settings=$p->settings;$format=$settings->S145->format??'vanilla';
    if(($settings->S095->enabled??false)&&$format==='react-vite')invalid_project('S095 requires final static package bytes, not React source.');
    if(($settings->S100->enabled??false)&&$format!=='php-mariadb')invalid_project('S100 requires local PHP forms target.');
    if(($settings->S104->enabled??false)&&!($settings->S092->enabled??false))invalid_project('S104 requires optional local script consent gate S092.');
    if(($settings->S092->enabled??false)&&(!($settings->S091->enabled??false)||!($settings->S140->enabled??false)||($settings->S134->enabled??false)||($settings->S095->enabled??false)||$format==='react-vite'))invalid_project('S092 requires S091 and acknowledged local S140; incompatible with S134, S095 or React.');
    $maintenance=$p->settings->S106??null;$coming=$p->settings->S107??null;
    if(($maintenance->enabled??false)&&($coming->enabled??false))invalid_project('Choose maintenance or coming soon, not both.');
    foreach([$maintenance,$coming] as $mode){if(($mode->enabled??false)&&(!is_string($mode->pageId??null)||!isset($pageIds[$mode->pageId])))invalid_project('Select an existing page for the temporary package.');}
    if(($coming->enabled??false)&&($coming->countdown??true)){$launch=$coming->launchAt??'2028-01-01T00:00:00Z';$date=is_string($launch)?DateTimeImmutable::createFromFormat('!Y-m-d\TH:i:s\Z',$launch,new DateTimeZone('UTC')):false;if(!$date||$date->format('Y-m-d\TH:i:s\Z')!==$launch)invalid_project('Invalid UTC launch time.');}
}
function validate_responsive_overrides(stdClass $n,string $type,array $ids):void {
    if(!property_exists($n,'responsiveOverrides'))return;
    $map=object_value($n->responsiveOverrides,'Responsive overrides');
    if(count(get_object_vars($map))>12)invalid_project('Too many responsive overrides.');
    $geometry=['x'=>[-1000000,1000000],'y'=>[-1000000,1000000],'w'=>[0.01,100000],'h'=>[0.01,100000],'rotation'=>[-360000,360000]];
    $numeric=['fontSize'=>[8,240],'fontWeight'=>[100,900],'borderWidth'=>[0,32],'borderRadius'=>[0,500],'padding'=>[0,160],'gap'=>[0,160],'opacity'=>[0,1],'gridColumns'=>[1,12]];
    $colors=['background','color','borderColor'];
    $choices=['textAlign'=>['left','center','right','justify'],'objectFit'=>['cover','contain','fill'],'alignItems'=>['start','center','end','stretch','flex-start','flex-end'],'justifyContent'=>['start','center','end','stretch','space-between','space-around','space-evenly','flex-start','flex-end'],'direction'=>['row','column']];
    foreach(get_object_vars($map) as $id=>$raw){if(!isset($ids[$id]))invalid_project('Unknown responsive breakpoint.');$patch=object_value($raw,'Responsive patch');
        foreach(get_object_vars($patch) as $key=>$v){
            if($key==='geometry'){foreach(get_object_vars(object_value($v,'Responsive geometry')) as $k=>$val){if(!isset($geometry[$k]))invalid_project('Unknown responsive geometry.');number_value($val,$k,...$geometry[$k]);}}
            elseif($key==='style'){foreach(get_object_vars(object_value($v,'Responsive style')) as $k=>$val){if(isset($numeric[$k]))number_value($val,$k,...$numeric[$k]);elseif(in_array($k,$colors,true)){if(!is_string($val)||!preg_match('/\A#[a-fA-F0-9]{6}\z/D',$val))invalid_project('Invalid responsive color.');}elseif(!isset($choices[$k])||!in_array($val,$choices[$k],true))invalid_project('Unsupported responsive style.');}}
            elseif($key==='visible'){if(!is_bool($v))invalid_project('Invalid responsive visibility.');}
            elseif($key==='anchor'){if(!in_array($v,['left','right','center','stretch'],true))invalid_project('Invalid responsive anchor.');}
            elseif($key==='layout'){if($type!=='container'||!in_array($v,['free','stack','grid'],true))invalid_project('Invalid responsive layout.');}
            else invalid_project('Unknown responsive override field.');
        }
    }
}
function validate_named_color_tokens(stdClass $p): array {
    $ids=['primary','secondary','accent','surface','background','text','muted','border'];
    if(!property_exists($p,'colorTokens'))return $ids;
    $tokens=get_object_vars(object_value($p->colorTokens,'Named project color tokens'));if(count($tokens)>128)invalid_project('Named color token limit is 128.');
    foreach($tokens as $id=>$value){if(!is_string($id)||strlen($id)>42||!preg_match('/\Abrand-[a-z][a-z0-9]*(?:-[a-z0-9]+)*-(?:50|100|200|300|400|500|600|700|800|900|950)\z/D',$id)||!is_string($value)||!preg_match('/\A#[0-9a-fA-F]{6}\z/D',$value))invalid_project('Invalid named project color token.');$ids[]=$id;}
    return $ids;
}
function validate_project(mixed $value,bool $creating=false): stdClass {
    $p=object_value($value,'Project');$count=0;bounded_json($p,0,$count);$catalog=catalog_schema();$catalog['colorTokenIds']=validate_named_color_tokens($p);
    if(($p->schemaVersion??null)!==1)invalid_project('Unsupported project schema version.');
    if($creating&&(!isset($p->id)||$p->id===''))$p->id=new_project_id();$p->id=project_id($p->id??null);
    text_value($p->name??null,'Project name',255);
    if(!isset($p->pages)||!is_array($p->pages)||count($p->pages)<1||count($p->pages)>100)invalid_project('Use between 1 and 100 pages.');
    if(!isset($p->breakpoints)||!is_array($p->breakpoints)||count($p->breakpoints)>32)invalid_project('Breakpoints must be an array (maximum 32).');
    $responsiveRows=[];$configured=($p->settings->S050->enabled??false)===true;$named=['widescreen'=>1920,'desktop'=>1440,'tablet'=>1024,'mobile'=>480];if($configured)foreach($named as $bid=>$bw)$named[$bid]=$p->settings->S050->$bid??$bw;
foreach($p->breakpoints as $b){if(!is_object($b))continue;$bid=$b->id??$b->name??null;$bw=$b->maxWidth??$b->width??null;if(is_string($bid)&&preg_match('/\A[A-Za-z0-9_-]{1,120}\z/D',$bid)&&(is_int($bw)||is_float($bw))&&$bw>=200&&$bw<=100000&&!isset($responsiveRows[$bid])&&!($configured&&isset($named[$bid])))$responsiveRows[$bid]=$bw;}
foreach($named as $bid=>$bw)if(!isset($responsiveRows[$bid]))$responsiveRows[$bid]=$bw;
arsort($responsiveRows,SORT_NUMERIC);$responsiveIds=array_fill_keys(array_keys(array_slice($responsiveRows,0,12,true)),true);$ids=[];$pageIds=[];$imageIds=[];$containerIds=[];$slugs=[];$total=0;
    foreach($p->pages as $entry){$page=object_value($entry,'Page');$id=project_id($page->id??null);if(isset($ids[$id]))invalid_project('Duplicate project-wide page or layer ID.');$ids[$id]=true;$pageIds[$id]=true;
        text_value($page->name??null,'Page name',255);$slug=text_value($page->slug??null,'Page slug',255,true);
        if(!preg_match('/\A(?:\/)?(?:[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*)?\/?\z/D',$slug))invalid_project('Page slug must be a safe local route.');
        $slugKey=strtolower(trim($slug,'/'));if(isset($slugs[$slugKey]))invalid_project('Duplicate page route.');$slugs[$slugKey]=true;
        number_value($page->width??null,'Page width',1,100000);number_value($page->height??null,'Page height',1,100000);text_value($page->background??null,'Page background',2048,true);validate_page_catalogue($page,$catalog);
        if(!isset($page->elements)||!is_array($page->elements)||count($page->elements)>5000)invalid_project('Page elements must be an array (maximum 5,000).');$parents=[];$types=[];
        foreach($page->elements as $v){$n=object_value($v,'Element');$nid=project_id($n->id??null);if(isset($ids[$nid]))invalid_project('Duplicate project-wide layer ID.');$ids[$nid]=true;if(++$total>20000)invalid_project('Project exceeds 20,000 layers.');
            $type=text_value($n->type??null,'Element type',128);validate_element_catalogue($n,$type,$catalog);validate_responsive_overrides($n,$type,$responsiveIds);$types[$nid]=$type;if(in_array($type,['image','figure'],true))$imageIds[$nid]=true;text_value($n->name??null,'Element name',255);
            foreach(['x','y','z'] as $k)number_value($n->$k??null,$k,-1000000,1000000);foreach(['w','h'] as $k)number_value($n->$k??null,$k,0.01,100000);number_value($n->rotation??null,'Rotation',-360000,360000);
            object_value($n->style??null,'Element style');$content=object_value($n->content??null,'Element content');if(isset($content->text))text_value($content->text,'Element text',1024*1024,true);if(isset($content->src))safe_url($content->src,'Media source',true,$type==='video'||($catalog['widgetFields'][$type]['src']['video']??false));if(isset($content->poster))safe_url($content->poster,'Video poster',true,false);if(isset($content->href))safe_url($content->href,'Link target',false);
            if(!property_exists($n,'parentId'))invalid_project('Element parentId is required (null for root).');$parent=$n->parentId===null?null:project_id($n->parentId);if($parent===$nid)invalid_project('Element cannot parent itself.');$parents[$nid]=$parent;if($type==='container'&&$parent===null)$containerIds[$nid]=true;
        }
        validate_container_variant_tree($page->elements,$p->settings??null);validate_widget_source_tree($page->elements,$catalog);validate_reveal_tree($page->elements);validate_nav_page($page->elements);validate_interactive_light_page($page->elements,$p,array_slice($responsiveRows,0,12,true));foreach($parents as $child=>$parent){if($parent!==null&&($types[$parent]??null)!=='container')invalid_project('Only a container may own editable children.');}
        // Linear parent-chain visit, bounded nesting; do not recurse attacker-controlled graph.
        $depths=[];foreach($parents as $nid=>$parent){$seen=[];$cur=$nid;while($cur!==null&&!isset($depths[$cur])){if(!array_key_exists($cur,$parents))invalid_project('Element parent is missing or on another page.');if(isset($seen[$cur])||count($seen)>128)invalid_project('Cyclic or overly deep parent hierarchy.');$seen[$cur]=true;$cur=$parents[$cur];}$depth=$cur===null?0:$depths[$cur];foreach(array_reverse(array_keys($seen)) as $visited){if(++$depth>128)invalid_project('Cyclic or overly deep parent hierarchy.');$depths[$visited]=$depth;}}
    }
    if(!is_string($p->activePageId??null)||!isset($pageIds[$p->activePageId]))invalid_project('Active page is missing.');
    validate_website_settings($p,$pageIds,$imageIds,$containerIds);validate_component_project($p,$catalog,$responsiveIds);validate_php_form_project($p);validate_local_dataset_project($p);validate_data_view_project($p);validate_local_record_project($p);
    $encoded=json_encode($p,JSON_THROW_ON_ERROR|JSON_UNESCAPED_SLASHES|JSON_UNESCAPED_UNICODE);if(strlen($encoded)>MAX_PROJECT)error_api(413,'project_too_large','Project exceeds the 7 MiB storage limit.');return $p;
}