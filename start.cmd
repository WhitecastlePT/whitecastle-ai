@echo off
setlocal EnableExtensions DisableDelayedExpansion
set "errorlevel="
for %%I in (node.exe) do set "runtime=%%~$PATH:I"
if not defined runtime goto missing
if /i "%runtime%"=="%CD%\node.exe" goto missing
if /i "%runtime%"=="%~dp0node.exe" goto missing
if not "%runtime:~1,2%"==":\" goto missing
"%runtime%" -e "process.exit(/^v[0-9]+[.][0-9]+[.][0-9]+$/.test(process.version) && parseInt(process.versions.node,10) >= 22 ? 0 : 1)" >nul 2>nul
if not "%errorlevel%"=="0" goto missing
"%runtime%" "%~dp0cli.js"
exit /b %errorlevel%

:missing
echo WCAI needs a working Node.js 22+ on PATH. No setup started. 1>&2
echo Get Node.js for Windows with npm from https://nodejs.org/en/download 1>&2
echo Open a new terminal, check node --version and retry .\start.cmd 1>&2
exit /b 1
