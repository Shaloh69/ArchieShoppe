# UniThrift DEV: start or stop one dev Next app by its task name, waiting until a start answers.
#   powershell -ExecutionPolicy Bypass -File E:\UniThrift\dev\infra\server\dev-app-ctl.ps1 stop admin
# Used by qa/scripts/gate-batch.ts (DEV_APP_CTL, set by `npm run on-server`): the shared visual suite runs with only its own app
# up, because shop + admin + 4 Chromium workers took free RAM under the watchdog's 4 GB floor (2026-11-09 19:53: it stopped
# both apps mid-suite). Process safety: exact task names only; readiness is read from the owned port.
param(
    [Parameter(Mandatory = $true)][ValidateSet("start", "stop")][string] $Action,
    [Parameter(Mandatory = $true)][ValidateSet("shop", "admin", "kiosk")][string] $App
)
$map = @{ shop = @("UniThriftDevShop", 31011); admin = @("UniThriftDevAdmin", 31012); kiosk = @("UniThriftDevKiosk", 31013) }
$task = $map[$App][0]; $port = $map[$App][1]

if ($Action -eq "stop") {
    Stop-ScheduledTask -TaskName $task -ErrorAction SilentlyContinue
    "stopped $task"
    exit 0
}

if ((Get-ScheduledTask -TaskName $task).State -ne "Running") { Start-ScheduledTask -TaskName $task }
$ok = $false
for ($i = 0; $i -lt 90 -and -not $ok; $i++) {
    try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 60 "http://127.0.0.1:$port/" | Out-Null; $ok = $true } catch { Start-Sleep -Seconds 2 }
}
"started $task, ready=$ok"
