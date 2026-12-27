<?php
declare(strict_types=1);
function invalid_project(string $message):never{throw new InvalidArgumentException($message);}
require_once __DIR__.'/../api/video-slot-validation.php';
try{validate_embedded_video_slot(stream_get_contents(STDIN));echo json_encode(['ok'=>true]);}catch(Throwable $e){echo json_encode(['ok'=>false,'message'=>$e->getMessage()]);}