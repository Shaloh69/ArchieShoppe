# UniThrift DEV memory guard on the KIOSK PC. Task UniThriftDevWatchdog (SYSTEM, every minute).
# Owner 2026-11-10: docs/decisions/dev-servers-on-server.md, section "The kiosk PC".
#
# This PC (12 GB, i3-4150) runs the LIVE kiosk screen, bridge and camera server; they always come first. Every minute:
#   1. each dev app's task (kiosk; admin when it lives here) is restarted when the process on its port passes 2.5 GB working set (NODE_OPTIONS caps only
#      the V8 heap; Turbopack's native memory grows past it);
#   2. a dev app is stopped when free RAM falls under 3 GB.
# Process safety: a dev app is identified only by the PID on its own port (31013 kiosk, 31012 admin) and acted on only through its exact task
# name. The live tasks are never touched.
$ErrorActionPreference = "Continue"
$Log = "C:\UniThrift\logs\dev-watchdog.log"
$CapBytes = 2.5GB
$MinFreeMB = 3072

function Write-Log([string] $msg) { Add-Content -Path $Log -Value ("[{0:yyyy-MM-dd HH:mm:ss}] {1}" -f (Get-Date), $msg) }

foreach ($app in @(@("UniThriftDevKiosk", 31013), @("UniThriftDevAdmin", 31012))) {
    $Task = $app[0]; $Port = $app[1]
    $t = Get-ScheduledTask -TaskName $Task -ErrorAction SilentlyContinue
    if (-not $t -or $t.State -ne "Running") { continue }
    $freeMB = [math]::Round((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory / 1024)
    if ($freeMB -lt $MinFreeMB) {
        Stop-ScheduledTask -TaskName $Task
        Write-Log ("free RAM {0} MB < {1} MB: stopped {2}" -f $freeMB, $MinFreeMB, $Task)
        continue
    }
    $c = Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue | Where-Object { $_.RemotePort -eq 0 } | Select-Object -First 1
    if (-not $c) { continue }
    $p = Get-Process -Id $c.OwningProcess -ErrorAction SilentlyContinue
    if ($p -and $p.WorkingSet64 -gt $CapBytes) {
        Write-Log ("{0}: pid {1} on {2} at {3:N0} MB > 2.5 GB: restarting the task" -f $Task, $p.Id, $Port, ($p.WorkingSet64 / 1MB))
        Stop-ScheduledTask -TaskName $Task
        Start-Sleep -Seconds 3
        Start-ScheduledTask -TaskName $Task
    }
}
