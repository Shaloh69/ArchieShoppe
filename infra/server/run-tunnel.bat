@echo off
rem UniThrift Cloudflare quick tunnel.   run-tunnel.bat <name> <port>
rem   run-tunnel.bat shop  31000
rem   run-tunnel.bat admin 31002
rem
rem A quick tunnel needs no account, login or DNS, and hands out ONE random *.trycloudflare.com
rem hostname per process. The hostname CHANGES whenever this process restarts, which is why
rem nothing in the apps depends on it (they use relative URLs behind a same-origin proxy) and why
rem public-urls.ps1 reads the current one out of the log instead of anyone writing it down.
rem Same flags the sibling projects on this machine already use, on purpose.
set NAME=%1
set PORT=%2
:loop
echo [%date% %time%] tunnel %NAME% starting -> 127.0.0.1:%PORT% >> E:\UniThrift\logs\tunnel-%NAME%.log
"C:\Program Files (x86)\cloudflared\cloudflared.exe" tunnel --no-autoupdate --url http://127.0.0.1:%PORT% >> E:\UniThrift\logs\tunnel-%NAME%.log 2>&1
echo [%date% %time%] tunnel %NAME% exited with code %errorlevel%; restarting in 10 s >> E:\UniThrift\logs\tunnel-%NAME%.log
ping -n 11 127.0.0.1 >nul
goto loop
