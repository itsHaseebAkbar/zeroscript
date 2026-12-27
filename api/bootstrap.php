<?php
declare(strict_types=1);
const MAX_BODY = 8 * 1024 * 1024;
const MAX_PROJECT = 7 * 1024 * 1024;
final class ApiError extends RuntimeException {
    public function __construct(public int $status, public string $kind, string $message, public array $extra = []) { parent::__construct($message); }
}
function error_api(int $status,string $code,string $message,array $extra=[]): never { throw new ApiError($status,$code,$message,$extra); }
function response(array $data,int $status=200): never {
    http_response_code($status); echo json_encode($data, JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES); exit;
}
function api_start(): string {
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store, private'); header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: no-referrer'); header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'");
    $remote=$_SERVER['REMOTE_ADDR']??'';
    if(!in_array($remote,['127.0.0.1','::1','::ffff:127.0.0.1'],true)) error_api(403,'local_only','This API is available only on this computer.');
    $host=strtolower($_SERVER['HTTP_HOST']??'');
    if(!preg_match('/\A(?:localhost|127\.0\.0\.1|\[::1\])(?::[0-9]{1,5})?\z/D',$host)) error_api(403,'host_not_allowed','Use localhost to access ZeroScript.');
    $site=strtolower($_SERVER['HTTP_SEC_FETCH_SITE']??'');
    if($site==='cross-site') error_api(403,'cross_site','Cross-site API requests are denied.');
    $origin='http://'.$host;
    if(!empty($_SERVER['HTTPS'])&&$_SERVER['HTTPS']!=='off') $origin='https://'.$host;
    if(isset($_SERVER['HTTP_ORIGIN'])&&strtolower($_SERVER['HTTP_ORIGIN'])!==$origin) error_api(403,'origin_mismatch','Requests must originate from this ZeroScript installation.');
    $method=$_SERVER['REQUEST_METHOD']??'';
    if(!in_array($method,['GET','POST'],true)){header('Allow: GET, POST');error_api(405,'method_not_allowed','Use GET or POST.');}
    // All state-changing browser requests must carry an exact same-origin Origin and per-session token.
    if($method==='POST'&&strtolower($_SERVER['HTTP_ORIGIN']??'')!==$origin) error_api(403,'origin_required','A same-origin request is required.');
    session_name('zeroscript_web_session');
    session_set_cookie_params(['lifetime'=>0,'path'=>'/zeroscript/','secure'=>str_starts_with($origin,'https:'),'httponly'=>true,'samesite'=>'Strict']);
    ini_set('session.use_strict_mode','1'); ini_set('session.use_only_cookies','1');
    if(!session_start()) error_api(503,'session_unavailable','The local session could not be started.');
    if(!is_string($_SESSION['csrf']??null)||strlen($_SESSION['csrf'])!==64) $_SESSION['csrf']=bin2hex(random_bytes(32));
    $token=$_SESSION['csrf'];
    if($method==='POST'&&!hash_equals($token,$_SERVER['HTTP_X_CSRF_TOKEN']??'')){session_write_close();error_api(403,'csrf_invalid','Refresh the project list and try again.');}
    session_write_close(); return $token;
}
function body_raw(): string {
    $type=strtolower(trim(explode(';',$_SERVER['CONTENT_TYPE']??'')[0]));
    if($type!=='application/json') error_api(415,'content_type','Send application/json.');
    $length=$_SERVER['CONTENT_LENGTH']??null;
    if($length!==null&&(!ctype_digit((string)$length)||(int)$length>MAX_BODY)) error_api(413,'body_too_large','Request exceeds the 8 MiB limit.');
    $raw=file_get_contents('php://input',false,null,0,MAX_BODY+1);
    if($raw===false||strlen($raw)>MAX_BODY) error_api(413,'body_too_large','Request exceeds the 8 MiB limit.');
    return $raw;
}
function body_json(): stdClass {
    $raw=body_raw();
    try{$obj=json_decode($raw,false,64,JSON_THROW_ON_ERROR);}catch(JsonException){error_api(400,'invalid_json','Invalid JSON request.');}
    if(!$obj instanceof stdClass) error_api(400,'invalid_json','Request body must be a JSON object.'); return $obj;
}
function db(): PDO {
    $file=dirname(__DIR__).'/runtime/db.local.php';
    if(!is_file($file)) error_api(503,'setup_required','Run the local ZeroScript database setup first.');
    $cfg=require $file;
    if(!is_array($cfg)||!isset($cfg['dsn'],$cfg['user'],$cfg['password'])) error_api(503,'setup_required','Local database configuration is incomplete.');
    try{$pdo=new PDO($cfg['dsn'],$cfg['user'],$cfg['password'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,PDO::ATTR_TIMEOUT=>3]);$pdo->exec("SET time_zone = '+00:00'");return $pdo;}catch(PDOException $e){error_log('ZeroScript DB access failure: '.$e->getCode());error_api(503,'database_unavailable','The local ZeroScript database is unavailable. Start MariaDB and retry.');}
}
function project_id(mixed $v): string { if(!is_string($v)||!preg_match('/\A[A-Za-z0-9_-]{1,128}\z/D',$v))error_api(422,'invalid_id','Invalid project or layer ID.');return $v; }
function revision_value(mixed $v): int { if(!is_int($v)||$v<1||$v>9007199254740990)error_api(422,'invalid_revision','A positive integer revision is required.');return $v; }
function new_project_id(): string { return 'zs-'.bin2hex(random_bytes(16)); }
function conflict(int $rev): never { error_api(409,'revision_conflict','This project has changed. Reload it before saving or deleting.',['revision'=>$rev]); }
function decode_project(string $payload): stdClass { $p=json_decode($payload,false,64,JSON_THROW_ON_ERROR);if(!$p instanceof stdClass)throw new RuntimeException('Stored project is not an object');return $p; }