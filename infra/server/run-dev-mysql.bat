@echo off
rem UniThrift DEV MySQL launcher. Registered as the UniThriftDevMysql scheduled task (SYSTEM, on demand).
rem Owner 2026-11-09: docs/decisions/dev-servers-on-server.md.
rem
rem Starts the container unithrift-mysql-dev (0.0.0.0:31014, its own volume unithrift-mysql-dev-data),
rem created once by init-dev-mysql.ps1. Never the live unithrift-mysql (31005).
rem The container is created with --restart no, so it does not come back by itself after a reboot.
rem Stop it with `docker stop unithrift-mysql-dev` (the exact container name, the same safety as a task
rem name: never a search across processes). Stopping this task alone does not stop the container.
echo [%date% %time%] dev mysql start >> E:\UniThrift\logs\dev-mysql.log
"C:\Program Files\Docker\Docker\resources\bin\docker.exe" start unithrift-mysql-dev >> E:\UniThrift\logs\dev-mysql.log 2>&1
echo [%date% %time%] docker start exited with code %errorlevel% >> E:\UniThrift\logs\dev-mysql.log
