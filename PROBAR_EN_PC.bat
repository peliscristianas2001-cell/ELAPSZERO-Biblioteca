@echo off
title ELAPSZERO BIBLIOTECA 1.0 - VISTA PREVIA PC
cd /d "%~dp0"
echo ============================================================
echo   ELAPSZERO BIBLIOTECA v1.0 - SERVIDOR LOCAL DE PRUEBA
echo ============================================================
echo.
echo Abriendo en http://127.0.0.1:8788 ...
start "" "http://127.0.0.1:8788"
where python >nul 2>nul
if %errorlevel%==0 (
  python -m http.server 8788 --bind 127.0.0.1 --directory www
  goto :eof
)
where py >nul 2>nul
if %errorlevel%==0 (
  py -m http.server 8788 --bind 127.0.0.1 --directory www
  goto :eof
)
npx --yes serve -l tcp://127.0.0.1:8788 www
