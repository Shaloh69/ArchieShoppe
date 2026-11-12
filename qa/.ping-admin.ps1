foreach ($u in 'http://127.0.0.1:31012/login','http://127.0.0.1:31012/lockers') {
  $sw = [Diagnostics.Stopwatch]::StartNew()
  try { $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 150 $u; "$u $($r.StatusCode) $([math]::Round($sw.Elapsed.TotalSeconds,1)) s" } catch { "$u FAIL $($_.Exception.Message) $([math]::Round($sw.Elapsed.TotalSeconds,1)) s" }
}
Get-NetTCPConnection -LocalPort 31012 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { $p = Get-Process -Id $_.OwningProcess; "pid $($p.Id) $([math]::Round($p.WS/1MB)) MB" }
if (Test-Path C:/UniThrift/logs/dev-admin.log) { Get-Content C:/UniThrift/logs/dev-admin.log -Tail 15 }
