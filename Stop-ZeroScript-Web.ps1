$ErrorActionPreference='Stop';$p=(Resolve-Path -LiteralPath $PSScriptRoot).Path;$runtime=Join-Path $p 'runtime';$state=Join-Path $runtime 'server-state.json';$x='C:\xampp'
if(-not(Test-Path -LiteralPath $state)){Write-Output 'No owned ZeroScript server state.';exit 0};$s=Get-Content -LiteralPath $state -Raw|ConvertFrom-Json;if($s.project -ne $p){throw 'Unrecognized server state; no process touched.'}
function Owned([int]$id,[string]$exe,[string]$marker){$proc=Get-CimInstance Win32_Process -Filter "ProcessId=$id" -ErrorAction SilentlyContinue;return $null -ne $proc -and $proc.ExecutablePath -eq $exe -and $proc.CommandLine.Contains($marker)}
$apache=Join-Path $x 'apache\bin\httpd.exe';$conf=Join-Path $runtime 'httpd.conf';$mysql=Join-Path $x 'mysql\bin\mysqld.exe';$marker=(Join-Path $runtime 'mariadb.pid').Replace('\','/')
if($s.apachePid -gt 0 -and (Owned $s.apachePid $apache $conf)){
    & $apache -f $conf -k shutdown
    for($i=0;$i -lt 12 -and (Get-Process -Id $s.apachePid -ErrorAction SilentlyContinue);$i++){Start-Sleep -Milliseconds 250}
    if(Get-Process -Id $s.apachePid -ErrorAction SilentlyContinue){throw 'Owned Apache did not shut down gracefully; no unrelated process stopped.'}
}
if($s.mysqlPid -gt 0 -and (Owned $s.mysqlPid $mysql $marker)){
    $ls=@(Get-NetTCPConnection -State Listen -LocalPort 3307 -ErrorAction SilentlyContinue);if(-not $ls.Count -or @($ls|Where-Object {$_.LocalAddress -ne '127.0.0.1' -or $_.OwningProcess -ne $s.mysqlPid}).Count){throw 'MariaDB listener identity differs; refusing shutdown.'}
    & (Join-Path $x 'mysql\bin\mysqladmin.exe') --protocol=tcp --host=127.0.0.1 --port=3307 --user=root shutdown
    if($LASTEXITCODE -ne 0){throw 'MariaDB admin shutdown failed; use the existing local admin account. No forced termination.'}
}
Write-Output 'Owned ZeroScript servers stopped (if running). Project data preserved.'