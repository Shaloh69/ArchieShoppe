# UniThrift DEV stack memory guard. Registered as UniThriftDevWatchdog (SYSTEM, every minute).
# Owner 2026-11-09: docs/decisions/dev-servers-on-server.md.
#
# Live UniThrift, EngiRent and EcoCharge share this machine and always come first. This script:
#   1. restarts a dev Next app's task when the process listening on its port passes 3 GB working set
#      (NODE_OPTIONS caps only the V8 heap; Turbopack's native memory grows past it, measured at 6 GB
#      after a few gates on the dev machine);
#   2. stops every dev Next app when the machine's free RAM falls under 3 GB (owner 2026-11-09: was 4 GB; with someone using
#      this PC ~5.7 GB was free and the dev shop alone took it under 4 GB, so it could not run at all).
#
# Process safety (docs/decisions/shared-server-process-safety.md): it identifies a process only by
# the PID listening on a UniThrift dev port (31011-31013) and acts only through the exact task names
# below. It never searches processes by name or command line.
$ErrorActionPreference = "Continue"
$Log = "E:\UniThrift\logs\dev-watchdog.log"
$CapBytes = 3GB
$MinFreeMB = 3072
$apps = @(
    @{ Task = "UniThriftDevShop";  Port = 31011 },
    @{ Task = "UniThriftDevAdmin"; Port = 31012 },
    @{ Task = "UniThriftDevKiosk"; Port = 31013 }
)

function Write-Log([string] $msg) { Add-Content -Path $Log -Value ("[{0:yyyy-MM-dd HH:mm:ss}] {1}" -f (Get-Date), $msg) }

function Get-ListenerPid([int] $port) {
    # RemotePort 0 = the listening socket. (Some listeners report State "Closed" here, so no -State filter.)
    $c = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue | Where-Object { $_.RemotePort -eq 0 } | Select-Object -First 1
    if ($c) { return [int] $c.OwningProcess } else { return $null }
}

$freeMB = [math]::Round((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory / 1024)
if ($freeMB -lt $MinFreeMB) {
    foreach ($a in $apps) {
        $t = Get-ScheduledTask -TaskName $a.Task -ErrorAction SilentlyContinue
        if ($t -and $t.State -eq "Running") {
            Stop-ScheduledTask -TaskName $a.Task
            Write-Log ("free RAM {0} MB < {1} MB: stopped {2}" -f $freeMB, $MinFreeMB, $a.Task)
        }
    }
    exit 0
}

foreach ($a in $apps) {
    $t = Get-ScheduledTask -TaskName $a.Task -ErrorAction SilentlyContinue
    if (-not $t -or $t.State -ne "Running") { continue }
    $listenerPid = Get-ListenerPid $a.Port
    if (-not $listenerPid) { continue }
    $p = Get-Process -Id $listenerPid -ErrorAction SilentlyContinue
    if (-not $p) { continue }
    if ($p.WorkingSet64 -gt $CapBytes) {
        Write-Log ("{0}: pid {1} on {2} at {3:N0} MB > 3 GB: restarting the task" -f $a.Task, $listenerPid, $a.Port, ($p.WorkingSet64 / 1MB))
        Stop-ScheduledTask -TaskName $a.Task
        Start-Sleep -Seconds 3
        Start-ScheduledTask -TaskName $a.Task
    }
}
