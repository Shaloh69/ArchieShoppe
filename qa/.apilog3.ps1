$fs = [System.IO.File]::Open('E:/UniThrift/logs/dev-api.log', 'Open', 'Read', 'ReadWrite')
$r = New-Object System.IO.StreamReader($fs)
$buf = New-Object System.Collections.Generic.List[string]
$hits = 0
while ($null -ne ($line = $r.ReadLine())) {
  $clean = $line -replace '\x1b\[[0-9;]*m',''
  $buf.Add($clean); if ($buf.Count -gt 25) { $buf.RemoveAt(0) }
  if ($clean -match 'expired transaction' -and $clean -match '\d\d:\d\d:\d\d') {
    $hits++
    if ($hits -gt 3) { continue }
    "===== HIT $hits"
    $buf | Where-Object { $_ -match '^\d{4}-' } | Select-Object -Last 14 | ForEach-Object { $_.Substring(0,[math]::Min(170,$_.Length)) }
  }
}
$r.Close()
"total hits $hits"
