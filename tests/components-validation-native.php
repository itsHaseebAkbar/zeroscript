<?php
declare(strict_types=1);
require_once __DIR__.'/../api/bootstrap.php';
require_once __DIR__.'/../api/validation.php';
require_once __DIR__.'/../api/components-validation.php';
try {
 $data=json_decode(stream_get_contents(STDIN),false,64,JSON_THROW_ON_ERROR);
 $p=validate_project($data);
 $bp=[];foreach($p->breakpoints as $row)$bp[$row->id]=true;foreach(['widescreen','desktop','tablet','mobile'] as $id)$bp[$id]=true;
 validate_component_project($p,catalog_schema(),$bp);
 echo json_encode(['ok'=>true]);
}catch(ApiError $e){echo json_encode(['ok'=>false,'status'=>$e->status,'error'=>$e->getMessage()]);}
