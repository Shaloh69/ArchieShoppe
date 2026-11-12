$s = Get-Counter '\Processor(_Total)\% Processor Time' -SampleInterval 2 -MaxSamples 3
$s.CounterSamples | ForEach-Object { [math]::Round($_.CookedValue,1) }
Get-Process | Sort-Object CPU -Descending | Select-Object -First 10 Name,Id,@{n='CPUs';e={[math]::Round($_.CPU)}},@{n='MB';e={[math]::Round($_.WS/1MB)}} | Format-Table -AutoSize | Out-String -Width 160
