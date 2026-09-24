# UniThrift - print (and record) the CURRENT public URLs.
#
# Run ON THE SERVER:  powershell -ExecutionPolicy Bypass -File E:\UniThrift\repo\infra\server\public-urls.ps1
#
# The Cloudflare quick tunnels hand out a new random hostname whenever their process restarts, so
# nobody should ever write one down. This reads the newest one for each tunnel out of its own log
# and writes E:\UniThrift\run\public-urls.txt. Nothing else in the stack reads a hostname: the apps
# call relative URLs behind a same-origin proxy (client/*/next.config.js), which is the whole point.
#
# It also checks each URL actually answers, because "the log says a URL" is not "the URL works".
$ErrorActionPreference = "Continue"
$run = "E:\UniThrift\run"
New-Item -ItemType Directory -Force -Path $run | Out-Null

$lines = @()
foreach ($name in @("shop", "admin")) {
    $log = "E:\UniThrift\logs\tunnel-$name.log"
    $url = $null
    if (Test-Path $log) {
        # The log also mentions api.trycloudflare.com (the tunnel-request endpoint); skip it.
        $hit = Select-String -Path $log -Pattern "https://[a-z0-9-]+\.trycloudflare\.com" |
            ForEach-Object { $_.Matches[0].Value } |
            Where-Object { $_ -ne "https://api.trycloudflare.com" } |
            Select-Object -Last 1
        if ($hit) { $url = $hit }
    }
    if (-not $url) { $lines += ("{0,-6} (no URL in the log yet)" -f $name); continue }

    $status = "no answer"
    try {
        $r = Invoke-WebRequest -Uri ($url + "/api/health") -UseBasicParsing -TimeoutSec 20
        $status = "HTTP " + $r.StatusCode
    } catch {
        $status = "FAILED: " + $_.Exception.Message
    }
    $lines += ("{0,-6} {1}   [{2}]" -f $name, $url, $status)
}
$lines | ForEach-Object { Write-Output $_ }
[System.IO.File]::WriteAllLines((Join-Path $run "public-urls.txt"), $lines, (New-Object System.Text.UTF8Encoding($false)))
