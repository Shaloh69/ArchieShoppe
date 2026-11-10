# UniThrift DEV on the KIOSK PC: start, stop, reset or report the dev kiosk app.
#   powershell -ExecutionPolicy Bypass -File C:\UniThrift\dev\infra\kiosk\dev\dev-app.ps1 <start|stop|reset|status> [kiosk|shop|admin]
# Called over ssh by qa/scripts/dev-server.ts and, as DEV_APP_CTL / DEV_APP_RESET, by gates run with `npm run on-kiosk`
# (qa/scripts/_reset.ts). Only the kiosk app lives here; shop and admin live on the server PC, so for them this is a no-op.
#
# Process safety (this PC runs the LIVE kiosk): the dev app is identified only by the PID listening on its own port 31013
# and acted on only through its exact task name UniThriftDevKiosk. Live tasks are only ever read, for the status line.
param(
    [Parameter(Mandatory = $true)][ValidateSet("start", "stop", "reset", "status")][string] $Action,
    [string] $App = "kiosk"
)
$Task = "UniThriftDevKiosk"; $Port = 31013; $ResetAt = 1.2GB
$Log = "C:\UniThrift\logs\dev-watchdog.log"

if ($App -ne "kiosk") { "skipped ${App}: it runs on the server PC, not here"; exit 0 }

function Get-ListenerPid { $c = Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue | Where-Object { $_.RemotePort -eq 0 } | Select-Object -First 1; if ($c) { [int]$c.OwningProcess } }
function Wait-Ready {
    for ($i = 0; $i -lt 120; $i++) {
        try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 90 "http://127.0.0.1:$Port/" | Out-Null; return $true } catch { Start-Sleep -Seconds 2 }
    }
    return $false
}
function Stop-Dev {
    Stop-ScheduledTask -TaskName $Task -ErrorAction SilentlyContinue
    for ($i = 0; $i -lt 30 -and (Get-ListenerPid); $i++) { Start-Sleep -Milliseconds 500 }
}

switch ($Action) {
    "status" {
        $os = Get-CimInstance Win32_OperatingSystem
        $state = (Get-ScheduledTask -TaskName $Task -ErrorAction SilentlyContinue).State
        $listenerPid = Get-ListenerPid
        $mem = if ($listenerPid) { $p = Get-Process -Id $listenerPid -ErrorAction SilentlyContinue; if ($p) { '{0:N0} MB' -f ($p.WorkingSet64 / 1MB) } }
        '{0,-6} {1,-18} task={2,-8} port {3} {4,-10} {5}' -f 'kiosk', $Task, $state, $Port, $(if ($listenerPid) { 'LISTENING' } else { '-' }), $mem
        'free RAM: {0:N0} MB of {1:N0} MB' -f ($os.FreePhysicalMemory / 1024), ($os.TotalVisibleMemorySize / 1024)
        'live:   ' + ((Get-ScheduledTask | Where-Object { $_.TaskName -in 'UniThriftKioskDisplay', 'UniThriftBridge', 'UniThriftBridgeWatchdog', 'UniThriftCameraServer' } | ForEach-Object { "$($_.TaskName)=$($_.State)" }) -join ' ')
        if (Test-Path $Log) { 'watchdog (last 3):'; Get-Content $Log -Tail 3 }
    }
    "stop" { Stop-Dev; "stopped $Task" }
    "start" {
        if ((Get-ScheduledTask -TaskName $Task).State -ne "Running") {
            $held = Get-ListenerPid
            if ($held) { "REFUSED kiosk: port $Port is held by pid $held, not by $Task"; exit 1 }
            Start-ScheduledTask -TaskName $Task
        }
        "started $Task, ready=$(Wait-Ready)"
    }
    "reset" {
        $listenerPid = Get-ListenerPid
        $p = if ($listenerPid) { Get-Process -Id $listenerPid -ErrorAction SilentlyContinue }
        if ($p -and $p.WorkingSet64 -lt $ResetAt) { "kept: {0:N0} MB" -f ($p.WorkingSet64 / 1MB); exit 0 }
        $was = if ($p) { "{0:N0} MB" -f ($p.WorkingSet64 / 1MB) } else { "not running" }
        Stop-Dev
        Start-ScheduledTask -TaskName $Task
        $ok = Wait-Ready
        Add-Content $Log ("[{0:yyyy-MM-dd HH:mm:ss}] {1}: reset between gate steps (was {2}), ready={3}" -f (Get-Date), $Task, $was, $ok)
        "restarted (was $was), ready=$ok"
    }
}
