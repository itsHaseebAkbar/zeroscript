<?php
declare(strict_types=1);
function validate_app_widget_content(stdClass $c,string $type):void {
    $types=['task-board','notification-inbox','onboarding-progress','planning-matrix','shortcut-sheet','uptime-history','maintenance-card','monthly-calendar','weekly-schedule','daily-agenda','slot-picker','timezone-converter','event-tile','agenda-tracks','calendar-download','local-poll','leaderboard','achievements','venue-directions','reading-progress','local-search-list','recipe-checklist'];
    if(!in_array($type,$types,true))return;
    foreach(get_object_vars($c)as $v)if(is_string($v)&&preg_match('/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/',$v))invalid_project('App field has unsafe control characters.');
    if($type==='recipe-checklist')foreach(['ingredients','steps']as $key){$lines=array_filter(array_map('trim',preg_split('/\r?\n/',$c->$key??'')));if(count($lines)>100)invalid_project('Too many recipe lines.');}
    $time=fn($v)=>is_string($v)&&preg_match('/\A(?:[01]\d|2[0-3]):[0-5]\d\z/D',$v);
    $utc=fn($v)=>is_string($v)&&preg_match('/\A\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\dZ\z/D',$v)&&widget_date_valid('date',substr($v,0,10));
    if($type==='monthly-calendar'&&(!preg_match('/\A\d{4}-(?:0[1-9]|1[0-2])\z/D',$c->month??'')||(int)substr($c->month,0,4)<1))invalid_project('Invalid calendar month.');
    if($type==='event-tile'&&!widget_date_valid('date',$c->date??''))invalid_project('Invalid event date.');
    if(in_array($type,['maintenance-card','calendar-download'],true)&&(!$utc($c->start??null)||!$utc($c->end??null)||$c->end<=$c->start))invalid_project('Invalid UTC event interval.');
    if($type==='timezone-converter'&&!$utc($c->utc??null))invalid_project('Invalid UTC time.');
    if(!isset($c->itemsText)||$c->itemsText==='')return;
    $rows=array_values(array_filter(array_map('trim',preg_split('/\r?\n/',$c->itemsText)),fn($s)=>$s!==''));
    if(count($rows)>($type==='task-board'?50:100))invalid_project('Too many app rows.');
    $dates=[];foreach($rows as $line){$r=array_map('trim',explode('|',$line));[$a,$b,$x,$y]=array_pad($r,4,'');if($a==='')invalid_project('Blank app row.');if($type==='task-board'&&mb_strlen($a,'UTF-8')>200)invalid_project('Task label too long.');if(in_array($type,['slot-picker','local-poll','leaderboard'],true)){$key=mb_strtolower($a,'UTF-8');if(isset($dates[$key]))invalid_project('Duplicate authored time or label.');$dates[$key]=true;}
        if(in_array($type,['task-board','notification-inbox','onboarding-progress','achievements','slot-picker'],true)&&(count($r)!==2||!in_array($b,['true','false'],true)))invalid_project('Expected local label and boolean.');if($type==='slot-picker'&&!$time($a))invalid_project('Invalid local time slot.');
        if($type==='shortcut-sheet'&&(count($r)!==2||$b===''))invalid_project('Invalid shortcut row.');
        if($type==='uptime-history'){if(count($r)!==2||!widget_date_valid('date',$a)||!in_array($b,['up','partial','down'],true)||isset($dates[$a]))invalid_project('Invalid uptime date/status.');$dates[$a]=true;}
        if($type==='monthly-calendar'&&(count($r)!==2||!widget_date_valid('date',$a)||$b===''||!str_starts_with($a,$c->month.'-')))invalid_project('Invalid calendar row.');
        if($type==='weekly-schedule'&&(count($r)!==4||!in_array($a,['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],true)||!$time($b)||!$time($x)||$x<=$b||$y===''))invalid_project('Invalid weekly schedule.');
        if($type==='daily-agenda'&&(count($r)!==4||!$time($a)||$b===''))invalid_project('Invalid daily agenda.');
        if($type==='agenda-tracks'&&(count($r)!==4||$b===''||!$time($x)||$y===''))invalid_project('Invalid agenda track.');
        if(in_array($type,['local-poll','leaderboard'],true)&&(count($r)!==2||!widget_numeric($b)||($type==='local-poll'&&floor((float)$b)!==(float)$b)))invalid_project('Invalid authored vote or score.');
        if($type==='local-search-list'){if(count($r)!==3||$x==='')invalid_project('Invalid search link row.');safe_url($x,'Local search link',false);}
        if($type==='planning-matrix'){$headers=array_map('trim',explode('|',$c->headers??''));if(count($headers)<2||count($headers)>16||in_array('',$headers,true)||count($headers)!==count($r)||array_diff(array_slice($r,1),['true','false']))invalid_project('Invalid planning matrix.');}
    }
}