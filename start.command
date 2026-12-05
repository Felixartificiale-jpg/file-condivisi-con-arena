#!/usr/bin/env bash
# --------------------------------------------------------------
#  CER - Ripartizione TIP GSE (macOS / Linux)
#  Doppio clic per avviare l'app in locale (offline).
# --------------------------------------------------------------
set -e
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo
  echo "[ERRORE] Node.js non e' installato."
  echo "         Scaricalo da https://nodejs.org (versione LTS, 18+), installalo,"
  echo "         poi riavvia questo file."
  echo
  read -n 1 -s -r -p "Premi un tasto per chiudere..."
  exit 1
fi

if [ ! -d node_modules ]; then
  echo "Installazione dipendenze (solo la prima volta)..."
  npm install
fi

echo
echo "Avvio del server locale..."
echo "(il database cer.db verra' creato automaticamente in questa cartella)"
echo
echo "Si aprira' il browser all'indirizzo http://localhost:3000"
echo "Per chiudere il programma, chiudi questa finestra o premi Ctrl+C."
echo

open "http://localhost:3000" 2>/dev/null || true
npm run dev
