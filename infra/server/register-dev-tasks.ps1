# UniThrift - register the DEV stack's scheduled tasks. Owner 2026-11-09: docs/decisions/dev-servers-on-server.md.
#
# Run ON THE SERVER, elevated, from the DEV checkout:
#   powershell -ExecutionPolicy Bypass -File E:\UniThrift\dev\infra\server\register-dev-tasks.ps1
#
# Unlike register-tasks.ps1 (live), these tasks have NO trigger and are NOT started here: dev servers
# run only on demand, one app at a time (qa/scripts/dev-server.ts on the dev machine starts and stops
# them by task name). A reboot brings none of them back, so the dev stack never competes with live
# UniThrift, EngiRent or EcoCharge unless someone is working. The one exception is the watchdog, which
# runs every minute and does nothing while no dev app runs.
#
# /RU SYSTEM for the same reason as live (a task under an interactive account cannot run without a
# logged-on session); verified below by reading Logon Mode back.
$ErrorActionPreference = "Stop"
$Bat = "E:\UniThrift\dev\infra\server"

$tasks = @(
    @{ Name = "UniThriftDevMysql"; Exe = "cmd.exe"; Args = "/c $Bat\run-dev-mysql.bat" },
    @{ Name = "UniThriftDevApi";   Exe = "cmd.exe"; Args = "/c $Bat\run-dev-api.bat" },
    @{ Name = "UniThriftDevShop";  Exe = "cmd.exe"; Args = "/c $Bat\run-dev-web.bat shop 31011" },
    @{ Name = "UniThriftDevAdmin"; Exe = "cmd.exe"; Args = "/c $Bat\run-dev-web.bat admin 31012" },
    @{ Name = "UniThriftDevKiosk"; Exe = "cmd.exe"; Args = "/c $Bat\run-dev-web.bat kiosk 31013" }
)

$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
    -ExecutionTimeLimit ([TimeSpan]::Zero)
$principal = New-ScheduledTaskPrincipal -UserId "SYSTEM" -LogonType ServiceAccount -RunLevel Highest

foreach ($t in $tasks) {
    $action = New-ScheduledTaskAction -Execute $t.Exe -Argument $t.Args
    Register-ScheduledTask -TaskName $t.Name -Action $action -Principal $principal -Settings $settings -Force | Out-Null
    Write-Output ("registered (not started) " + $t.Name)
}

# The watchdog: every minute, a short PowerShell run, 2-minute limit, never two at once.
$wAction = New-ScheduledTaskAction -Execute "powershell.exe" `
    -Argument "-NoProfile -NonInteractive -ExecutionPolicy Bypass -File $Bat\dev-watchdog.ps1"
$wTrigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 1)
$wSettings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
    -ExecutionTimeLimit (New-TimeSpan -Minutes 2) -MultipleInstances IgnoreNew
Register-ScheduledTask -TaskName "UniThriftDevWatchdog" -Action $wAction -Trigger $wTrigger -Principal $principal `
    -Settings $wSettings -Force | Out-Null
Write-Output "registered UniThriftDevWatchdog (every minute)"

$failed = 0
foreach ($name in @($tasks.Name) + "UniThriftDevWatchdog") {
    $logon = (schtasks /Query /TN $name /FO LIST /V | Select-String "Logon Mode").ToString().Trim()
    $good = $logon -match "Interactive/Background"
    if (-not $good) { $failed++ }
    Write-Output ("{0,-22} {1}  {2}" -f $name, $logon, $(if ($good) { "OK" } else { "WRONG LOGON MODE" }))
}
if ($failed -gt 0) { exit 1 }
