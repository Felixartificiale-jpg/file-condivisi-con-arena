@echo off
REM =================================================================
REM CER - Ripartizione TIP GSE (Windows)
REM Se Windows apre questo file con Node/editor invece del Prompt comandi,
REM questo script si auto-riavvia dentro cmd.exe.
REM =================================================================

REM Se siamo stati invocati fuori da cmd, ci rilanciamo dentro cmd.exe.
if /i "%~dp0"=="" (
  echo Apro il Prompt dei comandi...
  start cmd /k ""%~f0""
  exit /b
)

chcp 65001 >nul
title CER - Ripartizione TIP GSE
cd /d "%~dp0"

echo.
echo ==============================================
echo   CER - Ripartizione TIP GSE
echo ==============================================
echo.

REM Verifica Node.js
where node >nul 2>nul
if errorlevel 1 (
  echo [ERRORE] Node.js non e' installato.
  echo.
  echo   1) Scaricalo da https://nodejs.org (LTS, es. 20.x o 22.x)
  echo   2) Installalo con le opzioni predefinite
  echo   3) Riavvia questo file
  echo.
  pause
  exit /b 1
)

echo 1/3  Controllo dipendenze...
if not exist node_modules (
  echo      (primo avvio: installo i pacchetti, puo' durare qualche minuto)
  call npm install
  if errorlevel 1 (
    echo.
    echo [ERRORE] Installazione fallita.
    pause
    exit /b 1
  )
)

echo 2/3  Avvio del server locale...
echo      (il database cer.db viene creato automaticamente)
echo.
echo 3/3  Apro il browser su http://localhost:3000
echo.
echo Lascia questa finestra APERTA mentre usi il programma.
echo Per chiudere: premi Ctrl+C oppure chiudi questa finestra.
echo.

start "" "http://localhost:3000"

call npm run dev
echo.
pause
