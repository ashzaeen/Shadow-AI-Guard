@echo off
rem Shadow AI Guard: double-click to install and start. Needs Node.js 22.13 or newer.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is required. Opening the download page...
  start https://nodejs.org/en/download
  echo Install Node.js, then double-click Setup.cmd again.
  pause
  exit /b 1
)
node scripts\setup.mjs %*
echo.
pause
