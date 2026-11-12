Get-ChildItem E:/UniThrift/logs -Filter *dev* | Select-Object Name,Length,LastWriteTime | Format-Table -AutoSize | Out-String -Width 160
$f = Get-ChildItem E:/UniThrift/logs -Filter 'dev-api*.log' | Sort-Object LastWriteTime -Descending | Select-Object -First 1
if ($f) { Select-String -Path $f.FullName -Pattern 'cron|Transaction|P20|error|Error|listening' | Select-Object -Last 40 | ForEach-Object { $_.Line.Substring(0, [math]::Min(220, $_.Line.Length)) } }
