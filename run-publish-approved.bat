@echo off
setlocal
cd /d "%~dp0"
echo [1/4] Updating social summaries...
call npm run pipe -- share --all
if errorlevel 1 exit /b 1
echo [2/4] Running checks...
call npm run pipe -- check --target all
if errorlevel 1 exit /b 1
echo [3/4] Running tests...
call npm test
if errorlevel 1 exit /b 1
echo [4/4] Building and publishing...
call npm run pipe -- publish
exit /b %errorlevel%
