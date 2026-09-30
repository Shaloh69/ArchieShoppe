@echo off
rem UniThrift API launcher. Registered as the UniThriftAPI scheduled task (SYSTEM, at startup).
rem
rem The API is restarted 5 s after it exits, so a crash never leaves the site down.
rem "ping" is the delay because "timeout" refuses to run without a console, which is the
rem situation under SYSTEM. Full node path because a service account's PATH is not a given.
rem Migrations run inside the API before it binds its port (server/src/startup.ts), so a
rem listening port means the database is ready.
cd /d E:\UniThrift\repo\server || exit /b 1
:loop
echo [%date% %time%] API starting >> E:\UniThrift\logs\api.log
"C:\Program Files\nodejs\node.exe" dist\index.js >> E:\UniThrift\logs\api.log 2>&1
echo [%date% %time%] API exited with code %errorlevel%; restarting in 5 s >> E:\UniThrift\logs\api.log
ping -n 6 127.0.0.1 >nul
goto loop
