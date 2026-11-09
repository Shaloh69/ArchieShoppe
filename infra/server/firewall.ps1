# UniThrift - Windows Firewall rules for ports 31000-31014. Idempotent.
#
# Run ON THE SERVER, elevated:
#   powershell -ExecutionPolicy Bypass -File E:\UniThrift\repo\infra\server\firewall.ps1
#
# Why this is needed. This machine already has an inbound allow rule "Node.js JavaScript
# Runtime" for the PUBLIC profile with ANY remote address, and the Wi-Fi and Radmin VPN
# interfaces are classed Public. Every node.exe listener UniThrift starts (the API, the kiosk
# app) would therefore be reachable from those networks with no rule of ours involved.
#
# The intended reach of each port:
#   31000 shop    loopback only (its run-web.bat binds 127.0.0.1) - reached via its tunnel
#   31001 api     the shop/admin/kiosk apps (loopback) + the kiosk PC's bridge (Tailscale)
#   31002 admin   loopback only - reached via its tunnel
#   31003 kiosk   the kiosk PC's browser, over Tailscale
#   31005 mysql   loopback only (docker publishes it on 127.0.0.1)
#   31010-31014   the DEV stack (owner 2026-11-09, docs/decisions/dev-servers-on-server.md): dev API,
#                 shop, admin, kiosk and the dev MySQL, bound to all interfaces so the dev machine's
#                 Playwright reaches them over Tailscale. Same two rules: tailnet only.
# So the only non-loopback traffic that should ever arrive is from the tailnet.
#
# Two rules, because Windows resolves Block over Allow:
#   1. BLOCK inbound on the Public profile for these ports - closes the node.exe hole above.
#   2. ALLOW inbound from the Tailscale ranges only, on the Private/Domain profiles (the Tailscale
#      interface is Private). Everything else falls to Windows' default-deny.
# Loopback traffic is not filtered by Windows Firewall, so the local proxying is unaffected.
$ErrorActionPreference = "Stop"
$ports = "31000-31014"

Get-NetFirewallRule -DisplayName "UniThrift *" -ErrorAction SilentlyContinue | Remove-NetFirewallRule

New-NetFirewallRule -DisplayName "UniThrift block Public-profile inbound" `
    -Direction Inbound -Action Block -Protocol TCP -LocalPort $ports -Profile Public | Out-Null

New-NetFirewallRule -DisplayName "UniThrift allow Tailscale inbound" `
    -Direction Inbound -Action Allow -Protocol TCP -LocalPort $ports `
    -RemoteAddress @("100.64.0.0/10", "fd7a:115c:a1e0::/48") -Profile Private, Domain | Out-Null

Get-NetFirewallRule -DisplayName "UniThrift *" | ForEach-Object {
    $pf = $_ | Get-NetFirewallPortFilter
    $af = $_ | Get-NetFirewallAddressFilter
    "{0,-42} action={1,-6} profile={2,-16} ports={3} remote={4}" -f $_.DisplayName, $_.Action, $_.Profile, $pf.LocalPort, ($af.RemoteAddress -join ",")
}
