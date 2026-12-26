@echo off
setlocal
cd /d "%~dp0"
set "PY_EXE=%~dp0.venv\Scripts\python.exe"
if not exist "%PY_EXE%" (
  echo [ERROR] Python venv not found: %PY_EXE%
  exit /b 1
)
"%PY_EXE%" -u "%~dp0scripts\run_upload_wrapper.py" %*
exit /b %errorlevel%
