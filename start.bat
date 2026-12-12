@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo === SportBorrow Pro ===
if not exist node_modules (
  echo [1/3] กำลังติดตั้งแพ็กเกจ ครั้งแรกใช้เวลาประมาณ 1-3 นาที...
  call npm.cmd install
  if errorlevel 1 ( echo ติดตั้งไม่สำเร็จ & pause & exit /b 1 )
)
echo [2/3] กำลัง build หน้าเว็บ...
call npm.cmd run build
if errorlevel 1 ( echo build ไม่สำเร็จ & pause & exit /b 1 )

rem เปิดพอร์ต 3000 ใน Windows Firewall (ต้องรันแบบ Administrator ถึงจะสำเร็จ ถ้าไม่สำเร็จจะข้ามไป)
netsh advfirewall firewall show rule name="SportBorrow Pro" >nul 2>&1
if errorlevel 1 netsh advfirewall firewall add rule name="SportBorrow Pro" dir=in action=allow protocol=TCP localport=3000 >nul 2>&1

set "LANIP="
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4"') do set "LANIP=%%a"
set "LANIP=%LANIP: =%"

echo [3/3] เปิดระบบ
echo    บนคอมพิวเตอร์ : http://localhost:3000
if defined LANIP echo    บนมือถือ      : http://%LANIP%:3000   (ต้องต่อ Wi-Fi เดียวกัน)
echo    รหัส Admin    : admin123
start "" http://localhost:3000
call npm.cmd start
pause
