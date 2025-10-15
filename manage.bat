@echo off
REM 🎯 Reservas IoT - Gestión para Windows
REM Script de compatibilidad para Windows que llama al script bash

setlocal enabledelayedexpansion

REM Verificar si Git Bash está disponible
where bash >nul 2>&1
if %errorlevel% neq 0 (
    echo.
    echo ❌ Git Bash no encontrado
    echo.
    echo 📋 Para usar este script en Windows necesitas:
    echo   1. Git Bash ^(recomendado^): https://git-scm.com/download/win
    echo   2. WSL ^(Windows Subsystem for Linux^)
    echo   3. PowerShell con funciones Unix
    echo.
    echo 💡 Después de instalar Git Bash, ejecuta:
    echo    bash manage.sh
    echo.
    pause
    exit /b 1
)

REM Ejecutar el script bash
if "%~1"=="" (
    REM Modo interactivo
    bash manage.sh
) else (
    REM Modo con argumentos
    bash manage.sh %*
)