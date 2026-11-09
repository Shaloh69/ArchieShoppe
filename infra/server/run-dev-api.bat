@echo off
rem UniThrift DEV API launcher. Registered as the UniThriftDevApi scheduled task (SYSTEM, no trigger:
rem started on demand by qa/scripts/dev-server.ts). Owner 2026-11-09: docs/decisions/dev-servers-on-server.md.
rem
rem Runs from the DEV checkout E:\UniThrift\dev (never the live E:\UniThrift\repo) against the DEV
rem MySQL on 127.0.0.1:31014. Port 31010 and RATE_LIMIT_DISABLED come from server\.env there.
rem ts-node-dev respawns on every synced edit; this loop only covers a crash of ts-node-dev itself.
cd /d E:\UniThrift\dev\server || exit /b 1
:loop
echo [%date% %time%] dev API starting >> E:\UniThrift\logs\dev-api.log
"C:\Program Files\nodejs\node.exe" node_modules\ts-node-dev\lib\bin.js --respawn --transpile-only --exit-child src/index.ts >> E:\UniThrift\logs\dev-api.log 2>&1
echo [%date% %time%] dev API exited with code %errorlevel%; restarting in 5 s >> E:\UniThrift\logs\dev-api.log
ping -n 6 127.0.0.1 >nul
goto loop
