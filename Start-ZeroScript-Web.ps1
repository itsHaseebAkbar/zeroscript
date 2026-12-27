$ErrorActionPreference='Stop'
$p=(Resolve-Path -LiteralPath $PSScriptRoot).Path
$x='C:\xampp';$runtime=Join-Path $p 'runtime';$state=Join-Path $runtime 'server-state.json'
foreach($d in @($runtime,(Join-Path $runtime 'empty-www'),(Join-Path $runtime 'sessions'))){if(-not(Test-Path -LiteralPath $d)){New-Item -ItemType Directory -Path $d|Out-Null}}
$php=Join-Path $x 'php\php.exe';$mysql=Join-Path $x 'mysql\bin\mysqld.exe';$apache=Join-Path $x 'apache\bin\httpd.exe'
foreach($f in @($php,$mysql,$apache)){if(-not(Test-Path -LiteralPath $f -PathType Leaf)){throw "XAMPP component missing: $f"}}
function Listeners([int]$port){@(Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue)}
function Owned([int]$id,[string]$exe,[string]$marker){$proc=Get-CimInstance Win32_Process -Filter "ProcessId=$id" -ErrorAction SilentlyContinue;return $null -ne $proc -and $proc.ExecutablePath -eq $exe -and $proc.CommandLine.Contains($marker)}
function SaveState($s){$s|ConvertTo-Json|Set-Content -LiteralPath $state -Encoding utf8}
$s=@{mysqlPid=0;apachePid=0;project=$p};if(Test-Path -LiteralPath $state){$prior=Get-Content -LiteralPath $state -Raw|ConvertFrom-Json;if($prior.project -ne $p){throw 'Unrecognized server state; no service touched.'};$s.mysqlPid=[int]$prior.mysqlPid;$s.apachePid=[int]$prior.apachePid}
$conf=Join-Path $runtime 'httpd.conf';$template=Get-Content -LiteralPath (Join-Path $p 'server\httpd.template.conf') -Raw;$config=$template.Replace('@PROJECT@',$p.Replace('\','/'));if(Test-Path -LiteralPath $conf){$before=Get-Content -LiteralPath $conf -Raw;if($before -ne $config -and (Listeners 80).Count){throw 'Server configuration changed while port 80 is active; stop the owned server first.'}};[IO.File]::WriteAllText($conf,$config,[Text.UTF8Encoding]::new($false))
& $apache -f $conf -t;if($LASTEXITCODE -ne 0){throw 'Apache configuration check failed.'}
$mysqlMarker=(Join-Path $runtime 'mariadb.pid').Replace('\','/');$apacheMarker=$conf
foreach($port in 3307,80){$ls=Listeners $port;foreach($l in $ls){if($l.LocalAddress -ne '127.0.0.1'){throw "Port $port is not loopback-only; refusing to use it."}}}
$ls=Listeners 3307;if($ls.Count){if($s.mysqlPid -le 0 -or -not(Owned $s.mysqlPid $mysql $mysqlMarker) -or @($ls|Where-Object OwningProcess -ne $s.mysqlPid).Count){throw 'Port 3307 is occupied by another service; no database changed.'}}else{
    if(Get-Process mysqld -ErrorAction SilentlyContinue){throw 'Another MariaDB process is running. Refusing a second instance.'}
    $mysqlArgs=@('--defaults-file=C:/xampp/mysql/bin/my.ini','--bind-address=127.0.0.1','--port=3307','--standalone','--max-allowed-packet=16M',('--pid-file="'+$mysqlMarker+'"'),('--log-error="'+(Join-Path $runtime 'mariadb-error.log').Replace('\','/')+'"'))
    $m=Start-Process -FilePath $mysql -ArgumentList $mysqlArgs -WorkingDirectory (Join-Path $x 'mysql\bin') -WindowStyle Hidden -PassThru;$s.mysqlPid=$m.Id;SaveState $s
    for($i=0;$i -lt 30 -and -not (Listeners 3307).Count;$i++){Start-Sleep -Milliseconds 500;$m.Refresh();if($m.HasExited){throw 'MariaDB exited; inspect runtime/mariadb-error.log.'}}
    $ls=Listeners 3307;if(-not $ls.Count -or @($ls|Where-Object {$_.LocalAddress -ne '127.0.0.1' -or $_.OwningProcess -ne $m.Id}).Count){throw 'MariaDB failed the loopback verification.'}
}
& $php (Join-Path $p 'api\setup.php');if($LASTEXITCODE -ne 0){throw 'Local database setup did not complete. Existing data is preserved.'}
$ls=Listeners 80;if($ls.Count){if($s.apachePid -le 0 -or -not(Owned $s.apachePid $apache $apacheMarker)){throw 'Port 80 is occupied by another server; refusing to alter it.'}}else{
    if(Get-Process httpd -ErrorAction SilentlyContinue){throw 'Another Apache process is running. Refusing a second instance.'}
    $a=Start-Process -FilePath $apache -ArgumentList @('-f',('"'+$conf+'"')) -WorkingDirectory (Join-Path $x 'apache') -WindowStyle Hidden -PassThru;$s.apachePid=$a.Id;SaveState $s
    for($i=0;$i -lt 20 -and -not (Listeners 80).Count;$i++){Start-Sleep -Milliseconds 500;$a.Refresh();if($a.HasExited){throw 'Apache exited; inspect runtime/apache-error.log.'}}
    $ls=Listeners 80;if(-not $ls.Count -or @($ls|Where-Object LocalAddress -ne '127.0.0.1').Count){throw 'Apache failed the loopback verification.'}
}
SaveState $s
$health=Invoke-RestMethod -Uri 'http://localhost/zeroscript/api/projects.php?action=list' -Method Get -TimeoutSec 4;if(-not $health.ok){throw 'Database API health check failed.'}
Write-Output 'ZeroScript ready: http://localhost/zeroscript/ (local-only, MariaDB 3307)'