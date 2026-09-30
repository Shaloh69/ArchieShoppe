# UniThrift - install the kiosk bridge as Scheduled Tasks on the KIOSK PC.
#
# Run ON THE KIOSK PC (desktop-plnv8vd), elevated, after copying unithrift_bridge.py and
# bridge-watchdog.ps1 to C:\UniThrift\bridge\ :
#   powershell -ExecutionPolicy Bypass -File C:\UniThrift\bridge\register-bridge.ps1 `
#       -WsBase ws://100.122.239.125:31001
#
# The device secret is NOT a parameter. A Scheduled Task's action string is readable by anyone who
# can run `schtasks /Query /V`, so the secret is read from the machine environment instead:
#   [Environment]::SetEnvironmentVariable("UNITHRIFT_ESP_SECRET", "<secret>", "Machine")
# (set once, by whoever holds it; the server's copy is D:\UniThrift\secrets\esp-ws-secret.txt).
#
# /RU SYSTEM is load-bearing: a task under an interactive account gets Logon Mode "Interactive only",
# which cannot fire an ONSTART trigger because no interactive session exists at boot. EcoCharge lost
# services for ~7 hours that way, so the check at the end reads Logon Mode back.
#
# Success is judged from the artifact, not the task state. "Running" is what a hung bridge also
# shows; the heartbeat file only advances when a board line is genuinely decoded.
# Pure ASCII (PowerShell 5.1 reads BOM-less files as ANSI).
param(
    [Parameter(Mandatory = $true)] [string] $WsBase,
    [string] $Port = "auto"
)

$ErrorActionPreference = "Stop"

$secret = [System.Environment]::GetEnvironmentVariable("UNITHRIFT_ESP_SECRET", "Machine")
if (-not $secret) {
    Write-Output "ERROR: machine env var UNITHRIFT_ESP_SECRET is not set - the API refuses every bridge without it."
    exit 1
}
Write-Output ("device secret present: " + $secret.Length + " chars (value not shown)")

# Same reasoning as the secret: the API address lives in the environment, so changing it is "set the
# variable, restart the task", not "re-register the task".
[System.Environment]::SetEnvironmentVariable("UNITHRIFT_WS_BASE", $WsBase, "Machine")
Write-Output ("API address stored: " + $WsBase)

$python = (Get-ChildItem "C:\Program Files\Python3*\python.exe" -ErrorAction SilentlyContinue | Sort-Object FullName | Select-Object -Last 1).FullName
if (-not $python) { Write-Output "ERROR: no all-users Python under C:\Program Files"; exit 1 }
$script = "C:\UniThrift\bridge\unithrift_bridge.py"
if (-not (Test-Path $script)) { Write-Output ("ERROR: " + $script + " is missing"); exit 1 }
New-Item -ItemType Directory -Force -Path "C:\UniThrift\logs" | Out-Null

$q = [char]34
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
    -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1)
$principal = New-ScheduledTaskPrincipal -UserId "SYSTEM" -LogonType ServiceAccount -RunLevel Highest

# --- the bridge ---
$action = New-ScheduledTaskAction -Execute $python -Argument ($q + $script + $q + " --port " + $Port)
Stop-ScheduledTask -TaskName "UniThriftBridge" -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2
Register-ScheduledTask -TaskName "UniThriftBridge" -Action $action -Trigger (New-ScheduledTaskTrigger -AtStartup) `
    -Principal $principal -Settings $settings -Force | Out-Null

$hb = "C:\UniThrift\logs\bridge-heartbeat.txt"
if (Test-Path $hb) { Remove-Item $hb -Force }
Start-ScheduledTask -TaskName "UniThriftBridge"
Start-Sleep -Seconds 25

$task = Get-ScheduledTask -TaskName "UniThriftBridge"
$info = $task | Get-ScheduledTaskInfo
$logon = (schtasks /Query /TN "UniThriftBridge" /FO LIST /V | Select-String "Logon Mode").ToString().Trim()
Write-Output ("state:      " + $task.State)
Write-Output ("lastResult: " + ("{0} = 0x{1:X}" -f $info.LastTaskResult, $info.LastTaskResult))
Write-Output ("logon:      " + $logon)
if ($logon -notmatch "Interactive/Background") { Write-Output "RESULT: FAILED - wrong logon mode, this will not survive a reboot"; exit 1 }

if (-not (Test-Path $hb)) { Write-Output "RESULT: FAILED - no heartbeat file: the bridge decoded nothing from the board"; exit 1 }
$age = ((Get-Date) - (Get-Item $hb).LastWriteTime).TotalSeconds
Write-Output ("heartbeat:  present, {0:N0}s old" -f $age)
if ($age -ge 30) { Write-Output "RESULT: FAILED - heartbeat is stale: the bridge started but is not reading the board"; exit 1 }

# --- the watchdog (armed) ---
$wdArgs = "-NoProfile -ExecutionPolicy Bypass -File " + $q + "C:\UniThrift\bridge\bridge-watchdog.ps1" + $q + " -Arm"
$wd = New-ScheduledTaskAction -Execute "powershell.exe" -Argument $wdArgs
Stop-ScheduledTask -TaskName "UniThriftBridgeWatchdog" -ErrorAction SilentlyContinue
Register-ScheduledTask -TaskName "UniThriftBridgeWatchdog" -Action $wd -Trigger (New-ScheduledTaskTrigger -AtStartup) `
    -Principal $principal -Settings $settings -Force | Out-Null
Start-ScheduledTask -TaskName "UniThriftBridgeWatchdog"
$wlogon = (schtasks /Query /TN "UniThriftBridgeWatchdog" /FO LIST /V | Select-String "Logon Mode").ToString().Trim()
Write-Output ("watchdog:   registered, " + $wlogon)

Write-Output "RESULT: VERIFIED - the bridge is decoding the board, and both tasks are boot-capable"
exit 0
