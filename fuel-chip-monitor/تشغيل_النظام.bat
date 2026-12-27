@echo off
chcp 65001 >nul
cd /d "%~dp0"
title FUEL CHIP MONITOR
where node >nul 2>nul
if errorlevel 1 (
  echo يرجى تثبيت Node.js 20 او احدث اولا.
  start https://nodejs.org/
  pause
  exit /b 1
)
if not exist node_modules (
  echo لم يتم تثبيت المكونات بعد. شغل تثبيت_التشغيل.bat اولا.
  pause
  exit /b 1
)
if not exist .next (
  echo جاري تجهيز نسخة التشغيل اول مرة...
  call npm run build
  if errorlevel 1 (pause & exit /b 1)
)
start "FUEL CHIP MONITOR" cmd /c "npm run start"
timeout /t 5 /nobreak >nul
start http://127.0.0.1:3000
