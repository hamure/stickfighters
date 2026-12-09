@echo off
rem Drag the new game HTML (스틱파이터즈.html) onto this file. Double-click = rebuild from the game folder.
chcp 65001 >nul
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0update.ps1" "%~1"
echo.
pause
