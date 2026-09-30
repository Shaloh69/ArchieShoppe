# UniThrift - build and run the Python CV classify service as its OWN Docker container.
#
# Run ON THE SERVER, elevated, after the repo is cloned to E:\UniThrift\repo:
#   powershell -ExecutionPolicy Bypass -File E:\UniThrift\repo\infra\server\classify-container.ps1
#
# Why Docker for this ONE service, when infra/server's decision (docs/decisions/
# server-topology-no-nginx.md) was Scheduled Tasks for everything else: python_server/Dockerfile
# already correctly provisions Tesseract OCR (an apt package, not a pip package) and the
# torch/torchvision/opencv stack. Reproducing that as a bare Windows process means installing
# Tesseract's separate Windows binary and hoping the ML wheels resolve the same way - real extra
# risk for zero benefit, when a working, already-tested Dockerfile does it in one build. The Node
# apps have no such OS-level dependency, which is why they do NOT need this.
#
# Bound to 127.0.0.1 only (loopback), like MySQL: only the API on this machine calls it
# (PYTHON_SERVER_URL in server/.env), and 31004 is UniThrift's classify port in the 31000-31004
# block (Phase 6 s6.1b). --restart unless-stopped means Docker Desktop's own restart-on-boot
# brings it back without a separate Scheduled Task, the same as the mysql container.
#
# The image build downloads a multi-GB dependency set (torch, torchvision, opencv) - this can take
# a long time on first run. Idempotent: re-running rebuilds the image (cheap once layers are
# cached) and only recreates the container if it does not already exist.
$ErrorActionPreference = "Stop"
$Repo = "E:\UniThrift\repo\python_server"
$EnvFile = "E:\UniThrift\repo\server\.env"

if (-not (Test-Path $Repo)) { throw ("no python_server checkout at " + $Repo) }
if (-not (Test-Path $EnvFile)) { throw ("no server/.env at " + $EnvFile + " - cannot read PYTHON_API_KEY") }

# The classify service's own X-API-Key check (ML_API_KEY, python_server/app/main.py's
# api_key_auth middleware) has to match what the Node API already sends on every call
# (PYTHON_API_KEY in server/.env) - read it from there rather than hardcode it here, so
# this script has nothing to keep in sync by hand and no secret ever lands in a tracked
# file. Without this the container falls back to config.py's "dev-api-key" default, which
# does not match server/.env's real generated key, and every /api/v1/verify call 401s.
$line = Get-Content $EnvFile | Where-Object { $_ -match '^PYTHON_API_KEY=' } | Select-Object -First 1
if (-not $line) { throw "PYTHON_API_KEY not set in server/.env" }
$apiKey = $line -replace '^PYTHON_API_KEY=', ''
if ([string]::IsNullOrWhiteSpace($apiKey)) { throw "PYTHON_API_KEY is empty in server/.env" }

Write-Output "building unithrift-classify:latest (this downloads torch/torchvision/opencv - can take a while)"
docker build -t unithrift-classify:latest $Repo
if ($LASTEXITCODE -ne 0) { throw "docker build failed" }
Write-Output "image built"

$exists = docker ps -a --filter "name=^unithrift-classify$" --format "{{.Names}}"
if ($exists -eq "unithrift-classify") {
    Write-Output "container unithrift-classify already exists - recreating it with the new image"
    docker rm -f unithrift-classify | Out-Null
}

docker run -d --name unithrift-classify --restart unless-stopped `
    -p 127.0.0.1:31004:8001 `
    -e ML_API_KEY=$apiKey `
    unithrift-classify:latest | Out-Null
if ($LASTEXITCODE -ne 0) { throw "docker run failed" }
Write-Output "container started"

# Verify from the artifact: the service must actually answer, not just "container is Up".
$ok = $false
for ($i = 0; $i -lt 40; $i++) {
    Start-Sleep -Seconds 3
    try {
        # /api/v1/health is behind the same X-API-Key gate as every other /api/v1/*
        # route (main.py's api_key_auth middleware applies uniformly, matching how
        # Node's own checkPythonHealth() already always sends the key) - an
        # unauthenticated probe here would read as "not ready" even once healthy.
        $r = Invoke-WebRequest -Uri "http://127.0.0.1:31004/api/v1/health" -Headers @{ "X-API-Key" = $apiKey } -UseBasicParsing -TimeoutSec 5
        if ($r.StatusCode -eq 200) { $ok = $true; break }
    } catch { }
}
if (-not $ok) {
    Write-Output "NOT READY after 120s - recent container log:"
    docker logs --tail 40 unithrift-classify
    exit 1
}
Write-Output "RESULT: VERIFIED - classify service answers on 127.0.0.1:31004"
