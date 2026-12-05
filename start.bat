@echo off
REM --------------------------------------------------------------
REM  CER - Ripartizione TIP GSE (Windows)
REM  Doppio clic per avviare l'app in locale (offline).
REM --------------------------------------------------------------
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo [ERRORE] Node.js non e' installato.
  echo         Scaricalo da https://nodejs.org (versione LTS, 18+), installalo,
  echo         poi riavvia questo file.
  echo.
  pause
  exit /b 1
)

if not exist node_modules (
  echo Installazione dipendenze (solo la prima volta)...
  call npm install
  if errorlevel 1 (
    echo Errore durante npm install.
    pause
    exit /b 1
  )
)

echo.
echo Avvio del server locale...
echo (il database cer.db verra' creato automaticamente in questa cartella)
echo.
echo Una volta pronto si aprira' il browser all'indirizzo http://localhost:3000
echo Per chiudere il programma, chiudi questa finestra o premi Ctrl+C.
echo.

start "" http://localhost:3000
call npm run dev
endlocal
