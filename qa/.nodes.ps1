Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -like '*UniThrift\dev*' } | ForEach-Object {
  "{0} parent={1} started={2} {3}" -f $_.ProcessId, $_.ParentProcessId, $_.CreationDate, ($_.CommandLine.Substring(0, [math]::Min(170, $_.CommandLine.Length)))
}
"--- listening 31010"
Get-NetTCPConnection -LocalPort 31010 -State Listen -ErrorAction SilentlyContinue | Select-Object OwningProcess
