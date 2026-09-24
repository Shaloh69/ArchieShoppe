# UniThrift - deploy a new commit on the server. Run ON THE SERVER, elevated.
#
# From the dev machine:
#   git bundle create unithrift.bundle redesign/phase-6-infrastructure-selfhost
#   scp unithrift.bundle transfer@desktop-gklhcri:E:/UniThrift/unithrift.bundle
#   ssh transfer@desktop-gklhcri "powershell -ExecutionPolicy Bypass -File E:\UniThrift\repo\infra\server\deploy.ps1"
#
# A bundle, not a hand copy: the server ends up on an exact commit, the working tree is refused if it
# has drifted, and the commit is recorded in E:\UniThrift\run\deployed-commit.txt so "what is running"
# is never a guess. (EngiRent's tree diverged from its repo, and a fix that passed locally failed
# there.)
#
# Restarting a service is a stop + start of its Scheduled Task; the launcher loop brings the process
# straight back. -NoRestart leaves it stopped after building rather than starting it again.
#
# The target's task is ALWAYS stopped before building, regardless of -NoRestart. Found the hard
# way, 2026-09-24: rebuilding "server" while UniThriftAPI was live hit `npm ci` trying to delete
# node_modules\@prisma\engines\schema-engine-windows.exe while that exact binary was the process
# running a migration -- Windows refused the delete, npm ci aborted partway through, and the next
# restart failed with "Cannot find module 'zod'". Building while the OLD code is still running is
# never safe with this launcher pattern (no separate build output directory to build into).
param(
    [string]   $Bundle = "E:\UniThrift\unithrift.bundle",
    [string]   $Branch = "redesign/phase-6-infrastructure-selfhost",
    [string[]] $Only   = @("server", "shop", "admin", "kiosk"),
    [switch]   $NoRestart
)

$ErrorActionPreference = "Stop"
$Repo = "E:\UniThrift\repo"
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$TaskMap = @{
    "server" = @("UniThriftAPI")
    "shop"   = @("UniThriftShop")
    "admin"  = @("UniThriftAdmin")
    "kiosk"  = @("UniThriftKiosk")
}

$dirty = git -C $Repo status --porcelain
if ($dirty) { throw ("the server checkout has local changes - refusing to deploy over them:`n" + ($dirty -join "`n")) }

$before = (git -C $Repo rev-parse --short HEAD)
git -C $Repo pull --ff-only $Bundle $Branch
if ($LASTEXITCODE -ne 0) { throw "git pull from the bundle failed" }
$after = (git -C $Repo rev-parse --short HEAD)
Write-Output ("commit: " + $before + " -> " + $after)

foreach ($app in $Only) {
    foreach ($task in $TaskMap[$app]) {
        Stop-ScheduledTask -TaskName $task -ErrorAction SilentlyContinue
        Write-Output ("stopped " + $task + " before building")
    }
}
Start-Sleep -Seconds 3   # give the launcher's own node process a moment to actually exit

& (Join-Path $here "build.ps1") -Only $Only

if (-not $NoRestart) {
    foreach ($app in $Only) {
        foreach ($task in $TaskMap[$app]) {
            Start-ScheduledTask -TaskName $task
            Write-Output ("restarted " + $task)
        }
    }
}

New-Item -ItemType Directory -Force -Path "E:\UniThrift\run" | Out-Null
$full = (git -C $Repo rev-parse HEAD)
[System.IO.File]::WriteAllText("E:\UniThrift\run\deployed-commit.txt", $full + "  " + (Get-Date -Format "yyyy-MM-dd HH:mm:ss") + "`r`n", (New-Object System.Text.UTF8Encoding($false)))
Write-Output ("deployed " + $full)
