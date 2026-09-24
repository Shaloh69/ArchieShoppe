# UniThrift - MySQL backup. Registered as the UniThriftBackup task (SYSTEM, daily).
#
# From the first real order onward this database is the ONLY copy of the marketplace's data: the
# old Aiven database was deliberately torn down and nothing sits behind this one. Adapted from
# EcoCharge's ops/backup_mysql.ps1, which has the same property and learned these rules:
#
#   * The root password is never handled outside the container. mysqldump reads it from the
#     container's own MYSQL_ROOT_PASSWORD, so it is never in this file, a command line, or Task
#     Scheduler.
#   * The dump goes through cmd, not PowerShell: PowerShell 5.1 wraps a native command's stderr in
#     ErrorRecords, which under ErrorActionPreference=Stop would turn a harmless warning into an
#     exception.
#   * A file that merely EXISTS is not a backup. It must be a plausible size and contain CREATE
#     TABLE, otherwise it is deleted and the run fails loudly. An untested backup is a hope.
#   * The database lives in Docker's disk image on D: (an HDD). The primary backup is on E: (an SSD,
#     a different physical disk from the data) and a second copy goes to D: (a different disk from
#     the primary), so no single dead drive takes the data and every backup with it.
#     That is not off-site: it does not survive a dead machine, a fire or ransomware.
#   * Retention is by age, not by count, so a crash loop that triggered many runs cannot evict older
#     good backups.
# Pure ASCII (PowerShell 5.1 reads BOM-less files as ANSI).
$ErrorActionPreference = "Stop"

$BackupDir = "E:\UniThrift\backups\mysql"
$MirrorDir = "D:\UniThrift-Backups"
$LogFile   = "E:\UniThrift\logs\backup.log"
$Retention = 14        # days
$MinBytes  = 2048      # below this it is a failed dump, not a backup

function Write-Log([string] $msg) {
    $line = "[{0}] {1}" -f (Get-Date -Format "yyyy-MM-dd HH:mm:ss"), $msg
    Add-Content -Path $LogFile -Value $line
    Write-Output $line
}

if (-not (Test-Path $BackupDir)) { New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null }
$stamp = Get-Date -Format "yyyy-MM-dd_HHmm"
$out = Join-Path $BackupDir ("unithrift_" + $stamp + ".sql")
Write-Log ("starting backup -> " + $out)

# --single-transaction: a consistent snapshot without locking tables, so a backup running while
# someone is mid-checkout cannot block them.
$errFile = Join-Path $env:TEMP "unithrift_dump_err.txt"
$inner = 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysqldump -u root --single-transaction --routines --triggers --events --no-tablespaces unithrift'
$cmdLine = 'docker exec unithrift-mysql sh -c "' + $inner.Replace('"', '\"') + '" > "' + $out + '" 2> "' + $errFile + '"'

$ErrorActionPreference = "Continue"
cmd /c $cmdLine
$rc = $LASTEXITCODE
$ErrorActionPreference = "Stop"

if ($rc -ne 0) {
    $errText = "(no stderr)"
    if (Test-Path $errFile) { $errText = (Get-Content $errFile -Raw).Trim() }
    Write-Log ("BACKUP FAILED (exit " + $rc + ") - " + $errText)
    if (Test-Path $out) { Remove-Item $out -Force }
    exit 1
}
if (-not (Test-Path $out)) { Write-Log "BACKUP FAILED - no output file"; exit 1 }

$size = (Get-Item $out).Length
if ($size -lt $MinBytes) {
    Write-Log ("BACKUP TOO SMALL (" + $size + " bytes) - treating as failure")
    Remove-Item $out -Force
    exit 1
}
$head = Get-Content $out -TotalCount 60 -ErrorAction SilentlyContinue
if (-not ($head -match "CREATE TABLE")) {
    Write-Log "BACKUP INVALID - no CREATE TABLE in the first lines"
    Remove-Item $out -Force
    exit 1
}
Write-Log ("OK - {0:N0} bytes" -f $size)

# Second-disk copy. Verified by size rather than trusting Copy-Item: a truncated mirror is worse
# than an obviously missing one. A failed mirror must not fail the run - the primary succeeded.
try {
    if (-not (Test-Path $MirrorDir)) { New-Item -ItemType Directory -Force -Path $MirrorDir | Out-Null }
    Copy-Item -Path $out -Destination $MirrorDir -Force -ErrorAction Stop
    $copy = Join-Path $MirrorDir (Split-Path $out -Leaf)
    if ((Get-Item $copy).Length -eq $size) {
        Write-Log ("mirrored to " + $MirrorDir)
    } else {
        Write-Log "MIRROR SIZE MISMATCH - removing the bad copy"
        Remove-Item $copy -Force -ErrorAction SilentlyContinue
    }
    Get-ChildItem $MirrorDir -Filter "unithrift_*.sql" -File |
        Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-$Retention) } |
        ForEach-Object { Remove-Item $_.FullName -Force }
} catch {
    Write-Log ("MIRROR FAILED (primary backup is fine) - " + $_.Exception.Message)
}

$cutoff = (Get-Date).AddDays(-$Retention)
$removed = 0
Get-ChildItem $BackupDir -Filter "unithrift_*.sql" -File |
    Where-Object { $_.LastWriteTime -lt $cutoff } |
    ForEach-Object { Remove-Item $_.FullName -Force; $removed++ }
$kept = (Get-ChildItem $BackupDir -Filter "unithrift_*.sql" -File | Measure-Object).Count
Write-Log ("retention: removed " + $removed + ", kept " + $kept)
exit 0
