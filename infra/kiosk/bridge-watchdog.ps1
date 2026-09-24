<#
.SYNOPSIS
  Restarts the kiosk bridge when it stops doing work. Runs on the KIOSK PC. Adapted from
  EcoCharge's ops/bridge_watchdog.ps1.

.DESCRIPTION
  Checking that a python.exe exists would repeat the mistake the 2026-09-03 brownout exposed on this
  machine's sibling project: a Scheduled Task read "Running" with live processes while its port was
  never bound. Process liveness is not evidence of work.

  So this watches the heartbeat FILE. unithrift_bridge.py stamps it only when a line is genuinely
  decoded off the serial wire, so a stale heartbeat is the one signal that separates "the bridge is
  reading the board" from "a bridge process exists". It catches a hang, which Task Scheduler's own
  RestartCount cannot: that only fires when a process EXITS.

.PARAMETER Arm
  Without it the watchdog is REPORT-ONLY: it checks, logs, and names the restart it would have made.
  An auto-restarter on a live machine should be watched doing nothing before it is trusted to act.

.PARAMETER StaleSeconds
  How old the heartbeat may get. The board heartbeats every 15 s, so 90 s is six missed beats.

.PARAMETER CooldownMinutes
  Minimum gap between restarts. A bridge that keeps going stale for a real reason (board unplugged,
  wrong COM port) must not be restarted forever: that buries the cause. After the cooldown it logs
  "This needs a person" instead.
#>
[CmdletBinding()]
param(
    [switch] $Arm,
    [int]    $StaleSeconds    = 90,
    [int]    $CooldownMinutes = 10,
    [int]    $IntervalSeconds = 30,
    [switch] $Once
)

$ErrorActionPreference = "Continue"

$TaskName  = "UniThriftBridge"
$Heartbeat = "C:\UniThrift\logs\bridge-heartbeat.txt"
$LogDir    = "C:\UniThrift\logs"
$LogFile   = Join-Path $LogDir "bridge-watchdog.log"
$StateFile = Join-Path $LogDir "bridge-watchdog-state.txt"

if (-not (Test-Path $LogDir)) { New-Item -ItemType Directory -Force $LogDir | Out-Null }

function Write-Log([string] $Level, [string] $Message) {
    $line = "{0} [{1}] {2}" -f (Get-Date -Format "yyyy-MM-dd HH:mm:ss"), $Level, $Message
    Write-Output $line
    Add-Content -Path $LogFile -Value $line -Encoding UTF8
}

function Get-LastRestart {
    if (-not (Test-Path $StateFile)) { return $null }
    try { return [datetime](Get-Content $StateFile -Raw).Trim() } catch { return $null }
}

function Set-LastRestart($when) {
    try { $when.ToString("o") | Set-Content -Path $StateFile -Encoding UTF8 } catch {}
}

function Invoke-Cycle {
    $now = Get-Date
    $task = Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue
    if (-not $task) {
        Write-Log "ERROR" ("scheduled task " + $TaskName + " does not exist - run register-bridge.ps1")
        return
    }

    if (-not (Test-Path $Heartbeat)) {
        Write-Log "WARN" ("no heartbeat file at " + $Heartbeat + " - the bridge has never decoded a line")
        $age = [double]::MaxValue
    } else {
        $age = ((Get-Date) - (Get-Item $Heartbeat).LastWriteTime).TotalSeconds
    }

    # A roll-call every cycle even when healthy: a watchdog whose healthy output is silence cannot be
    # told apart from one that never ran.
    if ($age -le $StaleSeconds) {
        Write-Log "CYCLE" ("OK - heartbeat {0:N0}s old (limit {1}s), task {2}" -f $age, $StaleSeconds, $task.State)
        return
    }

    $ageText = "never"
    if ($age -ne [double]::MaxValue) { $ageText = ("{0:N0}s" -f $age) }
    Write-Log "WARN" ("STALE - heartbeat " + $ageText + " old (limit " + $StaleSeconds + "s), task state " + $task.State)

    $last = Get-LastRestart
    if ($last) {
        $since = ($now - $last).TotalMinutes
        if ($since -lt $CooldownMinutes) {
            Write-Log "ERROR" ("still stale but the last restart was {0:N1} min ago (cooldown {1}) - NOT restarting. This needs a person: is the ESP32 plugged into the kiosk PC, and does its COM port exist?" -f $since, $CooldownMinutes)
            return
        }
    }

    if (-not $Arm) {
        Write-Log "DRYRUN" ("would restart " + $TaskName + " now. Re-run with -Arm to act.")
        return
    }

    Write-Log "ACTION" ("restarting " + $TaskName + " - heartbeat stale")
    try {
        Stop-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue
        Start-Sleep -Seconds 3
        Start-ScheduledTask -TaskName $TaskName -ErrorAction Stop
        Set-LastRestart $now
        Write-Log "ACTION" "restart issued"
    } catch {
        Write-Log "ERROR" ("restart FAILED: " + $_.Exception.Message)
    }
}

$mode = "REPORT-ONLY"
if ($Arm) { $mode = "ARMED" }
Write-Log "START" ("bridge watchdog starting - mode=" + $mode + " stale>" + $StaleSeconds + "s cooldown=" + $CooldownMinutes + "min")

if ($Once) {
    Invoke-Cycle
} else {
    while ($true) {
        Invoke-Cycle
        Start-Sleep -Seconds $IntervalSeconds
    }
}
