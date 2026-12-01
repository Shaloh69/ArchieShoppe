$l = Get-Content E:\UniThrift\logs\api.log -Tail 6000
$i = ($l | Select-String -Pattern 'cmwaysd4f006r8dw36dc3aaui' | Select-Object -Last 3)
$i | ForEach-Object { $_.Line.Substring(0, [Math]::Min(220, $_.Line.Length)) }
$n = ($l | Select-String -Pattern 'POST.*cmwaysd4f006r8dw36dc3aaui/recording' | Select-Object -Last 1).LineNumber
if ($n) { $l[($n)..($n+4)] | ForEach-Object { $_.Substring(0, [Math]::Min(220, $_.Length)) } }
