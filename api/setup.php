<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli'){http_response_code(403);exit;}
$runtime=dirname(__DIR__).'/runtime';$config=$runtime.'/db.local.php';
if(!is_dir($runtime))mkdir($runtime,0700,true);
if(is_file($config)){
    $cfg=require $config;
    try{$pdo=new PDO($cfg['dsn'],$cfg['user'],$cfg['password'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);$pdo->query('SELECT 1 FROM projects LIMIT 1');$pdo->query('SELECT 1 FROM project_revisions LIMIT 1');echo "ZeroScript database is already configured. Existing data preserved.\n";exit(0);}catch(Throwable){fwrite(STDERR,"Existing ZeroScript configuration is unavailable. It will not be overwritten.\n");exit(1);}
}
$adminPass=getenv('ZS_DB_ADMIN_PASSWORD');if($adminPass===false)$adminPass='';
try{
    $admin=new PDO('mysql:host=127.0.0.1;port=3307;charset=utf8mb4','root',$adminPass,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false,PDO::ATTR_TIMEOUT=>3]);
}catch(Throwable){fwrite(STDERR,"Unable to connect to local MariaDB admin on port 3307. Start the local service or provide its existing root password as ZS_DB_ADMIN_PASSWORD for this shell only. No credentials saved.\n");exit(1);}
$check=$admin->prepare('SELECT SCHEMA_NAME FROM information_schema.SCHEMATA WHERE SCHEMA_NAME=?');$check->execute(['zeroscript_web']);if($check->fetchColumn()!==false){fwrite(STDERR,"Database zeroscript_web already exists without the local configuration. Refusing to modify or replace it.\n");exit(1);}
$check=$admin->prepare('SELECT User FROM mysql.user WHERE User=?');$check->execute(['zeroscript_web']);if($check->fetchColumn()!==false){fwrite(STDERR,"Local database account already exists; refusing to change it.\n");exit(1);}
$password=bin2hex(random_bytes(32));$userCreated=false;$dbCreated=false;
try{
    $admin->exec('CREATE DATABASE `zeroscript_web` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');$dbCreated=true;
    $admin->exec("CREATE USER 'zeroscript_web'@'127.0.0.1' IDENTIFIED BY ".$admin->quote($password));$userCreated=true;
    $admin->exec("CREATE TABLE `zeroscript_web`.`projects` (id VARCHAR(128) CHARACTER SET ascii COLLATE ascii_bin NOT NULL PRIMARY KEY,name VARCHAR(255) NOT NULL,payload LONGTEXT NOT NULL CHECK(JSON_VALID(payload)),revision BIGINT UNSIGNED NOT NULL,created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),updated_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),INDEX updated_idx(updated_at)) ENGINE=InnoDB");
    $admin->exec("CREATE TABLE `zeroscript_web`.`project_revisions` (project_id VARCHAR(128) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,revision BIGINT UNSIGNED NOT NULL,payload LONGTEXT NOT NULL CHECK(JSON_VALID(payload)),created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),PRIMARY KEY(project_id,revision),CONSTRAINT project_revision_fk FOREIGN KEY(project_id) REFERENCES `zeroscript_web`.`projects`(id) ON DELETE CASCADE) ENGINE=InnoDB");
    $admin->exec("GRANT SELECT, INSERT, UPDATE, DELETE ON `zeroscript_web`.* TO 'zeroscript_web'@'127.0.0.1'");
    $cfg=['dsn'=>'mysql:host=127.0.0.1;port=3307;dbname=zeroscript_web;charset=utf8mb4','user'=>'zeroscript_web','password'=>$password];
    $pdo=new PDO($cfg['dsn'],$cfg['user'],$cfg['password'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);$pdo->query('SELECT 1 FROM projects LIMIT 1');$pdo->query('SELECT 1 FROM project_revisions LIMIT 1');
    $fh=fopen($config,'x');if(!$fh)throw new RuntimeException('Configuration path already exists');$body="<?php\nreturn ".var_export($cfg,true).";\n";if(fwrite($fh,$body)!==strlen($body)){fclose($fh);throw new RuntimeException('Configuration write incomplete');}fclose($fh);@chmod($config,0600);echo "ZeroScript dedicated database initialized.\n";
}catch(Throwable $e){
    // No blanket cleanup or modification of pre-existing databases. Partial initial setup is explicit.
    fwrite(STDERR,"ZeroScript setup could not finish; no existing databases were changed. Dedicated database created=".($dbCreated?'yes':'no').", dedicated account created=".($userCreated?'yes':'no').". Error category: ".get_class($e)." / ".$e->getCode().". Review before retrying.\n");exit(1);
}