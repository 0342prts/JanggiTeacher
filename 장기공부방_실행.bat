@echo off
title AI Janggi Study Room
cd /d "%~dp0"

rem 1) Python launcher (py)
py -3 -c "import sys" >nul 2>nul
if %errorlevel%==0 (
  py -3 serve.py
  goto :end
)
rem 2) python on PATH (skip the Microsoft Store stub)
python -c "import sys" >nul 2>nul
if %errorlevel%==0 (
  python serve.py
  goto :end
)
rem 3) Anaconda / Miniconda / python.org default locations
for %%P in ("%USERPROFILE%\anaconda3\python.exe" "%USERPROFILE%\miniconda3\python.exe" "%LOCALAPPDATA%\anaconda3\python.exe" "%PROGRAMDATA%\anaconda3\python.exe") do (
  if exist %%P (
    %%P serve.py
    goto :end
  )
)
for /d %%D in ("%LOCALAPPDATA%\Programs\Python\Python3*") do (
  if exist "%%D\python.exe" (
    "%%D\python.exe" serve.py
    goto :end
  )
)
rem 4) No Python: PowerShell fallback server
echo Python not found - starting the PowerShell server instead...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1"

:end
