$deadline = (Get-Date).AddMinutes(6)
while ((Get-Date) -lt $deadline) {
  try { $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 400 'http://127.0.0.1:31012/auth/login'; if ($r.StatusCode -eq 200) { break } } catch { Start-Sleep 5 }
}
foreach ($u in '/auth/login','/lockers','/overview','/analytics/orders') { $sw=[Diagnostics.Stopwatch]::StartNew(); try { $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 400 ('http://127.0.0.1:31012' + $u); "$u $($r.StatusCode) $([math]::Round($sw.Elapsed.TotalSeconds,1)) s" } catch { "$u FAIL $($_.Exception.Message)" } }
