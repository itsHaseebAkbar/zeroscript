<?php
declare(strict_types=1);
const BACKUP_FORMAT='zeroscript.project.backup';
const BACKUP_VERSION=1;
const BACKUP_META_MAX=4096;
const JSON_FLAGS=JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES;
function backup_error(string $message,string $code='invalid_backup'): never { error_api(422,$code,$message); }
function exact_fields(stdClass $o,array $expected): bool { $keys=array_keys(get_object_vars($o));sort($keys);sort($expected);return $keys===$expected; }
function relative_media_warning(stdClass $p): array {
    // Authored content.src and video poster are supported media fields. Data URIs are self-contained.
    $count=0;foreach($p->pages as $page){foreach($page->elements as $node){foreach(['src','poster'] as $key){$src=$node->content->$key??'';if(is_string($src)&&$src!==''&&!str_starts_with(strtolower($src),'data:'))++$count;}}}
    foreach($p->componentDefinitions??[] as $definition)foreach($definition->nodes??[] as $node)foreach(['src','poster'] as $key){$src=$node->content->$key??'';if(is_string($src)&&$src!==''&&!str_starts_with(strtolower($src),'data:'))++$count;}
    return ['relativeMediaReferences'=>$count];
}
function backup_expected_revision(mixed $value): ?int {
    if($value===null)return null;
    if(!is_string($value)||!preg_match('/\A[1-9][0-9]{0,15}\z/D',$value))error_api(422,'invalid_revision','A positive integer revision is required.');
    return revision_value((int)$value);
}
function backup_date(string $sql): string { return str_replace(' ','T',$sql).'Z'; }
function backup_timestamp(mixed $v): bool { return is_string($v)&&preg_match('/\A[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(?:\.[0-9]{1,6})?Z\z/D',$v)===1; }
function backup_response(PDO $pdo,string $id,?int $expected): never {
    $stmt=$pdo->prepare('SELECT payload,revision,created_at,updated_at FROM projects WHERE id=?');$stmt->execute([$id]);$row=$stmt->fetch();if(!$row)error_api(404,'not_found','Project not found.');$revision=(int)$row['revision'];if($expected!==null&&$expected!==$revision)conflict($revision);
    backup_snapshot_response($row,$id,$revision);
}
function backup_snapshot_response(array $row,string $id,int $revision): never {
    $raw=$row['payload'];if(!is_string($raw)||strlen($raw)>MAX_PROJECT)backup_error('Stored project is outside the portable backup limit.');
    $project=validate_project(decode_project($raw));if($project->id!==$id)throw new RuntimeException('Stored project identity mismatch');
    $meta=['format'=>BACKUP_FORMAT,'version'=>BACKUP_VERSION,'createdAt'=>gmdate('Y-m-d\TH:i:s\Z'),'source'=>['id'=>$id,'revision'=>$revision,'createdAt'=>backup_date($row['created_at']),'updatedAt'=>backup_date($row['updated_at'])],'payloadBytes'=>strlen($raw),'payloadSha256'=>hash('sha256',$raw),'assetWarnings'=>relative_media_warning($project)];
    $prefix=json_encode($meta,JSON_FLAGS);if(strlen($prefix)>BACKUP_META_MAX)throw new RuntimeException('Backup header budget');
    // Keep literal committed JSON bytes as the last field. No PHP/JS object reserialization is hashed.
    header('Content-Disposition: attachment; filename="'.$id.'.zeroscript.json"');http_response_code(200);echo substr($prefix,0,-1).',"payload":'.$raw.'}';exit;
}
function restore_copy_name(string $name): string {
    $suffix=' (restored)';$max=255-strlen($suffix);$base=substr($name,0,$max);while($base!==''&&preg_match('//u',$base)!==1)$base=substr($base,0,-1);
    return $base.$suffix;
}
function parse_backup(string $body): array {
    // Accept only the exact portable encoding produced by version 1. Outer whitespace is harmless;
    // payload bytes are never normalized. The metadata prefix is deliberately small and canonical.
    $raw=trim($body," \t\r\n");$marker=',"payload":';$at=strpos($raw,$marker);
    if($at===false||$at<2||$at>BACKUP_META_MAX||!str_starts_with($raw,'{')||!str_ends_with($raw,'}'))backup_error('This file is not a supported ZeroScript project backup. Use the original .zeroscript.json file.');
    $prefix=substr($raw,0,$at).'}';try{$meta=json_decode($prefix,false,12,JSON_THROW_ON_ERROR);}catch(JsonException){backup_error('Malformed backup metadata.');}
    if(!$meta instanceof stdClass||!exact_fields($meta,['format','version','createdAt','source','payloadBytes','payloadSha256','assetWarnings']))backup_error('Malformed backup metadata.');
    if(($meta->format??null)!==BACKUP_FORMAT||($meta->version??null)!==BACKUP_VERSION)backup_error('Unsupported ZeroScript backup format or version.','unsupported_backup_version');
    if(json_encode($meta,JSON_FLAGS)!==$prefix)backup_error('Backup metadata was reformatted or contains duplicate keys. Use the original backup file.');
    if(!backup_timestamp($meta->createdAt)||!$meta->source instanceof stdClass||!exact_fields($meta->source,['id','revision','createdAt','updatedAt'])||!backup_timestamp($meta->source->createdAt)||!backup_timestamp($meta->source->updatedAt))backup_error('Invalid source backup metadata.');
    $sourceId=project_id($meta->source->id??null);$sourceRevision=revision_value($meta->source->revision??null);
    if(!is_int($meta->payloadBytes)||$meta->payloadBytes<2||$meta->payloadBytes>MAX_PROJECT||!is_string($meta->payloadSha256)||!preg_match('/\A[0-9a-f]{64}\z/D',$meta->payloadSha256))backup_error('Invalid backup payload size or checksum.');
    if(!$meta->assetWarnings instanceof stdClass||!exact_fields($meta->assetWarnings,['relativeMediaReferences'])||!is_int($meta->assetWarnings->relativeMediaReferences)||$meta->assetWarnings->relativeMediaReferences<0||$meta->assetWarnings->relativeMediaReferences>40000)backup_error('Invalid backup media portability metadata.');
    $start=$at+strlen($marker);$payload=substr($raw,$start,-1);
    if(strlen($payload)!==$meta->payloadBytes||!str_starts_with($payload,'{')||!str_ends_with($payload,'}'))backup_error('Backup payload byte length differs. The file is damaged or reformatted.','backup_checksum_mismatch');
    if(!hash_equals($meta->payloadSha256,hash('sha256',$payload)))backup_error('Backup checksum differs. The file is damaged or modified.','backup_checksum_mismatch');
    try{$decoded=json_decode($payload,false,64,JSON_THROW_ON_ERROR);}catch(JsonException){backup_error('Backup project JSON is malformed.');}
    $project=validate_project($decoded);if($project->id!==$sourceId)backup_error('Backup source identity does not match its project.');
    $warnings=relative_media_warning($project);if($warnings['relativeMediaReferences']!==$meta->assetWarnings->relativeMediaReferences)backup_error('Backup media portability metadata does not match the project.');
    // A restore is always a new independent project; retain page/layer IDs and authored JSON fields.
    $project->id=new_project_id();$project->name=restore_copy_name($project->name);$project=validate_project($project);
    return ['project'=>$project,'restoredFrom'=>['id'=>$sourceId,'revision'=>$sourceRevision],'assetWarnings'=>$warnings];
}