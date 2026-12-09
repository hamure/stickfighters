@echo off
rem Drag a new original game HTML onto this file (or double-click to pick one).
chcp 65001 >nul
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0update.ps1" "%~1"
echo.
pause
