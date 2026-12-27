@echo off
chcp 65001 >nul
cd /d "%~dp0"
title FUEL CHIP MONITOR - Setup

echo ================================================
echo       FUEL CHIP MONITOR - تثبيت النظام
echo ================================================
echo.
where node >nul 2>nul
if errorlevel 1 (
  echo لم يتم العثور على Node.js.
  echo يرجى تثبيت Node.js 20 او احدث من الموقع الرسمي:
  echo https://nodejs.org/
  echo ثم اغلاق هذه النافذة وتشغيل هذا الملف مرة اخرى.
  start https://nodejs.org/
  pause
  exit /b 1
)
for /f "tokens=1 delims=v" %%v in ('node -v') do set NODEVER=%%v
echo اصدار Node.js المثبت:
node -v
 echo.
echo جاري تثبيت مكونات النظام. قد يستغرق ذلك عدة دقائق...
call npm install
if errorlevel 1 (
  echo.
  echo تعذر تثبيت المكونات. تحقق من اتصال الانترنت ثم حاول مرة اخرى.
  pause
  exit /b 1
)
echo.
echo اكتمل تثبيت مكونات النظام.
echo شغل الملف: تشغيل_النظام.bat
pause
