@echo off
rem UniThrift DEV kiosk app on the KIOSK PC (desktop-plnv8vd). Task UniThriftDevKiosk (SYSTEM, no trigger,
rem below-normal priority). Owner 2026-11-10: no dev servers on the dev PC; docs/decisions/dev-servers-on-server.md,
rem section "The kiosk PC".
rem
rem This machine also runs the LIVE kiosk (UniThriftKioskDisplay, UniThriftBridge, UniThriftBridgeWatchdog,
rem UniThriftCameraServer). Nothing here touches them: the dev app runs from the separate checkout C:\UniThrift\dev,
rem binds 127.0.0.1 only (Playwright runs on this machine; nothing is exposed), and the task's below-normal priority is
rem inherited by node, so the live kiosk screen wins the i3's four threads.
rem
rem The API and the dev MySQL stay on the server PC (direct LAN path, ~4 ms): the app proxies /api, /media and /ws to
rem API_INTERNAL_URL. QA mode is on (frozen background), as the visual baselines expect. NEXT_PUBLIC_SHOP_URL comes from
rem client\kiosk\.env.local (http://localhost:3000, the value the attract-loop QR baselines encode).
rem
rem Memory: V8 heap capped at 2 GB; dev-watchdog.ps1 restarts this task past 2.5 GB working set and stops it when the
rem machine's free RAM falls under 3 GB (the live kiosk comes first).
set NEXT_PUBLIC_QA_MODE=1
set API_INTERNAL_URL=http://100.122.239.125:31010
set NODE_OPTIONS=--max-old-space-size=2048
set NEXT_TELEMETRY_DISABLED=1
cd /d C:\UniThrift\dev\client\kiosk || exit /b 1
:loop
echo [%date% %time%] dev kiosk starting on 127.0.0.1:31013 >> C:\UniThrift\logs\dev-kiosk.log
"C:\Program Files\nodejs\node.exe" node_modules\next\dist\bin\next dev --turbopack --port 31013 --hostname 127.0.0.1 >> C:\UniThrift\logs\dev-kiosk.log 2>&1
echo [%date% %time%] dev kiosk exited with code %errorlevel%; restarting in 5 s >> C:\UniThrift\logs\dev-kiosk.log
ping -n 6 127.0.0.1 >nul
goto loop
