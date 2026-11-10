# UniThrift - register the DEV tasks on the KIOSK PC (desktop-plnv8vd). Owner 2026-11-10:
# docs/decisions/dev-servers-on-server.md, section "The kiosk PC".
#
# Run ON THE KIOSK PC (ssh sessions there carry the full admin token), from the dev checkout:
#   powershell -ExecutionPolicy Bypass -File C:\UniThrift\dev\infra\kiosk\dev\register-dev-tasks.ps1
#
# UniThriftDevKiosk has NO trigger and is NOT started here: it runs only on demand (qa/scripts/dev-server.ts,
# `npm run on-kiosk`), so a reboot brings nothing dev back beside the live kiosk. Priority 7 = BELOW_NORMAL, inherited by
# node: the live kiosk screen keeps the CPU. The watchdog runs every minute and does nothing while the dev app is stopped.
# The live tasks (UniThriftKioskDisplay, UniThriftBridge, UniThriftBridgeWatchdog, UniThriftCameraServer) are not touched.
$ErrorActionPreference = "Stop"
$Dir = "C:\UniThrift\dev\infra\kiosk\dev"
New-Item -ItemType Directory -Force C:\UniThrift\logs, C:\UniThrift\tmp | Out-Null

$principal = New-ScheduledTaskPrincipal -UserId "SYSTEM" -LogonType ServiceAccount -RunLevel Highest

$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
    -ExecutionTimeLimit ([TimeSpan]::Zero) -Priority 7
# The dev admin may live here too (owner 2026-11-10: spread the dev servers; the server PC kept hitting its free-RAM floor).
foreach ($t in @(@("UniThriftDevKiosk", "kiosk 31013"), @("UniThriftDevAdmin", "admin 31012"))) {
    $action = New-ScheduledTaskAction -Execute "cmd.exe" -Argument "/c $Dir\run-dev-web.bat $($t[1])"
    Register-ScheduledTask -TaskName $t[0] -Action $action -Principal $principal -Settings $settings -Force | Out-Null
    "registered (not started) " + $t[0]
}

$wAction = New-ScheduledTaskAction -Execute "powershell.exe" `
    -Argument "-NoProfile -NonInteractive -ExecutionPolicy Bypass -File $Dir\dev-watchdog.ps1"
$wTrigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 1)
$wSettings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
    -ExecutionTimeLimit (New-TimeSpan -Minutes 2) -MultipleInstances IgnoreNew -Priority 7
Register-ScheduledTask -TaskName "UniThriftDevWatchdog" -Action $wAction -Trigger $wTrigger -Principal $principal `
    -Settings $wSettings -Force | Out-Null
"registered UniThriftDevWatchdog (every minute)"

foreach ($name in "UniThriftDevKiosk", "UniThriftDevAdmin", "UniThriftDevWatchdog") {
    $t = Get-ScheduledTask -TaskName $name
    "{0,-22} principal={1} priority={2} state={3}" -f $name, $t.Principal.UserId, $t.Settings.Priority, $t.State
}
