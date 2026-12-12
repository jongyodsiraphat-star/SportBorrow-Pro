@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo === SportBorrow Pro (โหมดออนไลน์ - เปิดผ่านลิงก์) ===

set /p ADMIN_PASSWORD=ตั้งรหัส Admin (กด Enter = admin123): 
if "%ADMIN_PASSWORD%"=="" set "ADMIN_PASSWORD=admin123"

if not exist node_modules (
  echo [1/4] กำลังติดตั้งแพ็กเกจ...
  call npm.cmd install
  if errorlevel 1 goto fail
)
echo [2/4] กำลัง build หน้าเว็บ...
call npm.cmd run build
if errorlevel 1 goto fail

where cloudflared >nul 2>&1
if not errorlevel 1 goto haveCF
echo [3/4] ยังไม่มี cloudflared กำลังติดตั้งผ่าน winget...
winget install -e --id Cloudflare.cloudflared --accept-source-agreements --accept-package-agreements
where cloudflared >nul 2>&1
if errorlevel 1 (
  echo.
  echo ติดตั้งเสร็จแล้ว แต่ต้อง "ปิดหน้าต่างนี้ แล้วดับเบิลคลิก start_online.bat ใหม่อีกครั้ง"
  echo หรือโหลดเองที่ https://github.com/cloudflare/cloudflared/releases
  pause
  exit /b 1
)
:haveCF

echo [4/4] เริ่มเซิร์ฟเวอร์และสร้างลิงก์...
start "SportBorrow Server" cmd /k "npm.cmd start"
timeout /t 4 >nul
echo.
echo ================================================================
echo  หาลิงก์รูปแบบ https://xxxx.trycloudflare.com ในข้อความด้านล่าง
echo  แล้วส่งเข้ามือถือ/LINE ได้เลย (ลิงก์เปลี่ยนทุกครั้งที่เปิดใหม่)
echo  ปิดหน้าต่างนี้ = ลิงก์หยุดทำงาน
echo ================================================================
echo.
cloudflared tunnel --url http://localhost:3000
pause
exit /b 0

:fail
echo เกิดข้อผิดพลาด
pause
exit /b 1
