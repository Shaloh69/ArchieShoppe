# UniThrift - register the daily MySQL backup as a Scheduled Task.
#
# Run ON THE SERVER, elevated:
#   powershell -ExecutionPolicy Bypass -File E:\UniThrift\repo\infra\server\register-backup-task.ps1
#
# A DAILY trigger, not AtStartup + a looping .bat like the app tasks: a backup is a one-shot job,
# not a long-running process, so it does not fit run-*.bat's restart-on-exit loop pattern.
# /RU SYSTEM /RL HIGHEST for the same reason as register-tasks.ps1: an interactive-account task's
# Logon Mode cannot fire reliably when no one is logged in, which for a 3 AM backup is always.
$ErrorActionPreference = "Stop"

$action = New-ScheduledTaskAction -Execute "powershell.exe" `
    -Argument '-NoProfile -ExecutionPolicy Bypass -File "E:\UniThrift\repo\infra\server\backup-mysql.ps1"'
$trigger = New-ScheduledTaskTrigger -Daily -At 3am
$principal = New-ScheduledTaskPrincipal -UserId "SYSTEM" -LogonType ServiceAccount -RunLevel Highest
# -StartWhenAvailable: a 3 AM run missed because the box was down still happens once it is back.
# Without it, 2026-10-24..26 produced no backup at all (the server had shut down unexpectedly).
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Hours 1)

Register-ScheduledTask -TaskName "UniThriftBackup" -Action $action -Trigger $trigger `
    -Principal $principal -Settings $settings -Force | Out-Null

$logon = (schtasks /Query /TN "UniThriftBackup" /FO LIST /V | Select-String "Logon Mode").ToString().Trim()
Write-Output ("registered UniThriftBackup, " + $logon)
if ($logon -notmatch "Interactive/Background") { Write-Output "WRONG LOGON MODE"; exit 1 }

Write-Output "running it once now to prove it actually works, not just that it is scheduled"
Start-ScheduledTask -TaskName "UniThriftBackup"
Start-Sleep -Seconds 5
for ($i = 0; $i -lt 24; $i++) {
    $t = Get-ScheduledTask -TaskName "UniThriftBackup"
    if ($t.State -ne "Running") { break }
    Start-Sleep -Seconds 5
}
$info = Get-ScheduledTask -TaskName "UniThriftBackup" | Get-ScheduledTaskInfo
Write-Output ("lastResult: {0} = 0x{1:X}" -f $info.LastTaskResult, $info.LastTaskResult)
$latest = Get-ChildItem "E:\UniThrift\backups\mysql" -Filter "unithrift_*.sql" -File -ErrorAction SilentlyContinue |
    Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not $latest) { Write-Output "RESULT: FAILED - no backup file was produced"; exit 1 }
Write-Output ("RESULT: VERIFIED - " + $latest.Name + " (" + $latest.Length + " bytes)")
