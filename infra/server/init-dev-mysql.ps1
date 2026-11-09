# UniThrift - create the DEV MySQL container once and load a dump into it.
# Owner 2026-11-09: docs/decisions/dev-servers-on-server.md.
#
# Run ON THE SERVER:
#   powershell -ExecutionPolicy Bypass -File E:\UniThrift\dev\infra\server\init-dev-mysql.ps1 `
#       -AppPassword <pw> -RootPassword <pw> [-Dump E:\UniThrift\dev-seed\unithrift-dev.sql]
# The passwords live only in E:\UniThrift\dev\server\.env (server) and .env.devserver (dev machine),
# both gitignored. Never the live container unithrift-mysql (31005) or its volume.
param(
    [Parameter(Mandatory = $true)] [string] $AppPassword,
    [Parameter(Mandatory = $true)] [string] $RootPassword,
    [string] $Dump = ""
)
$ErrorActionPreference = "Stop"
$Name = "unithrift-mysql-dev"
$Port = 31014

$exists = docker ps -a --filter "name=^$Name$" --format "{{.Names}}"
if ($exists -eq $Name) {
    Write-Output "$Name already exists - leaving it alone (docker start $Name)"
} else {
    # Re-check just before binding (a port free yesterday may not be today; three projects share this box).
    $busy = Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue
    if ($busy) { throw "port $Port is in use (pid $($busy[0].OwningProcess)) - not creating $Name" }
    # 0.0.0.0 so the dev machine's works specs read it over Tailscale; firewall.ps1 admits the tailnet only.
    # --restart no: a reboot does not bring the dev database back (task UniThriftDevMysql starts it).
    docker run -d --name $Name --restart no -p "${Port}:3306" `
        -v unithrift-mysql-dev-data:/var/lib/mysql `
        -e "MYSQL_ROOT_PASSWORD=$RootPassword" -e MYSQL_DATABASE=unithrift `
        -e MYSQL_USER=unithrift -e "MYSQL_PASSWORD=$AppPassword" `
        mysql:8.0 --innodb-flush-log-at-trx-commit=2 --sync-binlog=0 | Out-Null
    # Durability relaxed for the DEV database only (2026-11-09): on Docker's virtual disk here each fsync'd commit took
    # ~1.4 s (works specs timed out; a 13 MB dump took ~25 min); with these two it is ~6 ms. A crash loses at most the last
    # second of test data. Never on the live unithrift-mysql. (The running container got them by SET PERSIST.)
    if ($LASTEXITCODE -ne 0) { throw "docker run failed" }
    Write-Output "$Name created; waiting for it to accept connections"
}

# The image restarts itself once during first-time init, so require two pings in a row.
$ok = 0
for ($i = 0; $i -lt 120 -and $ok -lt 2; $i++) {
    Start-Sleep -Seconds 5
    docker exec -e "MYSQL_PWD=$AppPassword" $Name mysqladmin ping -h 127.0.0.1 -u unithrift --silent 2>&1 | Out-Null
    if ($LASTEXITCODE -eq 0) { $ok++ } else { $ok = 0 }
}
if ($ok -lt 2) { throw "$Name did not become ready within 10 minutes - check: docker logs $Name" }
Write-Output "$Name is accepting connections as the app user"

if ($Dump) {
    if (-not (Test-Path $Dump)) { throw "dump not found: $Dump" }
    docker cp $Dump "${Name}:/tmp/seed.sql"
    docker exec -e "MYSQL_PWD=$AppPassword" $Name sh -c "mysql -u unithrift --default-character-set=utf8mb4 unithrift < /tmp/seed.sql"
    if ($LASTEXITCODE -ne 0) { throw "loading the dump failed" }
    docker exec $Name rm -f /tmp/seed.sql
    $n = docker exec -e "MYSQL_PWD=$AppPassword" $Name mysql -u unithrift -N -e "select count(*) from unithrift._prisma_migrations"
    Write-Output "dump loaded: $n migrations recorded"
}
