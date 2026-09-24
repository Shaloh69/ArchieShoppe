# UniThrift - register the services as Windows Scheduled Tasks.
#
# Run ON THE SERVER, elevated:
#   powershell -ExecutionPolicy Bypass -File D:\UniThrift\repo\infra\server\register-tasks.ps1
#   powershell -ExecutionPolicy Bypass -File ...\register-tasks.ps1 -Only UniThriftAPI,UniThriftShop
#
# Why Scheduled Tasks and not NSSM/PM2/Start-Process: NSSM and PM2 are not installed here, and a
# bare Start-Process launched over SSH dies when the SSH session's job object tears down. This is
# the pattern EcoCharge proved on this machine. Each launcher (run-*.bat) loops, so a crashed
# process comes straight back; Task Scheduler's own restart only fires when a task EXITS.
#
# /RU SYSTEM is load-bearing, not decoration. A task registered under an interactive account gets
# Logon Mode "Interactive only", which cannot fire an ONSTART trigger because no interactive
# session exists at boot. EcoCharge lost six services for ~7 hours that way. The check at the
# bottom therefore reads Logon Mode back and fails unless it says Interactive/Background.
param(
    [string[]] $Only = @()
)

$ErrorActionPreference = "Stop"
$Bat = "D:\UniThrift\repo\infra\server"

$tasks = @(
    @{ Name = "UniThriftAPI";         Args = "$Bat\run-api.bat" },
    @{ Name = "UniThriftShop";        Args = "$Bat\run-web.bat shop 31000 127.0.0.1" },
    @{ Name = "UniThriftAdmin";       Args = "$Bat\run-web.bat admin 31002 127.0.0.1" },
    @{ Name = "UniThriftKiosk";       Args = "$Bat\run-web.bat kiosk 31003 0.0.0.0" },
    @{ Name = "UniThriftTunnelShop";  Args = "$Bat\run-tunnel.bat shop 31000" },
    @{ Name = "UniThriftTunnelAdmin"; Args = "$Bat\run-tunnel.bat admin 31002" }
)
if ($Only.Count -gt 0) { $tasks = $tasks | Where-Object { $Only -contains $_.Name } }

$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
    -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1)
$principal = New-ScheduledTaskPrincipal -UserId "SYSTEM" -LogonType ServiceAccount -RunLevel Highest

$failed = 0
foreach ($t in $tasks) {
    $name = $t.Name
    $action  = New-ScheduledTaskAction -Execute "cmd.exe" -Argument ("/c " + $t.Args)
    $trigger = New-ScheduledTaskTrigger -AtStartup

    # Stop a running instance first, or Task Scheduler refuses the start with 0x800710E0 under the
    # default IgnoreNew policy and this script would report success while the OLD definition
    # kept running.
    Stop-ScheduledTask -TaskName $name -ErrorAction SilentlyContinue
    Register-ScheduledTask -TaskName $name -Action $action -Trigger $trigger -Principal $principal `
        -Settings $settings -Force | Out-Null
    Start-ScheduledTask -TaskName $name
    Write-Output ("registered + started " + $name)
}

Start-Sleep -Seconds 15
Write-Output ""
foreach ($t in $tasks) {
    $name = $t.Name
    $task = Get-ScheduledTask -TaskName $name
    $info = $task | Get-ScheduledTaskInfo
    $logon = (schtasks /Query /TN $name /FO LIST /V | Select-String "Logon Mode").ToString().Trim()
    $good = $logon -match "Interactive/Background"
    if (-not $good) { $failed++ }
    Write-Output ("{0,-22} state={1,-8} lastResult=0x{2:X}  {3}  {4}" -f $name, $task.State, $info.LastTaskResult, $logon, $(if ($good) { "OK" } else { "WRONG LOGON MODE" }))
}
if ($failed -gt 0) { Write-Output "FAILED: $failed task(s) will not survive a reboot"; exit 1 }
Write-Output "all tasks registered with a boot-capable logon mode"
Write-Output "note: state Running is the healthy state for a looping launcher; Ready means it is not running."
