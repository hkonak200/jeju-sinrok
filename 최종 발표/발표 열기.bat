@echo off
rem Double-click to open the slides with the slide-3 auto demo working.
rem Keep the small minimized server window open until the talk is over.
set "ROOT=%~dp0.."
start "Sinrok slides server - keep open" /min powershell -NoProfile -ExecutionPolicy Bypass -File "%ROOT%\tools\ai-test-server.ps1" -Root "%ROOT%" -Port 8791
timeout /t 4 /nobreak >nul
start "" "http://127.0.0.1:8791/%%EC%%B5%%9C%%EC%%A2%%85%%20%%EB%%B0%%9C%%ED%%91%%9C/index.html#1"
