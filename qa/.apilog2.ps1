$fs = [System.IO.File]::Open('E:/UniThrift/logs/dev-api.log', 'Open', 'Read', 'ReadWrite')
$r = New-Object System.IO.StreamReader($fs)
$cur = ''; $counts = @{}
while ($null -ne ($line = $r.ReadLine())) {
  if ($line -match '(2026-11-\d\d) (\d\d):') { $cur = "$($Matches[1]) $($Matches[2])h" }
  if ($line -match 'Server has closed the connection|expired transaction') { if ($cur) { $counts[$cur] = 1 + [int]$counts[$cur] } }
}
$r.Close()
$counts.GetEnumerator() | Sort-Object Name | ForEach-Object { "$($_.Name) $($_.Value)" }
