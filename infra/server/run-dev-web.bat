@echo off
rem UniThrift DEV Next app launcher.   run-dev-web.bat <app> <port>
rem   run-dev-web.bat shop  31011      task UniThriftDevShop
rem   run-dev-web.bat admin 31012      task UniThriftDevAdmin
rem   run-dev-web.bat kiosk 31013      task UniThriftDevKiosk
rem Owner 2026-11-09: docs/decisions/dev-servers-on-server.md. Started on demand, only the app in use.
rem
rem `next dev` (Turbopack, hot reload of synced edits) from the DEV checkout, bound to all interfaces
rem so the dev machine's Playwright reaches it over Tailscale; firewall.ps1 admits the tailnet only.
rem QA mode is on (frozen animated background), as the visual baselines expect. The app proxies
rem /api, /media and /ws to the dev API (API_INTERNAL_URL), so the browser talks only to this origin.
rem
rem Memory: --max-old-space-size caps the V8 heap at 3 GB. Turbopack's native memory is outside that
rem heap, so dev-watchdog.ps1 (task UniThriftDevWatchdog) also restarts this task when the process
rem on this port passes a 3 GB working set, and stops every dev app when free RAM drops under 4 GB.
set APP=%1
set PORT=%2
set NEXT_PUBLIC_QA_MODE=1
set API_INTERNAL_URL=http://127.0.0.1:31010
set NODE_OPTIONS=--max-old-space-size=3072
set NEXT_TELEMETRY_DISABLED=1
cd /d E:\UniThrift\dev\client\%APP% || exit /b 1
:loop
echo [%date% %time%] dev %APP% starting on 0.0.0.0:%PORT% >> E:\UniThrift\logs\dev-%APP%.log
"C:\Program Files\nodejs\node.exe" node_modules\next\dist\bin\next dev --turbopack --port %PORT% --hostname 0.0.0.0 >> E:\UniThrift\logs\dev-%APP%.log 2>&1
echo [%date% %time%] dev %APP% exited with code %errorlevel%; restarting in 5 s >> E:\UniThrift\logs\dev-%APP%.log
ping -n 6 127.0.0.1 >nul
goto loop
