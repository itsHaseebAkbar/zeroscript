<?php
declare(strict_types=1);
/* Isolated typed guard for original expansion kinds. Include from central
 * validation.php and invoke before generic widgetFields strict branch.
 * Returns true iff this legacy type was handled; false otherwise. */
function validate_legacy_widget_content(stdClass $content,string $type,array $rules):bool{
    $types=['quote','code-block','definition-list','data-table','figure','badge','alert','progress','meter','rating','statistic','pricing-card','testimonial','feature-card','callout','accordion','breadcrumbs','navigation','checklist','select','radio-group','checkbox','range','color-picker','file-input','timeline','steps','bar-chart','address'];
    if(!in_array($type,$types,true))return false;
    $fields=$rules['widgetFields'][$type]??null;
    if(!is_array($fields))throw new RuntimeException('Legacy widget schema is missing for '.$type);
    $count=0;
    foreach(get_object_vars($content)as$key=>$value){
        if(strlen($key)>128||in_array($key,['__proto__','prototype','constructor'],true)||preg_match('/[\x00-\x1f\x7f]/',$key))invalid_project('Unsafe legacy content key.');
        // Maintain the existing generic link/media guard even where a legacy
        // renderer ignores one of these keys. Media has its own 2 MiB base64
        // bound; never pass figure src through the generic 80 KB text bound.
        if(in_array($key,['href','src','poster'],true)){safe_url($value,'Legacy '.$key,$key!=='href',false);continue;}
        if(!array_key_exists($key,$fields)){bounded_json($value,0,$count);continue;}
        $f=$fields[$key];
        if($f['type']==='checkbox'){if(!is_bool($value))invalid_project('Invalid legacy boolean: '.$key);}
        elseif($f['type']==='number'){number_value($value,'Legacy '.$key,(float)$f['min'],(float)$f['max']);}
        else{text_value($value,'Legacy '.$key,80000,true);if(mb_strlen($value,'UTF-8')>20000)invalid_project('Legacy text exceeds 20,000 characters.');}
        if(!empty($f['options'])&&!in_array($value,$f['options'],true))invalid_project('Invalid legacy choice: '.$key);
    }
    if($type==='color-picker'&&property_exists($content,'valueText')&&!preg_match('/\A#[0-9a-f]{6}\z/iD',$content->valueText))invalid_project('Legacy color must be six-digit hex.');
    if(array_key_exists('itemsText',$fields)&&property_exists($content,'itemsText')){
        $rows=array_values(array_filter(array_map('trim',preg_split('/\r?\n/',$content->itemsText)),fn($x)=>$x!==''));
        if(count($rows)>100)invalid_project('Legacy widget supports at most 100 rows.');
        foreach($rows as$row){if(mb_strlen($row,'UTF-8')>1000)invalid_project('Legacy widget rows exceed 1,000 characters.');if(in_array($type,['navigation','breadcrumbs'],true)){$cells=explode('|',$row);$href=trim($cells[1]??'');if($href!=='')safe_url($href,'Legacy nested navigation destination',false);}}
    }
    if($type==='data-table'&&property_exists($content,'headers')&&count(array_filter(array_map('trim',explode('|',$content->headers)),fn($x)=>$x!==''))>16)invalid_project('Legacy table supports at most 16 headings.');
    // Deliberately do not normalize historical meter/range/progress ordering,
    // selected indexes, ragged/short rows, or clamped visual values. Existing
    // renderer has safe fallback semantics and the stored authored bytes stay
    // unchanged. New UI can separately offer corrective warnings.
    return true;
}
