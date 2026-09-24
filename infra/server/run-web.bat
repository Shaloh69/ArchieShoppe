@echo off
rem UniThrift Next.js app launcher.   run-web.bat <app> <port> <host>
rem   run-web.bat shop  31000 127.0.0.1     public: reached ONLY through its cloudflared tunnel
rem   run-web.bat admin 31002 127.0.0.1     public: same
rem   run-web.bat kiosk 31003 0.0.0.0       reached over Tailscale by the kiosk PC's browser
rem
rem Shop and admin bind to loopback so they are not reachable from the LAN at all. The kiosk binds
rem wider because the kiosk PC reaches it by the server's Tailscale IP (a stable address; the
rem tunnel hostname is not), and the firewall rule in firewall.ps1 restricts who may connect.
rem Restarts 5 s after an exit. next is run through node directly: npx would add a wrapper
rem process whose exit code and stdout the loop below cannot see.
set APP=%1
set PORT=%2
set HOSTADDR=%3
cd /d D:\UniThrift\repo\client\%APP% || exit /b 1
:loop
echo [%date% %time%] %APP% starting on %HOSTADDR%:%PORT% >> D:\UniThrift\logs\%APP%.log
"C:\Program Files\nodejs\node.exe" node_modules\next\dist\bin\next start --port %PORT% --hostname %HOSTADDR% >> D:\UniThrift\logs\%APP%.log 2>&1
echo [%date% %time%] %APP% exited with code %errorlevel%; restarting in 5 s >> D:\UniThrift\logs\%APP%.log
ping -n 6 127.0.0.1 >nul
goto loop
