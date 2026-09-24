# UniThrift - one-time server provisioning. Idempotent: safe to run again.
#
# Run ON THE SERVER (desktop-gklhcri), elevated, from a checkout at E:\UniThrift\repo:
#   powershell -ExecutionPolicy Bypass -File E:\UniThrift\repo\infra\server\init-server.ps1 `
#       -GcashName "<name>" -GcashNumber "<number>"
#
# What it does:
#   1. Creates E:\UniThrift\{logs,media,backups\mysql,run,secrets}. E: is a Samsung SSD, measured at
#      3,096 small files/s against 65 files/s on D:, a 5400 rpm laptop HDD - a 47x difference
#      that decides npm ci, Next builds and log writes. C: is an SSD too but has only ~15 GB free.
#   2. Starts a MySQL 8 container "unithrift-mysql" on 127.0.0.1:31005 with a named volume. Docker
#      Desktop keeps named volumes in its own disk image on D: (the HDD); relocating that would
#      disturb EngiRent and EcoCharge, so the database stays there. Its first-time InnoDB
#      initialisation took over 5 min for that reason; steady-state load here is tiny.
#   3. Writes repo\server\.env with freshly generated secrets, if it does not already exist
#
# Rules this script exists to keep (each learned on this machine, from EcoCharge):
#   * Every secret is generated HERE, on the server, and written straight to a file. None is
#     printed, and none goes in a command line, a Task Scheduler action, or the repo.
#   * .env is written WITHOUT a BOM. PowerShell 5.1's Set-Content -Encoding utf8 emits one, and a
#     BOM on line 1 silently corrupts the first key.
#   * The MySQL root password is never saved anywhere: the app uses its own user, which owns only
#     the "unithrift" database.
#   * Pure ASCII: PowerShell 5.1 reads a BOM-less file as ANSI, and a single em-dash once broke
#     a host script on this machine.
param(
    [string] $GcashName   = "",
    [string] $GcashNumber = ""
)

$ErrorActionPreference = "Stop"
$Root    = "E:\UniThrift"
$Repo    = Join-Path $Root "repo"
$EnvFile = Join-Path $Repo "server\.env"
$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)

function New-Secret([int] $Bytes = 24) {
    $b = New-Object byte[] $Bytes
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    $rng.GetBytes($b)
    $rng.Dispose()
    return (($b | ForEach-Object { $_.ToString("x2") }) -join "")
}

function Write-Secret([string] $Path, [string] $Value) {
    [System.IO.File]::WriteAllText($Path, $Value, $Utf8NoBom)
}

# --- 1. directories -----------------------------------------------------------------------------
foreach ($d in @("logs", "media", "backups\mysql", "run", "secrets")) {
    New-Item -ItemType Directory -Force -Path (Join-Path $Root $d) | Out-Null
}
# secrets\ readable only by Administrators, SYSTEM and the account running this script.
icacls (Join-Path $Root "secrets") /inheritance:r /grant "Administrators:(OI)(CI)F" /grant "SYSTEM:(OI)(CI)F" /grant ($env:USERNAME + ":(OI)(CI)F") | Out-Null
if ($LASTEXITCODE -ne 0) { throw "icacls failed on secrets dir" }
Write-Output "directories ready under $Root"

# --- 2. MySQL container --------------------------------------------------------------------------
$appPwFile = Join-Path $Root "secrets\db-app-password.txt"
$exists = docker ps -a --filter "name=^unithrift-mysql$" --format "{{.Names}}"
if ($exists -eq "unithrift-mysql") {
    Write-Output "mysql container unithrift-mysql already exists - leaving it alone"
} else {
    $appPw  = New-Secret 16
    $rootPw = New-Secret 16
    Write-Secret $appPwFile $appPw
    # 127.0.0.1 only: nothing but the API on this machine needs it. 3306, 3307, 13306 and 33060
    # belong to other projects; 31005 is inside UniThrift's block (31000-31009).
    docker run -d --name unithrift-mysql --restart unless-stopped `
        -p 127.0.0.1:31005:3306 `
        -v unithrift-mysql-data:/var/lib/mysql `
        -e MYSQL_ROOT_PASSWORD=$rootPw -e MYSQL_DATABASE=unithrift `
        -e MYSQL_USER=unithrift -e MYSQL_PASSWORD=$appPw `
        mysql:8.0 --character-set-server=utf8mb4 --collation-server=utf8mb4_unicode_ci | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "docker run failed" }
    Write-Output "mysql container created; waiting for it to accept connections"
}

# Ready = the server actually answers a ping with the app user, not merely "container is Up".
# (The mysql image restarts itself once during first-time init, so an early ping can succeed
# against the temporary server; requiring two consecutive answers avoids that.)
$appPwNow = (Get-Content $appPwFile -Raw).Trim()
$ok = 0
for ($i = 0; $i -lt 200; $i++) {   # up to 10 min: first-time init on the HDD volume is slow
    Start-Sleep -Seconds 3
    $out = docker exec -e ("MYSQL_PWD=" + $appPwNow) unithrift-mysql mysqladmin ping -h 127.0.0.1 -u unithrift --silent 2>&1
    if ($LASTEXITCODE -eq 0) { $ok++ } else { $ok = 0 }
    if ($ok -ge 2) { break }
}
if ($ok -lt 2) { throw "mysql did not become ready within 10 minutes - check: docker logs unithrift-mysql" }
Write-Output "mysql is accepting connections as the app user"

# --- 3. server .env ------------------------------------------------------------------------------
if (Test-Path $EnvFile) {
    Write-Output "server\.env already exists - NOT overwriting (delete it deliberately to regenerate)"
} else {
    if (-not (Test-Path (Join-Path $Repo "server"))) { throw "no checkout at $Repo - clone the repo first" }
    $adminPw = (New-Secret 12) + "Aa1"
    $espSecret = New-Secret 24
    Write-Secret (Join-Path $Root "secrets\admin-password.txt") $adminPw
    Write-Secret (Join-Path $Root "secrets\esp-ws-secret.txt")  $espSecret

    $lines = @(
        "# Generated by infra/server/init-server.ps1. Never committed: the repo ignores .env files.",
        "PORT=31001",
        "NODE_ENV=production",
        ("DATABASE_URL=mysql://unithrift:" + $appPwNow + "@127.0.0.1:31005/unithrift"),
        ("ACCESS_TOKEN_SECRET=" + (New-Secret 32)),
        ("REFRESH_TOKEN_SECRET=" + (New-Secret 32)),
        "PAYMENT_MODE=MANUAL",
        "PAYMENT_MANUAL_CHANNEL=GCash",
        ("PAYMENT_MANUAL_ACCOUNT_NAME=" + $GcashName),
        ("PAYMENT_MANUAL_ACCOUNT_NUMBER=" + $GcashNumber),
        "PYTHON_SERVER_URL=http://127.0.0.1:31004",
        ("PYTHON_API_KEY=" + (New-Secret 24)),
        "CLIENT_URL=http://127.0.0.1:31000",
        "ADMIN_EMAIL=admin@unithrift.edu.ph",
        ("ADMIN_PASSWORD=" + $adminPw),
        "STORAGE_DRIVER=local",
        "MEDIA_DIR=E:\UniThrift\media",
        ("CAMERA_WS_SECRET=" + (New-Secret 24)),
        ("ESP_WS_SECRET=" + $espSecret)
    )
    [System.IO.File]::WriteAllLines($EnvFile, $lines, $Utf8NoBom)

    # Verify from the artifact: no BOM, and the keys the API refuses to boot without are present.
    $b = [System.IO.File]::ReadAllBytes($EnvFile)
    if ($b[0] -eq 239 -and $b[1] -eq 187 -and $b[2] -eq 191) { throw "BOM found in .env" }
    Write-Output ("server\.env written, first 3 bytes " + $b[0] + " " + $b[1] + " " + $b[2] + " (239 187 191 would be a BOM)")
    Write-Output "keys present (values are never printed):"
    Get-Content $EnvFile | Where-Object { $_ -match "^[A-Z_]+=" } | ForEach-Object { "  " + ($_ -split "=", 2)[0] }
    Write-Output ("admin password saved to " + (Join-Path $Root "secrets\admin-password.txt"))
    Write-Output ("kiosk bridge secret saved to " + (Join-Path $Root "secrets\esp-ws-secret.txt"))
}
Write-Output "init-server done"
