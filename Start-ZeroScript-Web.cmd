@echo off
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Start-ZeroScript-Web.ps1"
if errorlevel 1 pause