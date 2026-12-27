@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist data (
  echo لا توجد قاعدة بيانات بعد. شغل النظام واستورد ملفا اولا.
  pause
  exit /b 0
)
for /f %%i in ('powershell -NoProfile -Command "Get-Date -Format yyyyMMdd_HHmmss"') do set STAMP=%%i
if not exist backups mkdir backups
powershell -NoProfile -Command "Compress-Archive -Path 'data\*' -DestinationPath ('backups\FUEL_CHIP_BACKUP_%STAMP%.zip') -Force"
echo.
echo تم انشاء النسخة الاحتياطية داخل مجلد backups.
pause
