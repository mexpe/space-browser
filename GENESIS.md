# Genesis 0.2
Independent browser lab. Twelve finite sites with known distances, initially unknown ore except site zero. Survey reveals deterministic deposits at execution, not during planning; the planner models survey as knowledge acquisition and replans after observation. Threat toggle is global, with local remembered risk; sites at risk >= 0.8 are avoided. Fuel reserve protects return trips. Idle caches unchanged state to avoid repeated searches. Bounded GOAP (400 pops per goal), 100 log entries. No backend, worker, autonomous pirates, reproduction or astronomical integration yet. Finite environment can still be exhausted. No measured scalability claims.

## 0.3 modular evolution
Tank, cargo, miner and engine upgrades affect fuel capacity, hold, extraction and travel fuel cost. Hull expansion unlocks module tiers up to S5. Credits pay for upgrades, with a reserve of four credits. Finite ore, fixed-price bootstrap market and global manual threat remain; station sales are permitted during threat. Station transformation, material production, reproduction and adaptive scheduling remain future work. Utility weights and costs are provisional.

## 0.4 industry
Industrial modules unlock from S1, shipyard from S3 with five manufactured parts. Refining consumes two ore and one credit; manufacturing consumes two materials and one credit. Fixed price external market remains. Investment reserves are heuristic. Frontier generates one new finite deposit candidate when accessible sites run out at station, up to 120 total IDs; exhausted sites are pruned from active memory. Warehouse/reactor are prerequisites, not physical storage/energy simulation. Shipyard cannot reproduce yet. No worker or server.

## 0.4.1 tactical planning
Utility goals use restricted GOAP action sets and incremental ore acquisition. Shipyard components are reserved from sales until installation. Budget exhaustion is distinguished from empty search and retried after 100 ticks. Strategic target is displayed; this is a heuristic hierarchy, not a general HTN engine. Drones remain future work.

## 0.4.2 project resources
Derived reservations protect ore, materials and parts at sale execution, including simulated GOAP actions. Fixed-price external purchases cost 6/18/45 credits respectively; procurement goals currently serve the shipyard only. Cash reserve is a planning target, not a hard lock on operating expenses. Project production gets priority over routine revenue; selected state changes invalidate pending plans. Planner reports cumulative expanded nodes and elapsed planning milliseconds. External market supply is unlimited in this prototype.

## 0.5 fleet prototype
Scheduled subordinate scout, miner and merchant roles share the parent inventory and deposits. One unit per role, costs 300/300/400 credits, heuristic construction thresholds. Scout extends frontier to 4096; miner extracts five units and delivers on a later event when parent is docked; merchant sells five ore at base price. No independent GOAP, fuel accounting, travel geometry or market purchases for drones yet. Global danger pauses fleet. Planner telemetry accumulation corrected.

## 0.6 organizational prototype
Fleet review every 100 ticks when docked; heuristic capacity demand, 12-unit cap, 500-credit construction buffer, miner upgrades up to level 3. Mining assignments are exclusive among traveling drones, distance determines trip delay, extraction happens on arrival, delivery when docked. Operating costs abstract fuel and maintenance; scout and merchant operations remain simplified. Revenue counts direct merchant sales only, not indirect mining value. No independent drone GOAP. Profit optimization and retirement remain future work.

## 0.7 station prototype
S5 may convert permanently to S6 with shipyard, 25k credits, two miners, one scout and 1000 delivered ore. Conversion costs 15k, preserves identity and fleet, disables travel and ship upgrades, adds 80 cargo capacity. Station infrastructure review every 200 ticks: storage, industry, trade and shipyard modules based on demand, with 10k cash buffer. Scheduled batch refining, manufacturing and sales coexist with tactical actions. Fleet cap 18–24 depending on shipyard infrastructure. Specialization reflects installed modules; military/science and independent offspring not implemented. Thresholds provisional.

## 0.7.1 modular foundation
Separate state types, primordial state factory and module/action catalog from the existing decision engine. Capability reporting is derived from state. Refining/manufacturing actions are registered only when installed; stationary entities omit travel actions. Existing progression rules and fleet/station scheduling remain for compatibility. No population, module removal or energy budget yet.

## 0.7.2
Adaptive replanning cadence: 1/2/4/12 ticks by hull class; threat changes, structural conversion and new survey signals wake the scheduler. Existing plans execute without cadence delay. Fleet and station operations retain their schedules. Telemetry counts new decision rounds and skipped ticks. Learning is not yet implemented.

## 0.7.3
Bounded individual learning: 32 goal profiles, 64 sampled episodes, exponentially smoothed action rewards, preference adjustment ±12 every 100 ticks, inactivity decay, deterministic 5% eligible exploration. Rewards are heuristic action outcomes, not full strategy profit. Observatory learning tab and JSON diagnostics. No forced evolution boost.

## 0.7.4
Learned exact GOAP sequences (2–8 actions), five completed observations, 16 skills and 32 candidates. Replay checks current action availability, goal satisfaction and inventory-valued economic delta. No speculative state mutation. Rewards now use cash plus inventory value for ordinary actions. Exact site IDs are retained; no generalized skills yet. Observatory skill library.

## 0.7.5
Travel IDs abstracted into a site parameter in learned sequences. Replay binds up to four known productive safe sites, nearest first, and validates all actions and the goal. Generalization and validation counters exposed. Other parameter types and skill composition remain future work.

## Esperimenti di popolazione

Dalla radice del repository, con Node.js 24:

```sh
node scripts/genesis-scenarios.mjs 50000 > genesis-results.jsonl
```

Per una prova rapida usa 10.000 cicli (il valore predefinito) e salva il risultato fuori dal checkout se non serve conservarlo. Il comando produce sei righe JSON, una per combinazione di risorse e apprendimento. Ogni prova parte dal fondatore primordiale. I profili moltiplicano la resa normale per tre, la dividono per tre oppure concentrano le risorse nei primi quattro siti di ciascun gruppo di 24 identificativi. L'opzione di controllo disattiva sia l'apprendimento delle preferenze sia apprendimento e riuso delle abilità GOAP, anche per i discendenti. L'osservatorio continua a usare le regole standard.

`firstBirth` indica il primo figlio e `secondGeneration` il primo nipote del fondatore. Un valore nullo indica che l'evento non è avvenuto entro il limite della prova. Un episodio di inattività richiede 100 cicli consecutivi con obiettivo `Idle`; la misura riguarda il pianificatore tattico e non equivale a morte o assenza di attività della flotta. Per confrontare il costo del planner usa `expandedNodes` e `planningCalls`. `planningMs` varia con il carico della macchina. Il confronto misura le due funzioni di apprendimento insieme.

### Risultato di riferimento a 50.000 cicli

| Risorse | Apprendimento | Prima nascita | Primo nipote | Individui finali | Nodi GOAP |
| --- | --- | ---: | ---: | ---: | ---: |
| Abbondanti | Attivo | 10.601 | 22.606 | 16 | 79.297 |
| Abbondanti | Disattivato | 9.001 | 21.002 | 16 | 128.380 |
| Scarse | Attivo | 12.001 | — | 2 | 11.373 |
| Scarse | Disattivato | 11.401 | — | 3 | 28.101 |
| Concentrate | Attivo | 11.201 | — | 7 | 23.223 |
| Concentrate | Disattivato | 12.001 | — | 6 | 32.864 |

Tutti gli individui risultavano inattivi da almeno 100 cicli alla fine di queste sei prove. Nei due scenari abbondanti il minerale conosciuto residuo era zero. Negli altri profili ne rimaneva almeno una parte nel registro condiviso. Prima di ritoccare costi o riproduzione, confrontare il minerale noto a ogni agente con la sua raggiungibilità effettiva, il carburante e il motivo di attesa.

In **Popolazione e genealogia**, seleziona un individuo per vedere parentela, obiettivo, ultima azione tattica riuscita, prossimo passo e motivo di attesa. La selezione riguarda il riquadro di ispezione. I comandi della simulazione e i pannelli del fondatore mantengono il comportamento precedente. Quando cambiano le regole del modello, ripeti entrambi i modi su tutti i profili e annota orizzonte e differenze rispetto alla prova di riferimento.

## V0.8.2 — Stabilità della popolazione

[Roadmap evolutiva condivisa](docs/genesis-roadmap.md). I risultati sopra sono il riferimento antecedente al consolidamento.

- Una nave può rientrare alla base quando resta carburante per la tratta di ritorno e il pianificatore non trova un obiettivo prioritario praticabile.
- Un progetto di cantiere può vendere una quantità minima di scorte quando mancano crediti per la lavorazione. La vendita usa materie già disponibili e i prezzi esistenti.
- L’osservatorio distingue il minerale noto all’agente, quello in siti sicuri e quello raggiungibile con la nave, considerando propulsione, carburante, costo di rifornimento e riserva di ritorno. Il valore della nave non misura la portata dei droni. Il runner espone anche `untrackedKnownOre`, la quantità nel registro comune che non compare come giacimento censito nella memoria locale degli agenti.

Se un drone esaurisce un giacimento e uno scout lo rimuove nello stesso ciclo, il registro condiviso riceve comunque l’aggiornamento dell’estrazione. Il test di regressione riproduce l’ordine minerario–esplorativo che lasciava minerale fantasma.

## V0.8.3 — Ciclo vitale

La simulazione standard applica usura strutturale ogni 100 cicli individuali. A partire dall’80% di integrità, un individuo può effettuare manutenzione presso la base quando opera in sicurezza e può sostenere la spesa con i crediti già disponibili, al netto della riserva operativa o di progetto. A integrità zero si interrompe l’attività, il progetto di costruzione viene annullato e la genealogia conserva l’evento. I posti liberati possono essere occupati da altri nati. L’estinzione ferma l’avanzamento dall’osservatorio, che permette di riesaminare i dati o ricominciare.

Ripeti il confronto precedente senza opzioni per verificare la V0.8.2, oppure usa `node scripts/genesis-scenarios.mjs 50000 --lifecycle` per includere il ciclo vitale. Confronta vivi, morti, nascite e nipoti; le morti contano solo le perdite strutturali del modello attuale.

La prossima tappa della [roadmap](docs/genesis-roadmap.md) è la **V0.8.4 — Ereditarietà**. Conservare separatamente il riferimento senza ciclo vitale e quello con ciclo vitale. Verificare che un discendente riceva solo una parte delle caratteristiche, senza condividere memoria mutabile con il genitore.

### Verifica della V0.8.2 e della V0.8.3

Nelle sei corse da 50.000 cicli senza usura, dopo la correzione il registro è arrivato a zero minerale non censito in tutti i profili. Nei quattro casi scarsi o concentrati il valore precedente era fra 329 e 1.077 unità. Con il ciclo vitale attivo, i risultati sono i seguenti.

| Risorse | Apprendimento | Vivi a 50.000 cicli | Morti | Primo nipote |
| --- | --- | ---: | ---: | ---: |
| Abbondanti | Attivo | 16 | 42 | 20.404 |
| Abbondanti | Disattivato | 14 | 51 | 21.807 |
| Scarse | Attivo | 7 | 33 | — |
| Scarse | Disattivato | 6 | 33 | — |
| Concentrate | Attivo | 7 | 34 | — |
| Concentrate | Disattivato | 5 | 32 | — |

Queste sei prove hanno ancora individui vivi al limite temporale. Un test separato con risorse assenti e un fondatore già deteriorato riproduce l’estinzione. Restano da valutare i costi della manutenzione su orizzonti più lunghi e la crescita dell’archivio genealogico nelle simulazioni con molto ricambio.

## V0.8.4 — Ereditarietà

Il discendente riceve una copia indipendente di due tratti, robustezza e propensione all’esplorazione. La robustezza rallenta il deterioramento ma aumenta il costo di manutenzione; la propensione modifica la priorità dell’esplorazione quando è un obiettivo praticabile. Risorse, infrastrutture, stato del planner ed esperienze del genitore non vengono trasferiti.

Fino a quattro preferenze consolidate vengono trasmesse a metà intensità e decadono entro 2.000 cicli. Si possono inoltre trasmettere fino a due competenze portabili, prive di riferimenti a siti specifici e già osservate e riusate con esiti favorevoli. Il discendente registra le proprie osservazioni e rivalida ogni sequenza prima di eseguirla. Le competenze trasmesse devono essere consolidate nuovamente per passare alla generazione successiva.

## V0.8.5 — Mutazione e selezione

A ogni nascita il seed e l’identificativo del discendente determinano l’eventuale variazione. Circa un terzo delle estrazioni propone una singola variazione di un punto, simmetricamente in aumento o in diminuzione. I tratti rimangono nell’intervallo da −3 a +3. L’usura, il costo di manutenzione e le decisioni applicano i tratti. Sopravvivenza e riproduzione seguono le normali regole dell’ambiente, senza un punteggio di selezione.

Per riprodurre le tappe dalla radice del progetto:

```sh
node scripts/genesis-scenarios.mjs 50000 --lifecycle --inheritance
node scripts/genesis-scenarios.mjs 50000 --lifecycle --mutation --seed=17
node scripts/genesis-scenarios.mjs 50000 --lifecycle --mutation --seed=18
```

`--mutation` include l’ereditarietà. Senza queste opzioni il runner mantiene il riferimento delle tappe precedenti. L’osservatorio usa tutte le regole correnti e mostra tratti, preferenze iniziali e numero di competenze trasmesse. Nei risultati JSON, `livingTraits` riporta i tratti degli individui ancora in vita. La prossima tappa della roadmap è la **V0.9.0 — Memoria individuale a lungo termine**.

### Risultati a 50.000 cicli

Ogni seed ha completato le sei combinazioni. Il controllo con sola ereditarietà ha conservato i tratti neutri del fondatore. Nello scenario abbondante con apprendimento attivo, entrambi i seed hanno avuto 16 individui vivi, con otto combinazioni di tratti per il seed 17 e cinque per il seed 18. Nello scenario concentrato senza apprendimento sono rimasti rispettivamente due e sette individui. Queste prove mostrano varietà tra linee e seed. Per stimare se un tratto viene favorito in un dato ambiente occorrono più repliche e un confronto delle frequenze alla nascita, alla riproduzione e alla fine della prova.

## V0.9.0 — Memoria individuale a lungo termine

Ogni agente consolida fino a 64 attività. Per ciascuna conserva il numero di esiti, una media della ricompensa con aggiornamento progressivo e il ciclo dell’ultima osservazione. L’archivio sopravvive al ricambio degli episodi recenti e dei profili a breve termine. Con almeno 20 esiti, può modificare fino a quattro punti il punteggio di un obiettivo già praticabile. Sicurezza e rifornimento restano esclusi. Le memorie sono individuali e non passano ai discendenti.

## V0.9.1 — Composizione autonoma delle competenze

Se la ricerca nella libreria non trova una singola abilità valida, Genesis può provare due competenze consolidate in sequenza prima di eseguire una nuova ricerca GOAP. Verifica ogni azione sulle risorse e capacità del momento, controlla il risultato finale e interrompe la ricerca dopo 12 verifiche di combinazioni complete per obiettivo. La sequenza ha al massimo otto azioni e può consolidarsi con le regole ordinarie. L’Osservatorio mostra il numero di piani composti e le verifiche di combinazione.

Ripeti il confronto precedente aggiungendo `--cognition` per attivare memoria e composizione, oppure ometti il flag per il controllo delle versioni precedenti con lo stesso seed:

```sh
node scripts/genesis-scenarios.mjs 50000 --lifecycle --mutation --seed=17 --cognition
```

La prossima tappa della roadmap è la **V0.9.2 — Pianificazione strategica a lungo termine**.

Nel confronto a 50.000 cicli con seed 17 la composizione ha prodotto nove piani nello scenario abbondante con apprendimento attivo. Negli altri cinque casi non è stata usata. Le regressioni verificano anche una catena di produzione praticabile soltanto combinando due abilità, il rifiuto di azioni vietate e la conservazione delle sequenze originali dopo il riuso.

## V0.9.2–V0.9.5 — Strategia, autovalutazione e adattamento

- **V0.9.2.** Ogni agente può perseguire un traguardo fra riserva operativa, ricognizione, investimento industriale e produzione. Il traguardo dura fino a 180 cicli ed è rivalutato ogni 30. Aumenta la priorità delle azioni tattiche compatibili che il GOAP considera già ammissibili. Una minaccia sospende il piano e il tempo a sua disposizione.
- **V0.9.3.** La valutazione strategica distingue minerale noto e raggiungibile, possibilità di ricognizione con carburante e riserva di ritorno, stiva libera, liquidità e capacità di raffinazione e fabbricazione. La ricognizione progredisce con le osservazioni effettive della nave o della flotta.
- **V0.9.4.** L’agente seleziona un nuovo traguardo dopo aver completato il precedente o quando questo diventa impraticabile. I traguardi rinviati entrano in attesa per 180 cicli prima di essere ricandidati. L’Osservatorio mostra causa, progresso, scadenza e conteggi.
- **V0.9.5.** L’esperienza consolidata corregge il punteggio dei traguardi praticabili. Due agenti con gli stessi mezzi possono quindi preferire un investimento oppure la produzione in base alle esperienze precedenti. Il runner registra quante volte ciascun individuo sceglie ogni strategia.

Per riprodurre le sei prove da 50.000 cicli:

```sh
node scripts/genesis-scenarios.mjs 50000 --lifecycle --mutation --seed=17 --cognition --strategy
```

Ometti `--strategy` per il controllo con le regole della V0.9.1. Nel confronto a seed 17 la strategia ha anticipato la prima nascita da 11.201 a 8.601 cicli nello scenario concentrato con apprendimento, mentre nello scenario scarso con apprendimento l’ha ritardata da 9.401 a 11.201. Nei due casi abbondanti sono comparsi nipoti con entrambe le configurazioni. I risultati mostrano strategie operative diverse, con effetti misti sulla demografia in queste prove.

La prossima tappa della [roadmap](docs/genesis-roadmap.md) è la **V0.10.0 — Percezione degli altri individui**.

## V0.10.0–V0.10.2 — Percezione, comunicazione e scambio

- **V0.10.0.** Ogni 30 cicli, un individuo vivo rileva fino a quattro contatti vicini. La distanza è la differenza tra gli identificativi delle posizioni correnti nell’ambiente astratto. Alla base si usa il sito di origine, nella cintura il sito visitato. Il raggio è di 36 unità astratte; questa misura consente prove locali prima dell’integrazione fisica con Space Browser.
- **V0.10.1.** I contatti possono inviare osservazioni su siti presenti nella mappa locale del destinatario e ancora da verificare. Il messaggio arriva al ciclo successivo se il contatto è ancora possibile. La quantità ricevuta non può superare quella rimasta nel deposito condiviso.
- **V0.10.2.** Un agente con minerale in eccedenza può offrire fino a quattro unità a un contatto con raffineria e domanda. Il prezzo nasce da una proposta locale di 4–5 crediti a unità in base alle scorte. Al momento dello scambio si controllano di nuovo distanza, sicurezza, riserve, stiva e prezzo accettabile. Crediti e minerale passano insieme e un individuo può partecipare a una sola transazione per ciclo. In questa tappa gli scambi locali coesistono con il mercato esterno già presente nel laboratorio.

L’Osservatorio mostra l’ultima scansione e i contatori di messaggi, informazioni ricevute, transazioni e quantità scambiate. Per riprodurre le sei prove da 50.000 cicli:

```sh
node scripts/genesis-scenarios.mjs 50000 --lifecycle --mutation --seed=17 --cognition --strategy --society
```

Ometti `--society` per il confronto con la V0.9.5. Nel profilo abbondante con apprendimento si sono concluse **1.430 transazioni**, che hanno trasferito **4.397 minerali**; nell’analogo profilo senza apprendimento, **2.043 transazioni** e **6.500 minerali**. Negli altri quattro casi non sono stati emessi messaggi. La regressione con agenti vicini e lontani verifica raggio di contatto, ricezione differita, conservazione delle risorse e annullamento quando un partecipante entra in pericolo.

La prossima tappa della [roadmap](docs/genesis-roadmap.md) è la **V0.10.3 — Cooperazione e competizione**.

## V0.10.3–V0.10.4 — Cooperazione, competizione e specializzazione

- **V0.10.3.** Gli scambi riusciti e le osservazioni condivise alimentano relazioni locali. Se più acquirenti qualificati competono, vince chi può fare l’offerta unitaria più alta e paga il maggior valore tra la richiesta del venditore e la seconda offerta. A parità di offerta, gli scambi riusciti e le osservazioni reciproche favoriscono il contatto già collaudato. Le relazioni inattive vengono rimosse dopo 600 cicli.
- **V0.10.4.** Ogni 300 cicli Genesis rileva un’attività prevalente dalle forniture concluse, dagli acquisti industriali e dalle osservazioni trasmesse. Conta solo un’attività chiaramente prevalente. La specializzazione dà priorità alle azioni tattiche praticabili del profilo e decade se l’attività non prosegue. L’Osservatorio mostra il profilo attuale, gli scambi contesi e le interazioni ripetute o reciproche. Il runner registra anche il picco di specialisti simultanei.

Per riprodurre le sei prove da 50.000 cicli:

```sh
node scripts/genesis-scenarios.mjs 50000 --lifecycle --mutation --seed=17 --cognition --strategy --cooperation
```

Sostituisci `--cooperation` con `--society` per il confronto con la V0.10.2. I contatori delle offerte contese riguardano le proposte emesse, comprese quelle che decadono prima della consegna. L’attività di acquisto industriale è misurata dalle transazioni concluse, quindi il relativo profilo indica approvvigionamento e non quantità effettivamente raffinate.

La prossima tappa della [roadmap](docs/genesis-roadmap.md) è la **V0.10.5 — Organizzazioni autonome**.

Con seed 17, nello scenario abbondante sono state emesse 840 proposte contese con apprendimento e 1.577 senza. Il picco è stato rispettivamente di 8 e 14 specialisti simultanei. Negli altri quattro casi i contatori sono rimasti a zero. Il test controllato verifica un’offerta vincente con prezzo determinato dal secondo acquirente, il vantaggio del partner precedente a parità di condizioni e il ritorno allo stato senza specializzazione dopo una finestra di inattività.

## V0.10.5–V0.10.7 — Organizzazioni, mercato locale e cultura

- **V0.10.5.** Un legame diventa stabile dopo almeno tre scambi riusciti oppure due osservazioni ricevute per direzione. La rete di legami fra almeno tre individui costituisce un’organizzazione. La continuità del gruppo si conserva quando almeno due membri rimangono insieme. I gruppi si sciolgono se la rete si riduce sotto la soglia. La stessa appartenenza aumenta la priorità dei partner vicini a parità di offerta.
- **V0.10.6.** Il mercato locale movimenta anche materiali e componenti. La domanda dipende da fabbrica, cantieri, scorte e liquidità; la disponibilità in vendita tiene conto delle riserve di progetto. I prezzi rimangono in intervalli configurati e si formano tramite le offerte locali. Le transazioni aggiornano simultaneamente merce e crediti. Il mercato esterno rimane parte del laboratorio.
- **V0.10.7.** Un agente può insegnare a un membro vicino del proprio gruppo un’abilità portabile già consolidata e riusata. Il ricevente ottiene una sequenza indipendente dalle statistiche del docente e deve rivalidarla al momento dell’uso. Può trasmetterla a sua volta dopo aver accumulato la propria esperienza. L’insegnamento dipende dall’apprendimento attivo, dalla capacità disponibile e dalla permanenza nel gruppo.

```sh
node scripts/genesis-scenarios.mjs 50000 --lifecycle --mutation --seed=17 --cognition --strategy --culture
```

Per confronti incrementali, usa `--organizations` per i gruppi, `--economy` per gruppi e mercato esteso, `--cooperation` per la V0.10.4. Nelle sei corse a 50.000 cicli, lo scenario abbondante con apprendimento ha formato e dissolto sei gruppi, scambiato 514 materiali e due componenti e trasmesso 15 competenze. Senza apprendimento si sono formati e dissolti dieci gruppi, con 438 materiali e due componenti scambiati e zero competenze trasmesse. I quattro casi scarsi o concentrati non hanno prodotto gruppi con questo seed.

La prossima tappa della [roadmap](docs/genesis-roadmap.md) è la **V0.11.0 — Ambiente spaziale tridimensionale**.

## V0.11.0–V0.11.2 — Sistema tridimensionale, trasferimenti e giacimenti

- **V0.11.0.** In Genesis apri **Simulazione nel sistema 3D**, oppure seleziona un sistema nell’esploratore e usa **Start Genesis here**. La mappa usa le posizioni all’epoca iniziale degli stessi generatori planetari e asteroidali di Space Browser. Campiona fino a 256 corpi per la vista e mostra gli agenti vivi. Se WebGL non è disponibile, l’Osservatorio continua a simulare. La modalità **Laboratorio** conserva il modello astratto.
- **V0.11.1.** Nella modalità 3D, distanza e raggio di contatto dipendono dalle coordinate in unità astronomiche. Una unità di trasferimento corrisponde a 0,075 AU e viene arrotondata per eccesso per carburante e cicli di viaggio della nave, con costo minimo anche per un tragitto sullo stesso sito. Il modello visualizza la posizione interpolata e sospende le azioni locali e lo scambio durante il trasferimento. Le posizioni orbitali sono fissate all’epoca iniziale; le traiettorie sono segmenti del modello logistico e non integrazioni dinamiche delle orbite.
- **V0.11.2.** I siti sono legati a pianeti e asteroidi del catalogo, fino a 4.096 per sistema. La resa convenzionale dipende da tipo e massa del pianeta o composizione e raggio dell’asteroide. I giacimenti sono finiti e condivisi. Un sistema senza corpi utilizzabili conserva un ancoraggio iniziale senza minerale.

```sh
node scripts/genesis-scenarios.mjs 50000 --space --lifecycle --mutation --seed=17 --cognition --strategy --culture
```

Ometti `--space` per il laboratorio. Nel sistema predefinito le sei corse da 50.000 cicli hanno prodotto tra 33 e 73 nascite e fra 4 e 16 superstiti. Nessuna di queste sei corse è terminata in estinzione. La verifica senza renderer copre stabilità del catalogo, distanze simmetriche, consumo di carburante, blocco delle azioni in transito e sistema senza minerale.

La prossima tappa della [roadmap](docs/genesis-roadmap.md) è la **V0.11.3 — Costruzioni spaziali autonome**.

## V0.11.3 — Costruzioni spaziali autonome

Le stazioni con cantiere e droni minerari valutano i giacimenti rilevati senza avamposto. Danno priorità alla quantità di minerale rispetto alla distanza. Impegnano 120 crediti, quattro unità di minerale e due materiali in un cantiere che richiede 60 cicli più la distanza di trasferimento. Un avamposto operativo riduce il tempo di tratta e parte del costo dei droni del costruttore sul sito. La produzione continua a consumare il giacimento condiviso. Se il costruttore muore, rimane una struttura abbandonata. La mappa distingue cantieri, avamposti attivi e strutture abbandonate.

## V0.11.4 — Colonizzazione dei sistemi stellari

Una stazione con cantiere può finanziare una spedizione con 8.000 crediti, otto materiali e quattro componenti, preservando 30.000 crediti operativi. Il sistema di destinazione viene scelto fra quelli disponibili nella stessa regione galattica, in ordine di distanza, con una risorsa iniziale e almeno due siti. Il viaggio dura 120 cicli più la distanza arrotondata in anni luce. All’arrivo nasce una popolazione locale con un fondatore e un proprio registro dei depositi. I sistemi hanno genealogie locali; la spedizione registra il sistema e il genitore di origine.

La simulazione 3D mostra sulla mappa il sistema di partenza e nell’Osservatorio l’elenco delle colonie e delle spedizioni. Questa versione usa fino a otto sistemi fra popolazioni fondate e spedizioni in corso. L’esperimento resta eseguibile senza rendering:

```sh
node scripts/genesis-scenarios.mjs 50000 --colonization --lifecycle --mutation --seed=17 --cognition --strategy --culture
```

Usa `--construction` per provare gli avamposti in un solo sistema e `--space` per il riferimento V0.11.2. I contatori `construction` del runner riguardano il sistema iniziale; `universe.systems` riporta le statistiche per sistema.

La prossima tappa della [roadmap](docs/genesis-roadmap.md) è la **V0.11.5 — Simulazione distribuita e multiscala**.

Con seed 17 e 50.000 cicli, tutti e sei i profili hanno costruito da tre a dodici avamposti nel sistema iniziale. Quattro profili hanno fondato colonie. Nello scenario abbondante senza apprendimento sono arrivate sette spedizioni e il numero di sistemi è salito a otto. Nello scenario abbondante con apprendimento si contano cinque arrivi e un viaggio ancora in corso al limite temporale. Gli scenari scarso con apprendimento e concentrato senza apprendimento sono rimasti nel sistema iniziale.

## V0.11.5–V0.11.6 — Simulazione per sistemi e carico

In Node.js, il simulatore distribuito assegna una popolazione a ciascun worker. Il coordinatore procede a blocchi indipendenti fino alla prossima finestra di lancio o al prossimo arrivo. In quei punti risolve in ordine deterministico la prenotazione dei sistemi, la spesa per spedire il fondatore e l'attivazione del worker di destinazione. Gli scambi interni, i droni e il registro delle risorse appartengono al singolo sistema. Se un worker fallisce, l'esecuzione si interrompe e il comando segnala l'errore.

L'Osservatorio nel browser rimane autonomo e funziona su GitHub Pages. **Sistema osservato** permette di passare dal sistema iniziale a una colonia durante la stessa simulazione: cambia la mappa e i dati locali, mentre il ciclo globale continua. L'avanzamento nel browser è sequenziale; i worker per sistema sono disponibili nel runner Node.js.

L'elenco dei viventi viene indicizzato separatamente dall'archivio genealogico e gli avamposti sono indicizzati per proprietario. La scansione dei contatti cerca nelle celle adiacenti e applica poi il raggio esatto. Nel browser il pannello usa gli ultimi 128 individui, i viventi e il fondatore; i riepiloghi integrali rimangono accessibili dal simulatore senza interfaccia. La genealogia completa resta in memoria durante l'esecuzione.

```sh
node scripts/check-genesis-distributed.mjs
node scripts/genesis-distributed.mjs 50000 abundant
node scripts/genesis-distributed.mjs 3000 abundant 64 64
```

- Il primo comando confronta il simulatore sequenziale con i worker a 34.000 cicli, dopo la fondazione di una colonia, e confronta gli stati dei singoli sistemi escludendo il tempo di esecuzione misurato.
- Il secondo fa partire un solo fondatore. Nella verifica da 50.000 cicli si sono conclusi sette viaggi, con otto sistemi fondati e 15 individui ancora vivi.
- Il terzo è la prova di carico separata, con 64 fondatori effettivi e 64 agenti vivi a 3.000 cicli. Gli ultimi due parametri impostano rispettivamente il limite locale e il numero di fondatori del sistema iniziale. La prova non cambia i valori predefiniti dell'Osservatorio o delle colonie.

## V1.0 — Simulazione autonoma verificata

Dall'esploratore, **Start Genesis here** avvia un singolo fondatore nel sistema scelto. In alternativa, **Simulazione nel sistema 3D** apre il sistema predefinito. Il fondatore prende decisioni, estrae risorse, costruisce, apprende e può generare una popolazione. Relazioni, organizzazioni e spedizioni dipendono da ciò che avviene durante la simulazione.

La prova da un solo fondatore documentata sopra ha prodotto più sistemi. Una regressione parte da un fondatore integro in un sistema privo di risorse e verifica l'estinzione senza interventi. I ruoli, le organizzazioni e le competenze sono rilevati o acquisiti nel tempo. I parametri economici, le rendite dei giacimenti e i requisiti industriali rimangono regole esplicite del modello.

**Limiti osservati.** La simulazione opera fino a otto sistemi per universo e i voli interstellari prendono in considerazione sistemi della stessa regione galattica. Il test parallelo usa worker del computer locale, senza infrastruttura di rete. Le prove di carico sono state eseguite nel cloud via Node.js; le prestazioni su dispositivi Android fisici restano da misurare.

In Chromium, una prova da 50.000 cicli con le impostazioni del browser ha fondato sette sistemi, con una spedizione ancora in corso. Il controllo ha selezionato una colonia senza cambiare il ciclo globale e ha verificato che il reset riportasse l'universo al solo sistema iniziale.
