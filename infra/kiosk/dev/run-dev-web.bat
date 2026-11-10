@echo off
rem UniThrift DEV Next app on the KIOSK PC (desktop-plnv8vd).   run-dev-web.bat <app> <port>
rem   run-dev-web.bat kiosk 31013      task UniThriftDevKiosk
rem   run-dev-web.bat admin 31012      task UniThriftDevAdmin   (owner 2026-11-10: spread the dev servers; the server PC's
rem                                    free RAM kept falling under its 3 GB floor with someone using it, which stopped the dev admin
rem                                    mid-gate twice on 2026-11-10)
rem Same rules as run-dev-kiosk.bat (which this replaces): separate checkout, 127.0.0.1 only, task priority below normal (inherited),
rem QA mode, the server's dev API over the LAN, V8 heap 2 GB, dev-watchdog.ps1 as the hard limit. The LIVE kiosk is never touched.
set APP=%1
set PORT=%2
set NEXT_PUBLIC_QA_MODE=1
set API_INTERNAL_URL=http://100.122.239.125:31010
set NODE_OPTIONS=--max-old-space-size=2048
set NEXT_TELEMETRY_DISABLED=1
cd /d C:\UniThrift\dev\client\%APP% || exit /b 1
:loop
echo [%date% %time%] dev %APP% starting on 127.0.0.1:%PORT% >> C:\UniThrift\logs\dev-%APP%.log
"C:\Program Files\nodejs\node.exe" node_modules\next\dist\bin\next dev --turbopack --port %PORT% --hostname 127.0.0.1 >> C:\UniThrift\logs\dev-%APP%.log 2>&1
echo [%date% %time%] dev %APP% exited with code %errorlevel%; restarting in 5 s >> C:\UniThrift\logs\dev-%APP%.log
ping -n 6 127.0.0.1 >nul
goto loop
