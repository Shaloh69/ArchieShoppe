# UniThrift - build the API and the three Next apps from the checkout at E:\UniThrift\repo.
#
# Run ON THE SERVER:  powershell -ExecutionPolicy Bypass -File E:\UniThrift\repo\infra\server\build.ps1
#                     ... build.ps1 -Only server,shop
#
# Builds from the CLEAN checkout, never from hand-copied files: EngiRent's server tree drifted from
# its repo and a fix that passed locally failed on the server because of it. What is deployed is
# exactly a git commit, and deploy.ps1 records which.
#
# STOP the target's Scheduled Task before rebuilding it, if it might be running. Found the hard
# way, 2026-09-24: rebuilding "server" while UniThriftAPI was live (mid-migration) hit `npm ci`
# trying to delete node_modules\@prisma\engines\schema-engine-windows.exe while that exact binary
# was the process running the migration -- Windows correctly refused with EPERM, npm ci aborted
# partway through, and the API's OWN node_modules was left with files already deleted (a later
# restart failed with "Cannot find module 'zod'"). No damage to the database (the failed delete
# was on the locked file itself; MySQL's DDL was unaffected), but the live process had to be force-
# stopped and node_modules rebuilt from a clean `npm ci` to recover. deploy.ps1 does not stop
# services before building for this reason; do it explicitly first if a service might be running:
#   Stop-ScheduledTask -TaskName UniThriftAPI     (etc. for the app you are about to rebuild)
#
# The Next apps are built with NO NEXT_PUBLIC_* values on purpose: they call relative /api, /media
# and /ws paths and their own Next server proxies those to the API (next.config.js rewrites), so the
# quick-tunnel hostname - which changes on every restart - is never baked into a bundle. Any stray
# value inherited from the environment is removed first so it cannot be baked in by accident.
# API_INTERNAL_URL IS baked in: it is the API on this machine, a stable localhost address.
param(
    [string[]] $Only = @("server", "shop", "admin", "kiosk")
)

$ErrorActionPreference = "Stop"
$Repo  = "E:\UniThrift\repo"
$LogDir = "E:\UniThrift\logs"
New-Item -ItemType Directory -Force -Path $LogDir | Out-Null

# npm's cache on C: would eat the ~15 GB that drive has left, and D: is a 5400 rpm HDD (65 small
# files/s measured) where one npm ci would take many minutes. E: is an SSD (3,096 files/s).
$env:npm_config_cache = "E:\UniThrift\npm-cache"
$env:API_INTERNAL_URL = "http://127.0.0.1:31001"
Remove-Item Env:NEXT_PUBLIC_API_URL -ErrorAction SilentlyContinue
Remove-Item Env:NEXT_PUBLIC_WS_URL -ErrorAction SilentlyContinue
Remove-Item Env:NEXT_PUBLIC_QA_MODE -ErrorAction SilentlyContinue

$results = @()

function Invoke-Step([string] $App, [string] $Dir, [string] $Label, [string[]] $NpmArgs) {
    $log = Join-Path $LogDir ("build-" + $App + ".log")
    Add-Content -Path $log -Value ("==== " + (Get-Date -Format "yyyy-MM-dd HH:mm:ss") + "  " + $Label + " ====")
    Push-Location $Dir
    try {
        # cmd handles native stderr correctly; PowerShell 5.1 would turn npm's harmless warnings into
        # terminating errors under ErrorActionPreference=Stop.
        $ErrorActionPreference = "Continue"
        cmd /c ("npm.cmd " + ($NpmArgs -join " ") + " >> `"" + $log + "`" 2>&1")
        $rc = $LASTEXITCODE
        $ErrorActionPreference = "Stop"
    } finally {
        Pop-Location
    }
    if ($rc -ne 0) { throw ($App + ": '" + $Label + "' failed with exit " + $rc + " - see " + $log) }
    Write-Output ($App + ": " + $Label + " OK")
}

# The three client apps resolve @unithrift/design-system through a real filesystem symlink
# (client/*/node_modules/@unithrift/design-system -> packages/design-system) rather than an npm
# workspace, so `npm ci` inside client/shop never installs THAT package's own dependencies.
# packages/design-system/node_modules/react is gitignored and, on the dev machine, exists only
# because someone once ran `npm install` inside that folder directly - invisible on a clean
# checkout. Found the hard way: `next build`'s type-check step failed with "Cannot find module
# 'react'" from inside the symlinked package on the very first server build. Its own
# package.json/package-lock.json list react as a devDependency specifically so this step can
# install it standalone. Must run before any client app build.
if (($Only | Where-Object { $_ -ne "server" }).Count -gt 0) {
    Invoke-Step "design-system" (Join-Path $Repo "packages\design-system") "npm ci" @("ci")
    $reactPkg = Join-Path $Repo "packages\design-system\node_modules\react\package.json"
    if (-not (Test-Path $reactPkg)) { throw "design-system: node_modules\react was not produced - the symlinked client builds will fail to type-check" }
    $results += "design-system: react installed for the symlinked package"
}

foreach ($app in $Only) {
    if ($app -eq "server") {
        Invoke-Step "server" (Join-Path $Repo "server") "npm ci" @("ci")
        Invoke-Step "server" (Join-Path $Repo "server") "npm run build" @("run", "build")
        # Verify from the artifact, not the exit code.
        if (-not (Test-Path (Join-Path $Repo "server\dist\index.js"))) { throw "server: dist\index.js was not produced" }
        $results += "server: dist\index.js present"
    } else {
        $dir = Join-Path $Repo ("client\" + $app)
        Invoke-Step $app $dir "npm ci" @("ci")
        Invoke-Step $app $dir "npm run build" @("run", "build")
        $id = Join-Path $dir ".next\BUILD_ID"
        if (-not (Test-Path $id)) { throw ($app + ": .next\BUILD_ID was not produced") }
        $results += ($app + ": BUILD_ID " + (Get-Content $id -Raw).Trim())
    }
}

Write-Output ""
$results | ForEach-Object { Write-Output $_ }
Write-Output "build finished"
