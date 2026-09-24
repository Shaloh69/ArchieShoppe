# Installs the dev machine's dedicated kiosk SSH public key on the UniThrift kiosk PC
# (desktop-plnv8vd, Windows 10, local account "My Computer").
#
# Two steps on the kiosk PC:
#   1. In any PowerShell:   Start-Process powershell -Verb RunAs      (click Yes on the UAC prompt)
#   2. In the NEW window that opens, paste everything from "& {" to the closing "}" below,
#      or run this file:   powershell -ExecutionPolicy Bypass -File .\kiosk-install-ssh-key.ps1
#
# What it does, and why each step is here:
#   - Writes the key to BOTH files Windows OpenSSH might read. Members of the local
#     Administrators group are checked against C:\ProgramData\ssh\administrators_authorized_keys
#     and their own ~\.ssh\authorized_keys is silently ignored; other accounts are the
#     reverse. A key in the wrong file gives the same "Permission denied" as no key at all.
#   - Rewrites the file from its existing lines instead of appending, so a file whose last
#     line has no trailing newline cannot glue the new key onto the end of an old one.
#   - Reads every file back and only prints CONFIRMED if the key is really there. An earlier
#     version printed "added" after a failed write, because PowerShell keeps going after a
#     non-terminating error -- $ErrorActionPreference = 'Stop' is what prevents that.
#   - The whole thing is one "& { }" block so that pasting it into a console behaves like
#     running it as a file (a bare "return" would not stop a paste).
#
# The key below is a PUBLIC key; the private half stays on the dev machine.

& {
    $adminFile = Join-Path $env:ProgramData 'ssh\administrators_authorized_keys'
    $userFile  = Join-Path $env:USERPROFILE '.ssh\authorized_keys'
    $key       = 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIH04eB29+cf4rXZZKN27ZrUYxEEWXf3yRGFgzPTBufDZ shaloh@MinnieDumpor-unithrift-kiosk'
    $ErrorActionPreference = 'Stop'
    $ok = $true
    function Install-Key([string]$Path, [string[]]$AclGrants) {
        $dir = Split-Path $Path
        if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
        $existing = @()
        if (Test-Path $Path) { $existing = @(Get-Content $Path | Where-Object { $_.Trim() -ne '' }) }
        if ($existing -notcontains $key) { $existing += $key }
        Set-Content -Path $Path -Value $existing -Encoding ascii
        icacls $Path /inheritance:r @AclGrants | Out-Null
        if ($LASTEXITCODE -ne 0) { throw "icacls failed on $Path (exit $LASTEXITCODE)" }
        if ((Get-Content $Path) -notcontains $key) { throw "key not found in $Path on read-back" }
    }
    $me = whoami
    $elevated = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
    "Account : $me"
    "Elevated: $elevated"
    if (-not $elevated) {
        "STOP: this window is not elevated. Close it, run: Start-Process powershell -Verb RunAs   then paste again in the new window."
        return
    }
    try {
        Install-Key $adminFile @('/grant', 'Administrators:F', '/grant', 'SYSTEM:F')
        "CONFIRMED: key is in $adminFile"
    } catch {
        $ok = $false
        "FAILED (admin file): $($_.Exception.Message)"
    }
    try {
        Install-Key $userFile @('/grant', "${me}:F", '/grant', 'Administrators:F', '/grant', 'SYSTEM:F')
        "CONFIRMED: key is in $userFile"
    } catch {
        "note (user file): $($_.Exception.Message)"
    }
    $svc = Get-Service sshd -ErrorAction SilentlyContinue
    if ($svc) { "sshd service: $($svc.Status), start type $($svc.StartType)" } else { "sshd service: NOT INSTALLED"; $ok = $false }
    $cfg = Join-Path $env:ProgramData 'ssh\sshd_config'
    if (Test-Path $cfg) {
        "sshd_config lines that decide which key file is read:"
        Select-String -Path $cfg -Pattern '^\s*(Match|AuthorizedKeysFile|PubkeyAuthentication|StrictModes)' | ForEach-Object { "  " + $_.Line.Trim() }
    }
    if ($ok) { "DONE. Tell Claude: kiosk key installed." } else { "NOT DONE. Copy everything above and send it back." }
}
