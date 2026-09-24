# UniThrift - build the API and the three Next apps from the checkout at E:\UniThrift\repo.
#
# Run ON THE SERVER:  powershell -ExecutionPolicy Bypass -File E:\UniThrift\repo\infra\server\build.ps1
#                     ... build.ps1 -Only server,shop
#
# Builds from the CLEAN checkout, never from hand-copied files: EngiRent's server tree drifted from
# its repo and a fix that passed locally failed on the server because of it. What is deployed is
# exactly a git commit, and deploy.ps1 records which.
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
