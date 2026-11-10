# UniThrift DEV on the KIOSK PC: start, stop, reset or report a dev Next app (kiosk, and admin when it lives here).
#   powershell -ExecutionPolicy Bypass -File C:\UniThrift\dev\infra\kiosk\dev\dev-app.ps1 <start|stop|reset|status> [kiosk|admin|shop]
# Called over ssh by qa/scripts/dev-server.ts and, as DEV_APP_CTL / DEV_APP_RESET, by gates run with `npm run on-kiosk`
# (qa/scripts/_reset.ts). The shop lives on the server PC, so for it this is a no-op.
#
# Process safety (this PC runs the LIVE kiosk): a dev app is identified only by the PID listening on its own port and acted on only
# through its exact task name. Live tasks are only ever read, for the status line.
param(
    [Parameter(Mandatory = $true)][ValidateSet("start", "stop", "reset", "status")][string] $Action,
    [string] $App = "kiosk"
)
$Apps = @{ kiosk = @("UniThriftDevKiosk", 31013); admin = @("UniThriftDevAdmin", 31012) }
# 1.8 GB, not 1.2: on this i3 every restart means a cold Turbopack compile (first visits took > 60 s on 2026-11-10 and failed a
# gate's stable run); the watchdog's 2.5 GB cap stays the hard limit.
$ResetAt = 1.8GB
$Log = "C:\UniThrift\logs\dev-watchdog.log"

function Get-ListenerPid([int] $port) { $c = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue | Where-Object { $_.RemotePort -eq 0 } | Select-Object -First 1; if ($c) { [int]$c.OwningProcess } }
function Wait-Ready([int] $port) {
    $up = $false
    for ($i = 0; $i -lt 120 -and -not $up; $i++) {
        try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 90 "http://127.0.0.1:$port/" | Out-Null; $up = $true }
        catch { if ($_.Exception.Response) { $up = $true } else { Start-Sleep -Seconds 2 } }
    }
    # Warm the sign-in route every test passes through, so its first compile is not inside a test's 60 s goto.
    if ($up) { try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 180 "http://127.0.0.1:$port/auth/login" | Out-Null } catch { } }
    return $up
}
function Stop-Dev([string] $task, [int] $port) {
    Stop-ScheduledTask -TaskName $task -ErrorAction SilentlyContinue
    for ($i = 0; $i -lt 30 -and (Get-ListenerPid $port); $i++) { Start-Sleep -Milliseconds 500 }
}

if ($Action -eq "status") {
    $os = Get-CimInstance Win32_OperatingSystem
    foreach ($name in $Apps.Keys | Sort-Object) {
        $task = $Apps[$name][0]; $port = $Apps[$name][1]
        $state = (Get-ScheduledTask -TaskName $task -ErrorAction SilentlyContinue).State
        if (-not $state) { continue }
        $listenerPid = Get-ListenerPid $port
        $mem = if ($listenerPid) { $p = Get-Process -Id $listenerPid -ErrorAction SilentlyContinue; if ($p) { '{0:N0} MB' -f ($p.WorkingSet64 / 1MB) } }
        '{0,-6} {1,-18} task={2,-8} port {3} {4,-10} {5}' -f $name, $task, $state, $port, $(if ($listenerPid) { 'LISTENING' } else { '-' }), $mem
    }
    'free RAM: {0:N0} MB of {1:N0} MB' -f ($os.FreePhysicalMemory / 1024), ($os.TotalVisibleMemorySize / 1024)
    'live:   ' + ((Get-ScheduledTask | Where-Object { $_.TaskName -in 'UniThriftKioskDisplay', 'UniThriftBridge', 'UniThriftBridgeWatchdog', 'UniThriftCameraServer' } | ForEach-Object { "$($_.TaskName)=$($_.State)" }) -join ' ')
    if (Test-Path $Log) { 'watchdog (last 3):'; Get-Content $Log -Tail 3 }
    exit 0
}

if (-not $Apps.ContainsKey($App)) { "skipped ${App}: it runs on the server PC, not here"; exit 0 }
$Task = $Apps[$App][0]; $Port = $Apps[$App][1]
if (-not (Get-ScheduledTask -TaskName $Task -ErrorAction SilentlyContinue)) { "skipped ${App}: no $Task task on this PC (it runs on the server PC)"; exit 0 }

switch ($Action) {
    "stop" { Stop-Dev $Task $Port; "stopped $Task" }
    "start" {
        if ((Get-ScheduledTask -TaskName $Task).State -ne "Running") {
            $held = Get-ListenerPid $Port
            if ($held) { "REFUSED ${App}: port $Port is held by pid $held, not by $Task"; exit 1 }
            Start-ScheduledTask -TaskName $Task
        }
        "started $Task, ready=$(Wait-Ready $Port)"
    }
    "reset" {
        $listenerPid = Get-ListenerPid $Port
        $p = if ($listenerPid) { Get-Process -Id $listenerPid -ErrorAction SilentlyContinue }
        if ($p -and $p.WorkingSet64 -lt $ResetAt) { "kept: {0:N0} MB" -f ($p.WorkingSet64 / 1MB); exit 0 }
        $was = if ($p) { "{0:N0} MB" -f ($p.WorkingSet64 / 1MB) } else { "not running" }
        Stop-Dev $Task $Port
        Start-ScheduledTask -TaskName $Task
        $ok = Wait-Ready $Port
        Add-Content $Log ("[{0:yyyy-MM-dd HH:mm:ss}] {1}: reset between gate steps (was {2}), ready={3}" -f (Get-Date), $Task, $was, $ok)
        "restarted (was $was), ready=$ok"
    }
}
