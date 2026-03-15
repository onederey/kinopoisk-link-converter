@echo off
setlocal enabledelayedexpansion

echo ============================================
echo Kinopoisk Link Converter - Build Script
echo ============================================
echo.

REM Check for Node.js
where node >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Node.js not found. Install Node.js and try again.
    pause
    exit /b 1
)

echo [1/3] Installing dependencies...
call npm install
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Failed to install dependencies.
    pause
    exit /b 1
)
echo.

echo [2/3] Building plugin...
call npm run build
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Failed to build plugin.
    pause
    exit /b 1
)
echo.

echo [3/3] Copying files to kinopoisk-link-converter folder...
if exist kinopoisk-link-converter (
    rmdir /s /q kinopoisk-link-converter
)
mkdir kinopoisk-link-converter

copy manifest.json kinopoisk-link-converter\ >nul
copy main.js kinopoisk-link-converter\ >nul
copy styles.css kinopoisk-link-converter\ >nul

if exist VERSION (
    copy VERSION kinopoisk-link-converter\ >nul
)

echo.
echo ============================================
echo Build completed successfully!
echo ============================================
echo.
echo Files ready in: kinopoisk-link-converter
echo.
echo To install:
echo 1. Copy kinopoisk-link-converter folder to:
echo    ^<your_vault^>/.obsidian/plugins/
echo.
echo 2. Enable plugin in Obsidian:
echo    Settings ^> Community plugins
echo.
echo ============================================
pause
