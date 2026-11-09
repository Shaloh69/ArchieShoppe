# UniThrift DEV: restart one dev Next app at a safe point (between gate steps) when it has grown past 1.5 GB.
#   powershell -ExecutionPolicy Bypass -File E:\UniThrift\dev\infra\server\dev-app-reset.ps1 shop
# Called by qa/scripts/_reset.ts (DEV_APP_RESET, set by `npm run on-server`). The watchdog's 3 GB cap stays the hard limit;
# this keeps the app under it so the watchdog never restarts it in the middle of a test run.
# Process safety: identified by its owned port and acted on by its exact task name only.
param([Parameter(Mandatory = $true)][ValidateSet("shop", "admin", "kiosk")][string] $App)
$map = @{ shop = @("UniThriftDevShop", 31011); admin = @("UniThriftDevAdmin", 31012); kiosk = @("UniThriftDevKiosk", 31013) }
$task = $map[$App][0]; $port = $map[$App][1]
$limit = 1.5GB

function Get-ListenerPid { $c = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue | Where-Object { $_.RemotePort -eq 0 } | Select-Object -First 1; if ($c) { [int]$c.OwningProcess } }

$listenerPid = Get-ListenerPid
$p = if ($listenerPid) { Get-Process -Id $listenerPid -ErrorAction SilentlyContinue }
if ($p -and $p.WorkingSet64 -lt $limit) { "kept: {0:N0} MB" -f ($p.WorkingSet64 / 1MB); exit 0 }

$was = if ($p) { "{0:N0} MB" -f ($p.WorkingSet64 / 1MB) } else { "not running" }
Stop-ScheduledTask -TaskName $task -ErrorAction SilentlyContinue
for ($i = 0; $i -lt 30 -and (Get-ListenerPid); $i++) { Start-Sleep -Milliseconds 500 }
Start-ScheduledTask -TaskName $task
# Ready = the port answers a page (the first request also compiles the root route).
$ok = $false
for ($i = 0; $i -lt 90 -and -not $ok; $i++) {
    Start-Sleep -Seconds 2
    try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 60 "http://127.0.0.1:$port/" | Out-Null; $ok = $true } catch { }
}
Add-Content E:\UniThrift\logs\dev-watchdog.log ("[{0:yyyy-MM-dd HH:mm:ss}] {1}: reset between gate steps (was {2}), ready={3}" -f (Get-Date), $task, $was, $ok)
"restarted (was $was), ready=$ok"
