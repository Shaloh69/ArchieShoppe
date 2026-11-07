# infra/kiosk/enable-display-camera.ps1
#
# Lets the kiosk display's browser open the locker cameras (2026-11-08, the "kiosk does not take images" report).
#
# Why: UniThriftKioskDisplay runs Edge in --kiosk mode on http://100.122.239.125:31003 (the server's Tailscale address, plain
# http). Browsers expose navigator.mediaDevices only on a secure origin (https or localhost), so on that page the kiosk's
# getUserMedia never existed and no drop-off or return photo was ever taken from the browser. The Edge policy
# VideoCaptureAllowedUrls (set 2026-09-30) only skips the permission prompt; it does not make the origin secure.
#
# What it does (idempotent; run elevated on the kiosk PC, e.g. over `ssh unithrift-kiosk`):
#   1. Exports the current UniThriftKioskDisplay task to C:\UniThrift\backup\ (a restore point).
#   2. Appends --unsafely-treat-insecure-origin-as-secure=<origin> to the task's Edge arguments if it is not there yet,
#      keeping every other argument (the URL with its ?scale=, --kiosk, --user-data-dir) exactly as it is. The flag needs a
#      dedicated --user-data-dir, which the task already has (2026-09-30 fix).
#   3. Makes sure the VideoCaptureAllowedUrls policy lists the origin (no prompt with no keyboard attached).
#   4. Reads both back and prints them, then restarts the task so Edge relaunches with the flag.
#
# Independent of this, the kiosk falls back to the locker camera (camera_server) when the browser has no camera, so photos
# work even before this runs: docs/decisions/kiosk-locker-camera-capture.md. With this, the live preview works too.

param(
    [string]$Origin = "http://100.122.239.125:31003",
    [string]$TaskName = "UniThriftKioskDisplay"
)

$ErrorActionPreference = "Stop"

$principal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    throw "Run this elevated (an SSH session on the kiosk PC already is)."
}

# 1. Backup
$backupDir = "C:\UniThrift\backup"
New-Item -ItemType Directory -Force -Path $backupDir | Out-Null
$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backup = Join-Path $backupDir "$TaskName-$stamp.xml"
Export-ScheduledTask -TaskName $TaskName | Out-File -FilePath $backup -Encoding utf8
if (-not (Test-Path $backup) -or (Get-Item $backup).Length -lt 200) { throw "Backup of $TaskName did not write: $backup" }
Write-Output "BACKUP $backup"

# 2. Flag on the task's Edge action
$task = Get-ScheduledTask -TaskName $TaskName
$action = $task.Actions | Where-Object { $_.Execute -match "msedge|chrome" } | Select-Object -First 1
if (-not $action) { throw "No Edge/Chrome action found on $TaskName; actions: $($task.Actions | ForEach-Object { $_.Execute })" }
$flag = "--unsafely-treat-insecure-origin-as-secure=$Origin"
if ($action.Arguments -notmatch [regex]::Escape($flag)) {
    if ($action.Arguments -notmatch "--user-data-dir") { throw "The task has no --user-data-dir; the flag is ignored without one. Arguments: $($action.Arguments)" }
    $action.Arguments = "$flag $($action.Arguments)"
    Set-ScheduledTask -TaskName $TaskName -Action $task.Actions | Out-Null
    Write-Output "FLAG added"
} else {
    Write-Output "FLAG already present"
}

# 3. Camera policy (list policy = a subkey with numbered string values)
$key = "HKLM:\SOFTWARE\Policies\Microsoft\Edge\VideoCaptureAllowedUrls"
New-Item -Path $key -Force | Out-Null
$values = (Get-Item $key).Property | ForEach-Object { (Get-ItemProperty $key).$_ }
if ($values -notcontains $Origin) {
    $next = 1
    while ((Get-Item $key).Property -contains "$next") { $next++ }
    New-ItemProperty -Path $key -Name "$next" -Value $Origin -PropertyType String | Out-Null
    Write-Output "POLICY added $Origin as $next"
} else {
    Write-Output "POLICY already lists $Origin"
}

# 4. Read back, restart
$after = (Get-ScheduledTask -TaskName $TaskName).Actions | Where-Object { $_.Execute -match "msedge|chrome" } | Select-Object -First 1
if ($after.Arguments -notmatch [regex]::Escape($flag)) { throw "Read-back: the flag is not on the task. Arguments: $($after.Arguments)" }
Write-Output "TASK ARGS $($after.Arguments)"
Write-Output "POLICY $(((Get-Item $key).Property | ForEach-Object { (Get-ItemProperty $key).$_ }) -join ', ')"

Stop-ScheduledTask -TaskName $TaskName
# Edge keeps running after its task stops; the flag only applies to a fresh process with this user-data-dir.
$dataDir = [regex]::Match($after.Arguments, '--user-data-dir="?([^" ]+)"?').Groups[1].Value
Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" |
    Where-Object { $dataDir -and $_.CommandLine -like "*$dataDir*" } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
Start-ScheduledTask -TaskName $TaskName
Write-Output "DONE: $TaskName restarted. Check on the kiosk screen that /sell/place shows the live camera."
