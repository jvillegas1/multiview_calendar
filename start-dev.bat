@echo off
cd /d "%~dp0"

echo === Multiview Calendar - Dev Servers ===
echo.

if not exist node_modules (
  echo Installing dependencies...
  call npm install
  if errorlevel 1 exit /b 1
)

echo Starting API on http://localhost:8080 ...
start "Multiview API" cmd /k "npm run dev:api"

timeout /t 2 /nobreak >nul

echo Starting Vite on http://localhost:5173 ...
start "Multiview Vite" cmd /k "npm run dev"

timeout /t 3 /nobreak >nul

echo.
echo Open in browser: http://localhost:5173
echo Portal (static): serve tools/ folder via Apache or open after build
echo.
echo Close the two terminal windows to stop the servers.
