<?php
declare(strict_types=1);
require __DIR__.'/bootstrap.php';require __DIR__.'/validation.php';require __DIR__.'/backup.php';
function persist_new_project(PDO $pdo,stdClass $p): void {
    $payload=json_encode($p,JSON_FLAGS);$pdo->beginTransaction();
    try{$stmt=$pdo->prepare('INSERT INTO projects(id,name,payload,revision) VALUES(?,?,?,1)');$stmt->execute([$p->id,$p->name,$payload]);}catch(PDOException $e){if($e->getCode()==='23000')error_api(409,'id_conflict','That project ID already exists.');throw $e;}
    $stmt=$pdo->prepare('INSERT INTO project_revisions(project_id,revision,payload) VALUES(?,1,?)');$stmt->execute([$p->id,$payload]);$pdo->commit();
}
$pdo=null;
try{
    $csrf=api_start();$action=$_GET['action']??'list';$method=$_SERVER['REQUEST_METHOD'];
    if(!is_string($action)||!in_array($action,['list','load','backup','history','revision_backup','create','save','delete','restore'],true))error_api(404,'unknown_action','Unknown project action.');
    if(($method==='GET')!==in_array($action,['list','load','backup','history','revision_backup'],true))error_api(405,'method_not_allowed','Use GET for read-only requests and POST for mutations.');
    $pdo=db();
    if($action==='list'){
        $rows=$pdo->query('SELECT id,name,revision,created_at AS createdAt,updated_at AS updatedAt FROM projects ORDER BY updated_at DESC,id ASC')->fetchAll();foreach($rows as &$row){$row['revision']=(int)$row['revision'];}unset($row);response(['ok'=>true,'projects'=>$rows,'csrfToken'=>$csrf]);
    }
    if($action==='load'){
        $id=project_id($_GET['id']??null);$stmt=$pdo->prepare('SELECT payload,revision FROM projects WHERE id=?');$stmt->execute([$id]);$row=$stmt->fetch();if(!$row)error_api(404,'not_found','Project not found.');response(['ok'=>true,'project'=>decode_project($row['payload']),'revision'=>(int)$row['revision'],'csrfToken'=>$csrf]);
    }
    if($action==='backup')backup_response($pdo,project_id($_GET['id']??null),backup_expected_revision($_GET['revision']??null));
    if($action==='history'){
        $id=project_id($_GET['id']??null);
        $stmt=$pdo->prepare('SELECT r.revision,r.created_at AS createdAt,OCTET_LENGTH(r.payload) AS payloadBytes,p.revision AS currentRevision FROM project_revisions r INNER JOIN projects p ON p.id=r.project_id WHERE p.id=? ORDER BY r.revision DESC LIMIT 30');$stmt->execute([$id]);$rows=$stmt->fetchAll();if(!$rows)error_api(404,'not_found','Project or retained history not found.');
        $current=(int)$rows[0]['currentRevision'];foreach($rows as &$row){$row['revision']=(int)$row['revision'];$row['payloadBytes']=(int)$row['payloadBytes'];$row['createdAt']=backup_date($row['createdAt']);$row['current']=$row['revision']===$current;unset($row['currentRevision']);}unset($row);
        response(['ok'=>true,'id'=>$id,'currentRevision'=>$current,'revisions'=>$rows,'csrfToken'=>$csrf]);
    }
    if($action==='revision_backup'){
        $id=project_id($_GET['id']??null);$revision=backup_expected_revision($_GET['revision']??null);if($revision===null)error_api(422,'invalid_revision','Select a retained revision.');
        $stmt=$pdo->prepare('SELECT r.payload,r.revision,p.created_at,r.created_at AS updated_at FROM project_revisions r INNER JOIN projects p ON p.id=r.project_id WHERE p.id=? AND r.revision=?');$stmt->execute([$id,$revision]);$row=$stmt->fetch();if(!$row)error_api(404,'revision_not_found','That retained revision is no longer available.');
        backup_snapshot_response($row,$id,$revision);
    }
    if($action==='restore'){
        $restored=parse_backup(body_raw());$p=$restored['project'];persist_new_project($pdo,$p);
        response(['ok'=>true,'project'=>$p,'revision'=>1,'restoredFrom'=>$restored['restoredFrom'],'assetWarnings'=>$restored['assetWarnings'],'csrfToken'=>$csrf],201);
    }
    $request=body_json();
    if($action==='create'){
        $p=validate_project($request->project??null,true);persist_new_project($pdo,$p);response(['ok'=>true,'project'=>$p,'revision'=>1,'csrfToken'=>$csrf],201);
    }
    $rev=revision_value($request->revision??null);$p=$action==='save'?validate_project($request->project??null):null;$id=$action==='save'?$p->id:project_id($request->id??null);
    $pdo->beginTransaction();$stmt=$pdo->prepare('SELECT revision FROM projects WHERE id=? FOR UPDATE');$stmt->execute([$id]);$row=$stmt->fetch();if(!$row)error_api(404,'not_found','Project not found.');$current=(int)$row['revision'];if($rev!==$current)conflict($current);
    if($action==='delete'){$stmt=$pdo->prepare('DELETE FROM projects WHERE id=? AND revision=?');$stmt->execute([$id,$rev]);if($stmt->rowCount()!==1)conflict($current);$pdo->commit();response(['ok'=>true,'id'=>$id,'csrfToken'=>$csrf]);}
    if($current>=9007199254740990)error_api(409,'revision_limit','Project revision limit reached.');$next=$current+1;$payload=json_encode($p,JSON_THROW_ON_ERROR|JSON_UNESCAPED_SLASHES|JSON_UNESCAPED_UNICODE);
    $stmt=$pdo->prepare('UPDATE projects SET name=?,payload=?,revision=?,updated_at=UTC_TIMESTAMP(6) WHERE id=? AND revision=?');$stmt->execute([$p->name,$payload,$next,$id,$current]);if($stmt->rowCount()!==1)conflict($current);
    $stmt=$pdo->prepare('INSERT INTO project_revisions(project_id,revision,payload) VALUES(?,?,?)');$stmt->execute([$id,$next,$payload]);
    // Keep 30 most recent committed snapshots per project to bound autosave storage.
    if($next>30){$stmt=$pdo->prepare('DELETE FROM project_revisions WHERE project_id=? AND revision<=?');$stmt->execute([$id,$next-30]);}
    $pdo->commit();response(['ok'=>true,'project'=>$p,'revision'=>$next,'csrfToken'=>$csrf]);
}catch(ApiError $e){if($pdo instanceof PDO&&$pdo->inTransaction())$pdo->rollBack();response(['ok'=>false,'error'=>['code'=>$e->kind,'message'=>$e->getMessage()]]+$e->extra,$e->status);}
catch(Throwable $e){if($pdo instanceof PDO&&$pdo->inTransaction())$pdo->rollBack();error_log('ZeroScript project API failure: '.get_class($e).': '.$e->getCode());response(['ok'=>false,'error'=>['code'=>'internal_error','message'=>'The local project operation failed. No partial save was committed.']],500);}