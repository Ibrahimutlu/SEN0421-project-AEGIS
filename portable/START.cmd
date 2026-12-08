@echo off
setlocal
cd /d "%~dp0app"
"..\runtime\node.exe" --import tsx "..\tools\launcher.mjs" %*
if errorlevel 1 pause
