# Istruzioni rapide (Windows)

1. **Installa Node.js** (solo la prima volta):
   - Vai su https://nodejs.org
   - Scarica la versione **LTS** (es. 20.x o 22.x)
   - Installala con le opzioni predefinite
   - Riavvia il PC (o chiudi/riapri la cartella)

2. **Avvia il programma (solo un doppio clic):**
   - Apri la cartella del progetto
   - **Fai doppio clic su `start.bat`** (Windows)
     - Su macOS/Linux: apri il terminale, entra nella cartella, dai `chmod +x start.command` una volta sola, poi fai doppio clic su `start.command`.
   - Si aprirà una finestra nera (lasciala aperta!) e dopo qualche secondo si aprirà automaticamente il browser su `http://localhost:3000`.

3. **Primo avvio:**
   - Ti verrà chiesto di creare una **password** (es. la password dell'associazione).
   - Inserisci i soci, poi crea la ripartizione.

## Dov'è il database?
I dati sono salvati in un file **`cer.db`** che si crea automaticamente nella
stessa cartella al primo avvio. Puoi copiarlo (a programma chiuso) per fare
un backup "grezzo" su chiavetta, oppure usare la funzione **Scarica backup**
nella scheda *Impostazioni*.

## Come chiudere il programma
Chiudi la finestra nera del terminale, oppure premi `Ctrl+C`.

## Come riaprirlo
Doppio clic di nuovo su `start.bat`. I soci e le ripartizioni già inseriti
rimarranno salvati nel file `cer.db`.
