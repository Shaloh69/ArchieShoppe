$c = Get-NetTCPConnection -ErrorAction SilentlyContinue
"total $($c.Count)"
$c | Group-Object State | Sort-Object Count -Descending | Select-Object -First 6 | ForEach-Object { "$($_.Name) $($_.Count)" }
"--- top owners (non-Listen)"
$c | Where-Object State -ne 'Listen' | Group-Object OwningProcess | Sort-Object Count -Descending | Select-Object -First 6 | ForEach-Object { $p = Get-Process -Id $_.Name -ErrorAction SilentlyContinue; "$($_.Count) pid=$($_.Name) $($p.ProcessName)" }
"--- top remote ports"
$c | Where-Object State -ne 'Listen' | Group-Object RemotePort | Sort-Object Count -Descending | Select-Object -First 5 | ForEach-Object { "$($_.Count) remote:$($_.Name)" }
netsh int ipv4 show dynamicport tcp
