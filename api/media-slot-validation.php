<?php
declare(strict_types=1);
/* Isolated native admission for explicit embedded image slots. No arbitrary
 * relative paths or remote media. Header dimensions before any browser decode. */
function validate_embedded_image_slot(mixed $value): void {
    if($value==='')return;
    if(!is_string($value)||strlen($value)>2*1024*1024)invalid_project('Embedded image exceeds slot limit.');
    if(str_starts_with($value,'data:image/svg+xml;base64,')){try{validate_canonical_svg_data($value);$raw=base64_decode(substr($value,strlen('data:image/svg+xml;base64,')),true);$root=explode('>',$raw,2)[0];preg_match('/(?:^|\s)width="([0-9.eE+-]+)(?:px)?"/',$root,$w);preg_match('/(?:^|\s)height="([0-9.eE+-]+)(?:px)?"/',$root,$h);if(isset($w[1])&&(float)$w[1]>8192||isset($h[1])&&(float)$h[1]>8192||isset($w[1],$h[1])&&(float)$w[1]*(float)$h[1]>16777216)invalid_project('SVG intrinsic dimensions exceed bounds.');return;}catch(InvalidArgumentException $e){invalid_project($e->getMessage());}}
    if(!preg_match('~\Adata:(image/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/]+={0,2})\z~D',$value,$m))invalid_project('Choose a verified embedded local image.');
    $bytes=base64_decode($m[2],true);if($bytes===false||strlen($bytes)<12||strlen($bytes)>1400000||base64_encode($bytes)!==$m[2])invalid_project('Invalid or oversized embedded image bytes.');
    // getimagesizefromstring inspects header dimensions without raster expansion.
    $info=@getimagesizefromstring($bytes);if($info===false||($info['mime']??'')!==$m[1]||$info[0]<1||$info[1]<1||$info[0]>8192||$info[1]>8192||$info[0]*$info[1]>16777216)invalid_project('Image signature or dimensions are invalid.');
}