<?php
declare(strict_types=1);
require_once __DIR__.'/../api/bootstrap.php';
require_once __DIR__.'/../api/validation.php';
require_once __DIR__.'/../api/legacy-widget-validation.php';
$input=json_decode(stream_get_contents(STDIN),false,64,JSON_THROW_ON_ERROR);
$schema=['widgetFields'=>json_decode(json_encode($input->fields,JSON_THROW_ON_ERROR),true,64,JSON_THROW_ON_ERROR)];
$out=[];
foreach($input->cases as $case){
  try{
    $handled=validate_legacy_widget_content($case->content,$case->type,$schema);
    $out[]=['ok'=>$handled,'content'=>$case->content];
  } catch(ApiError $e){$out[]=['ok'=>false,'status'=>$e->status,'error'=>$e->getMessage()];}
}
echo json_encode($out,JSON_THROW_ON_ERROR|JSON_UNESCAPED_SLASHES|JSON_UNESCAPED_UNICODE);
