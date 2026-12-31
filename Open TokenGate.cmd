@echo off
setlocal
cd /d "%~dp0"
set "MOCK_MODE=true"
set "URL=http://127.0.0.1:3111/dashboard"
curl.exe -fsS --max-time 4 -o NUL "%URL%" 2>nul && goto ready
if not exist ".next\BUILD_ID" (
  call npm.cmd run build
  if errorlevel 1 goto failed
)
start "TokenGate local preview" /min node.exe node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3111
for /L %%i in (1,1,20) do (
  timeout /t 1 /nobreak >nul
  curl.exe -fsS --max-time 3 -o NUL "%URL%" 2>nul && goto ready
)
:failed
echo Could not open TokenGate. Check the server window and port 3111.
pause
exit /b 1
:ready
start "" "%URL%"
