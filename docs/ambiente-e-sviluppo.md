# Ambiente di sviluppo e passaggio di consegne

## Quale repository aprire

- `mexpe/space-browser` contiene l’applicazione statica TypeScript, Three.js e Vite. Il ramo sperimentale usato dalla preview è `dev/artificial-life`.
- `mexpe/space-browser-preview` contiene il workflow GitHub Pages. La preview compila un commit preciso di `space-browser` e pubblica l’esploratore come pagina iniziale.
- Nell’ambiente Codex Cloud i checkout sono normalmente in `/workspace/space-browser` e `/workspace/space-browser-preview`. È possibile compilare e testare l’applicazione anche con il solo checkout di `space-browser`.

## Avvio e controlli

Dalla radice di `space-browser`, con Node.js 24:

```sh
npm ci
npm run dev -- --port 5173 --strictPort
```

Se la cache npm predefinita non è scrivibile nel cloud, usa `npm ci --cache /workspace/scratch/space-browser-npm-cache`. In un nuovo task avvia di nuovo Vite se il server è spento.

| Percorso | Pagina |
| --- | --- |
| `/` | Simulatore di settore in sviluppo. Esploratore astronomico sulla preview GitHub Pages. |
| `/experimental.html` | Esploratore astronomico, con collegamento a Genesis nel pannello Navigation. |
| `/genesis.html` | Genesis Observatory, con collegamento di ritorno all’esploratore. |

Prima di consegnare una modifica:

```sh
npm run build -- --base=./
npm test
```

Per una prova browser, avvia `npm run preview`, apri `/experimental.html`, segui **Genesis Observatory**, premi **Passo** e verifica che il contatore aumenti di uno. Usa il collegamento di ritorno per controllare anche la navigazione inversa. Se tocchi rendering, camera o input, verifica le interazioni interessate con mouse e touch. Per cambiamenti prestazionali misura i tempi dei frame indicando browser, dispositivo, profilo grafico e scenario.

## Come gestire le modifiche con ChatGPT o Codex

1. Apri un task collegato al repository e al ramo da modificare. Per cambiare la pubblicazione, includi anche `space-browser-preview`.
2. Indica pagina, comportamento atteso e, per un difetto, i passaggi per riprodurlo. Chiedi di leggere `AGENTS.md` e questa guida.
3. Prima delle modifiche, controlla il ramo, il commit e lo stato Git. Preserva le modifiche utente già presenti.
4. Chiudi ogni intervento con un riepilogo di comportamento, file interessati, verifiche e passaggi ancora aperti. Per riprendere da un’altra sessione, usa un ramo o commit disponibile al nuovo task. Le modifiche locali e i processi attivi del task corrente potrebbero non essere disponibili lì.
5. Quando il commit dell’applicazione è disponibile su GitHub, aggiorna il riferimento nel workflow della preview seguendo il README di `space-browser-preview`.

## Modifiche di questo intervento

- Aggiunta la navigazione in entrambe le direzioni fra esploratore e Genesis con URL relativi, compatibili con il percorso di progetto di GitHub Pages.
- Fissato il commit sorgente della preview e registrato il commit effettivo nel riepilogo di Actions. Il riferimento iniziale punta al commit già disponibile `0be246d`. Per pubblicare i nuovi link servirà il commit che contiene queste modifiche.
- Esclusa dalla preview la copia generata di `data/jordaan.json` dopo i test. La fixture di origine e i controlli geografici restano nel repository.

Verifica dell’intervento: Chromium headless ha aperto la build sotto il prefisso `/space-browser-preview/`, seguito i due collegamenti e verificato il passaggio da `Ciclo 0` a `Ciclo 1`. Il server locale ha restituito 404 per la fixture esclusa. Le prestazioni su dispositivi fisici restano da misurare.

## Verifiche di Genesis

La sezione **Esperimenti di popolazione** in [GENESIS.md](../GENESIS.md) descrive il comando, il significato delle metriche e i risultati di riferimento. Per verificare l'interfaccia, apri **Popolazione e genealogia**, premi **Passo** e controlla che appaia l'ultima azione del fondatore. Premi **Reset** per verificare il ritorno allo stato iniziale. Quando la simulazione produce discendenti, il selettore permette di leggere le loro decisioni senza cambiare l'agente controllato dalla dashboard.

## Riprendere Genesis V1.0

L'Osservatorio 3D permette di scegliere il sistema da osservare quando viene fondata una colonia. La simulazione nel browser è sequenziale. Per eseguire il modello con un worker per sistema in Node.js 24, usa `node scripts/genesis-distributed.mjs 50000 abundant`. Usa `node scripts/check-genesis-distributed.mjs` per confrontare stati e genealogia con l'esecuzione sequenziale. Le regole, le prove di carico e i limiti del modello sono in [GENESIS.md](../GENESIS.md).
