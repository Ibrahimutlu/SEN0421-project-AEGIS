@echo off
setlocal
cd /d "%~dp0"
"runtime\node.exe" "tools\run-checks.mjs"
if errorlevel 1 goto failed
echo.
echo Automated verification passed. Results are in logs.
pause
exit /b 0
:failed
echo Verification failed. Preserve the logs before retrying.
pause
exit /b 1
