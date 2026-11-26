@echo off
chcp 65001 >nul
title QAutoSubtitle - Khoi dong ung dung
cd /d "%~dp0"

echo ==========================================
echo   QAutoSubtitle - Dang kiem tra moi truong
echo ==========================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo May chua co Node.js. Dang chay trinh cai dat tu dong...
    echo.
    powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0setup-windows.ps1"
    exit /b %errorlevel%
)

if not exist "node_modules" (
    echo [1/2] Lan dau chay: Dang cai dat thu vien ^(can co mang^)...
    call npm install
    if %errorlevel% neq 0 (
        echo.
        echo [LOI] Cai dat that bai. Kiem tra ket noi mang va thu lai.
        pause
        exit /b 1
    )
    echo.
)

echo [2/2] Dang khoi dong QAutoSubtitle...
echo Trinh duyet se tu dong mo. Khong tat cua so nay khi dang su dung.
echo.
call npm run dev -- --open
if %errorlevel% neq 0 (
    echo.
    echo [LOI] Khong the khoi dong may chu.
    pause
    exit /b 1
)
