# Blackout Milano - Fabric Presenter

App didattica Rayfin per WPC. Il percorso predefinito e la **Control Room con
evidenze**: cinque round L200, item reali aperti nel portale Fabric, dati sintetici
caricati e interrogabili, voto Vevox da 60 secondi e conseguenze preparate.
L'edizione precedente con quindici architetture e profili CU rimane separata.

## Reveal intermedio

La versione con evidenze usa quattro livelli di lettura:

1. scenari e requisiti visibili prima del voto;
2. tre risposte neutrali durante il voto;
3. reveal compatto con punti, CU sintetici, storage sintetico e soddisfazione dei requisiti;
4. approfondimento opzionale con spiegazione tecnica e architettura della risposta selezionata.

Punti e consumo sono mostrati separatamente: una risposta può essere didatticamente corretta pur producendo più elaborazione o conservando più dati.
Il primo round mostra anche il volume storage ipotizzato a trenta giorni. Negli altri round, quando la dimensione dei dati e la retention non sono disponibili, l'app segnala che i GB non sono stati inventati.

## Percorso con evidenze: 15 + 30 + 5 minuti

Dal briefing scegliere **Entra nella Control Room**. Ogni round richiede prima
la lettura dell'item Fabric tramite **Apri ... in Fabric** (nuova scheda), poi
il ritorno all'app per il voto. I requisiti sono visibili prima della scelta;
punteggi, spiegazioni e confronto delle alternative soltanto dopo.

1. **The Data Storm**: KQL Queryset, raw, timestamp e duplicati.
2. **Phantom Blackout**: Real-Time Dashboard, origine e freschezza dei segnali.
3. **Recovery Under Pressure**: pipeline, dipendenze su successo e quality gate.
4. **Freshness Check**: report Power BI e differenza tra refresh Import e visual.
5. **Ninety Seconds**: registro delle azioni e separazione tra soglia e autorizzazione.
   Anche questo voto dura **60 secondi**, indipendentemente dal titolo narrativo.

Il relatore apre e chiude i poll nell'organizzatore Vevox separatamente:
il timer dell'app non controlla quello Vevox e l'app non riceve automaticamente
i risultati. Applicare qui la maggioranza; nessun voto avvia workload.
Il link partecipanti e https://vevox.app/#/m/139740079, ID **139-740-079**.
Usare i poll **CR 1-CR 5** di questa edizione; quelli precedenti e le risposte
delle prove restano separati, non vanno sommati alla nuova partita.

I link e lo stato di verifica sono nel manifest `control-room-items.json`.
Un riferimento assente, non verificato o non Fabric mostra un errore e blocca
l'apertura del voto. Le ore dello snapshot (11 novembre 2026, 09:04 UTC) sono
valori dello scenario, non metadati reali del refresh o telemetria live.
Il registro del boss non e prova di esecuzione Activator.

Il contenuto canonico e `packages/frontend/src/control-room-rounds.json`.
`npm run polls:sync` aggiorna [poll](../../../specs/blackout-milano/POLL-SCRIPT.md)
e [run of show](../../../specs/blackout-milano/RUN-OF-SHOW.md);
`npm run polls:check` e il pretest impediscono divergenze locali.
L'allineamento live di Vevox richiede comunque una verifica separata.
La [guida del relatore per i 30 minuti](../../../specs/blackout-milano/DEMO-30-MINUTI.md)
contiene regia minuto per minuto, racconto, osservazioni, reveal e transizioni.
Prima del deploy eseguire anche `npm run evidence:check`: controlla le cinque
referenze, workspace e snapshot. Non sostituisce le query e la prova visuale
dei risultati reali, che devono essere completate separatamente.

Il quarto round e nuovo: il percorso da 500 punti mantiene le lettere
**B / C / A / C / B**, ma non identifica piu le cinque configurazioni Golden.
L'implementazione [Golden 500](../../../specs/blackout-milano/GOLDEN-500.md)
e i suoi artefatti non vengono modificati.

## Deployment Dev

- [Apri l'app](https://brisk-ferry-1c3d4df650-italynorth.webapp.fabricapps.net).
- Workspace: `Blackout Milano Dev`, `6508c9c6-ca81-4809-b43d-3ac39a9917b7`.
- Item: `blackout-milano-presenter`, `80596e04-fcac-4983-a809-d961a3b45c4c`.
- [Item nel portale Fabric](https://app.fabric.microsoft.com/groups/6508c9c6-ca81-4809-b43d-3ac39a9917b7/appbackends/80596e04-fcac-4983-a809-d961a3b45c4c?ctid=048fe46d-80fb-4fda-be3c-f8ba7eb239ae).
- Capacita esistente `fabricmvpweu`, F32, Italy North. Nessuna nuova capacita.
- Hosting protetto e autenticazione Fabric attivi; data, storage e functions disabilitati.

## Uso dell'edizione precedente

Raggiungibile dal briefing sotto **Edizione precedente e Golden 500**.
Le sezioni successive descrivono questa edizione, non il nuovo round Power BI.

1. Accedi con l'account Fabric autorizzato. Parti dalla **Control Room**.
2. Premi **Riprendi** per avviare il timer e **Apri voto** per abilitare le risposte.
   Il relatore applica la maggioranza raccolta su Vevox o per alzata di mano:
   non esiste un collegamento automatico a Vevox. I poll attuali riguardano il
   nuovo percorso con evidenze, non tutte le domande di questa edizione.
3. Dopo la scelta, **Dietro la decisione** mostra tipo, nome e ruolo degli item Fabric,
   quattro passaggi di selezione/configurazione, criterio di scelta, compromesso
   e messaggio didattico per ciascuna alternativa.
4. **Capacity Lab** confronta i tre profili dello stesso round e mostra le metriche
   e il compromesso storage della risposta selezionata. Le pagine didattiche
   mettono in pausa il timer; tornare alla Control Room non lo riavvia.
5. Premi **Prossimo round** per avanzare. Il boss parte da 90 secondi.

I cambi di sezione e di round ripartono dall'inizio della pagina, incluso
**Spiega in Fabric**. Cambiare alternativa nella spiegazione non sposta lo scroll.

Il percorso massimo resta **B -> C -> A -> C -> B**, 500/500,
**Guardian of the Grid**. Il riordino delle lettere e fisso.
**Nuova sessione** richiede conferma entro quattro secondi.

La partita vive nella scheda corrente: ricaricare la pagina la riavvia.
Il notebook esistente rimane un backup indipendente, non sincronizzato con l'app.

## Confini della simulazione

L'hosting e l'accesso sono reali su Fabric. Le scelte non modificano Eventstream,
Eventhouse, Pipeline, Lakehouse o Activator e non eseguono workload dimostrativi.
Eventstream, Eventhouse, database KQL e Queryset nominati sono gia presenti nel progetto.
Le nuove tabelle, viste, policy, pipeline, notebook e regole descritte sono configurazioni
di riferimento, non item creati da questa revisione. Non vengono recuperate chiavi
dei relativi endpoint.

I grafici usano dodici medie ipotizzate su intervalli da dieci secondi:
`CU-secondi = somma(CU medi * 10 secondi)`.
Le colonne di utilizzo aggregano tre intervalli in una media di 30 secondi:
`utilizzo percentuale = media CU / 32 * 100`, con riferimento F32 e linea al 100%.
Le schede mostrano SKU, CU(s), utilizzo medio, picco medio su 30 secondi e durata.
La tabella conserva anche il picco originale su 10 secondi, distinto dal picco
percentuale su 30 secondi. A/B/C sono alternative, non carichi simultanei.
Non sono misure del workspace, benchmark, percentuali CPU o stime di costo.
Non modelliamo smoothing, throttling, autoscale o suddivisione interattivo/background.
L'indicatore narrativo Capacity Reserve e distinto dai CU.

Lo storage e spiegato per tutte le quindici scelte. Solo il primo round include
una proiezione numerica: ingressi costanti, partenza da zero e orizzonte di 30 giorni.
Ipotesi di volumi logici, non inferite dai 28.000 eventi/s:
raw 100 GB/giorno, normalizzato 25, deduplicato 23,25 (7% duplicati),
aggregati 2, dettaglio critico 5. Per dataset:
`GB al giorno d = GB/giorno * min(d, retention in giorni)`.

| Strategia | Retention ipotizzata | GB logici al giorno 30 |
|---|---|---:|
| A | Ingress 0, Clean 7, Operational 7 giorni | 337,75 |
| B | Raw 30, Normalized 7, Operational 7 giorni | 3337,75 |
| C | Ingress 1, Normalized 1, aggregati e critici 30 giorni | 335 |

Non sono GB misurati o fatturabili. Compressione, indici, cache, overhead,
ritardi di cancellazione e soft delete sono esclusi. Negli altri round non
inventiamo volumi senza dimensioni, frequenza e retention degli output.
Parallelismo, numero di persone servite e CU non determinano da soli i GB.
Nella presentazione, lo storage mostra descrizione e grafico, senza una tabella
di riepilogo dei volumi o frasi che anticipano quale alternativa occupa meno spazio.
Le ipotesi e le retention restano espandibili; il confronto si legge dal grafico.

Source: official - https://learn.microsoft.com/en-us/fabric/enterprise/metrics-app-compute-page -
supports: metriche CU, durata, timepoint di 30 secondi e limite della capacita.
Source: official - https://learn.microsoft.com/en-us/fabric/enterprise/metrics-app-storage-page -
supports: vista su 30 giorni, distinzione Current/Billable storage e dati soft-deleted fatturabili.
Source: official - https://learn.microsoft.com/en-us/fabric/enterprise/licenses -
supports: corrispondenza F32 e 32 Capacity Units.

## Architetture per risposta

Ogni alternativa ha un SVG accessibile e ingrandibile. Le immagini mostrano
configurazioni di riferimento, non la prova dell'esistenza o dell'esecuzione di
ogni elemento. I nomi delle tabelle non indicano nuovi item Fabric.
Nel primo round ogni risposta mostra due contenitori annidati e nominati:
Eventhouse MilanoGrid_EH e database KQL GridOperations. Dentro il database,
le tabelle sono azzurre e le viste materializzate viola, con il tipo scritto
su ogni blocco. Le icone Eventhouse e database compaiono solo sui rispettivi
contenitori, non sulle tabelle o sulle viste. Le letture operative/forensi
restano esterne e collegate dalle frecce.
La stessa distinzione si applica ora a tutte le quindici alternative:

- Round 2: Eventhouse > database KQL > tabella GridTelemetry; separatamente,
  KQL Queryset EmergencyAnalysis > query KQL. Risultato e verifica della
  provenienza non sono nuovi item. La query di consenso non prova da sola
  l'indipendenza delle origini.
- Round 3: un Lakehouse contiene asset_dependencies, recovery_plans e
  recovery_runs. La Data Pipeline contiene attivita Notebook e un contenitore
  ForEach; PlanRecovery e ValidateRecoveryStep sono item Notebook separati,
  selezionati dalle attivita. La validazione finale segue il completamento
  di tutte le iterazioni, non la conclusione di un singolo ramo.
- Round 4: un Lakehouse contiene districts, critical_services,
  asset_dependencies e recovery_allocations. Il Notebook contiene la funzione
  obiettivo applicativa; il risultato dello scenario non e un altro item.
- Boss: Activator contiene la regola, la Data Pipeline l'attivita Notebook,
  e il Notebook la policy applicativa. action_catalog, action_requests e
  action_audit sono tre tabelle dello stesso Lakehouse. In C il percorso passa
  da notifica e processo umano prima dell'avvio della pipeline: non esiste
  una freccia automatica regola-pipeline. L'approvazione resta un processo da
  implementare, non una garanzia nativa della notifica.

I contenitori hanno bordi trasparenti e tipo/nome espliciti. Le icone identificano
solo gli item corrispondenti: nessuna icona Lakehouse su una tabella, Notebook
su un'attivita o database su una query. Le altezze degli SVG si adattano alla
gerarchia; nell'ingrandimento si puo scorrere anche verticalmente.
L'ingrandimento si apre dentro l'app: dialogo con immagine a 1120 px, scorrimento
orizzontale sui display piccoli, chiusura con pulsante o Escape e ripristino del focus.
Le icone ufficiali restano inalterate e incorporate negli SVG: nessuna dipendenza
da immagini remote al momento della presentazione. Activator, approvazioni
e concetti senza icona disponibile hanno blocchi neutri espliciti.

Il [catalogo dei grafi](scripts/architecture-model.mjs) alimenta il
[generatore](scripts/build-architectures.mjs), il [sorgente Mermaid](scripts/architectures.mmd),
il manifest e i quindici SVG pubblicati. Non modificare separatamente gli output.
Le icone originali e la licenza sono in [public-icons](public-icons/);
la licenza MIT viene distribuita anche con le immagini.

Source: official - https://learn.microsoft.com/en-us/fabric/fundamentals/icons -
supports: uso delle icone ufficiali in architetture e materiali didattici,
con etichette del prodotto e senza distorcerle.

Source: official - https://learn.microsoft.com/en-us/fabric/real-time-intelligence/create-database -
supports: un Eventhouse contiene database KQL e un database contiene tabelle.
Source: official - https://learn.microsoft.com/en-us/kusto/management/materialized-views/materialized-view-overview?view=microsoft-fabric -
supports: una vista materializzata e un oggetto derivato da una tabella, non un database separato.

Source: official - https://learn.microsoft.com/en-us/fabric/real-time-intelligence/kusto-query-set -
supports: un KQL Queryset contiene query, non e un database KQL.
Source: official - https://learn.microsoft.com/en-us/fabric/data-engineering/lakehouse-overview -
supports: il Lakehouse organizza dati e tabelle; le tabelle non sono Lakehouse separati.
Source: official - https://learn.microsoft.com/en-us/fabric/data-factory/notebook-activity -
supports: un'attivita Notebook della pipeline seleziona un notebook esistente.
Source: official - https://learn.microsoft.com/en-us/fabric/data-factory/foreach-activity -
supports: ForEach e un'attivita contenitore della pipeline, con attivita interne,
esecuzione sequenziale o parallela e Batch count.
Source: official - https://learn.microsoft.com/en-us/fabric/real-time-intelligence/data-activator/activator-trigger-fabric-items -
supports: una regola Activator puo selezionare un item Fabric da avviare,
inclusa una pipeline tramite Run Pipeline.

## Briefing e scene narrative: tutti i round

L'accesso autenticato apre ora il **Briefing di missione**, non direttamente il voto.
La pagina presenta ruolo della squadra dati, Milano di scenario, missione, regole
e strumenti Fabric, raggruppati per responsabilita. I nomi degli item sono
riusati dalle lezioni esistenti: non rappresentano nuovi workload distribuiti.
Il briefing e rivedibile dalla navigazione; aprirlo mette in pausa il round,
senza cancellare voto, punteggio o tempo residuo. Il ritorno non riprende il timer.
La conferma di nuova sessione riapre il briefing e azzera la partita.

Il [briefing](packages/frontend/src/MissionBriefing.tsx) e condiviso; il
[renderer delle scene](packages/frontend/src/RoundScene.tsx) usa il
[catalogo narrativo](packages/frontend/src/round-stories.ts) di tutti e cinque
i round. Il catalogo raccoglie racconto, problema, domanda, tre passaggi visivi,
osservazioni e richiami tecnologici. I testi seguono la revisione descrittiva
approvata: problema concreto, dati disponibili, responsabilita degli item
e significato dei termini tecnici al primo utilizzo. Gli sfondi della Control Room
usano una [illustrazione SVG originale](packages/frontend/src/MilanoSkyline.tsx)
di Duomo e Castello Sforzesco, decorativa, senza immagini o richieste esterne.
Font e palette dell'app sono conservati.

La scena e un'animazione simbolica integrata, non un file video, una ripresa
della citta o telemetria reale. Ogni round ha tre passaggi in 18 secondi:

- Round 1: rete, ondata di messaggi e trattamento della telemetria.
- Round 2: letture discordanti e criterio di attendibilita delle fonti.
- Round 3: servizi in attesa, richieste sovrapposte e piano di ripristino.
- Round 4: budget energetico fisso e obiettivi concorrenti.
- Boss: impatti delle azioni e confine tra automazione e autorizzazione.

I round 2-5 hanno monitor simbolici specifici. Le barre non rappresentano
misure, risultati calcolati o azioni gia eseguite. Nel round 4 il budget
di 100 unita energetiche non indica 100 CU e non cambia durante la scena.
I 28.000 eventi/s del primo round, il 7% di
duplicati e i due formati timestamp provengono dal contenuto originale del gioco;
il numero di simboli animati non e una rappresentazione in scala del volume.
Play, pausa, riavvio e avanzamento manuale sono disponibili; non c'e autoplay.
La riproduzione termina a 18 secondi e puo ricominciare.

I comandi della scena mettono in pausa il timer. Avviare il timer, aprire il
voto o cambiare pagina ferma la riproduzione; nessun controllo della scena
assegna punti o modifica gli indicatori. Tornando alla Control Room la scena
si ripresenta dall'inizio; passare al round successivo azzera il playhead.
Con movimento ridotto i simboli, le barre e la scansione non si animano;
i passaggi restano leggibili e selezionabili manualmente.

Tutte le quindici risposte conservano identita, lettere e punteggi originali.
I titoli dei round, le descrizioni degli incidenti, le etichette delle strategie
e le motivazioni dopo il voto usano ora una formulazione italiana piu esplicita.
Una descrizione tecnologica della stessa evidenza grafica anticipa gli item
e il meccanismo di ciascuna alternativa, non il suo punteggio. Il problema e
la decisione richiesta sono spiegati prima del voto, senza rivelare la soluzione
valutata. Le spiegazioni sono state ampliate senza cambiare strategie,
architetture, calcoli o profili compute/storage.

Source: official - https://learn.microsoft.com/en-us/microsoft-edge/devtools/accessibility/reduced-motion-simulation -
supports: uso di prefers-reduced-motion per disattivare animazioni in base
alla preferenza dell'utente e verifica tramite emulazione della preferenza.

## Taglio didattico

L'interfaccia e rivolta al pubblico: le note sul backup, sulla sessione del relatore,
su Slido e sugli esempi gia pronti rimangono fuori dalla presentazione.
Il limite dei CU simulati resta visibile; le fonti ufficiali sono consultabili
nelle sezioni espandibili dei riferimenti.

Il primo round usa gli stessi item per tutte le alternative e distingue trasformazione,
conservazione del grezzo, deduplicazione e aggregazione. Il criterio e soddisfare
il requisito forense, non scegliere il minor CU in assoluto.
Nel secondo round sono esplicitati anche i limiti delle query di partenza:
frequenza non equivale ad accuratezza, percentuale OK non e un voto pesato gia applicato,
AssetId distinti non provano indipendenza delle origini.

La revisione dei testi applica a tutti i round lo stile concordato nel briefing:

- Le informazioni sui componenti della rete, sui loro collegamenti e sui piani
  sostituiscono riferimenti non spiegati ad asset, dipendenze e allocazioni.
- Ogni scena descrive incidente, problema e decisione; tutte le quindici risposte
  anticipano il ruolo degli item senza mostrare punteggi prima del voto.
- Le lezioni spiegano query, timestamp, dato grezzo, update policy, vista
  materializzata, retention, ForEach, Batch count, funzione obiettivo e
  approvazione nel contesto concreto del gioco.
- Il Capacity Lab distingue elaborazione CU, lavoro cumulativo CU(s), energia
  dello scenario e dati conservati. Esempi di lettura: 16 CU medie su F32 = 50%;
  8 CU per 10 secondi = 80 CU(s); 25 GB/giorno per sette giorni = 175 GB
  nel modello illustrativo.
- Lo storage resta descrittivo, con grafico solo nel primo round: nessuna
  tabella aggiuntiva o frase che indichi la scelta con meno spazio occupato.

Il voto resta esterno al motore di gioco: il comando della risposta registra
la scelta comunicata dal pubblico; il testo sulla maggioranza non introduce
un conteggio automatico dei voti. Restano invariati significato e lettere delle
risposte, matrice, Judge, timer, percorso massimo e notebook di backup.
Il catalogo narrativo contiene anche `title`, `incident`, `optionLabels`
e `optionConsequences`: l'app li usa nella navigazione dei round, nella
Control Room, nelle risposte, nel risultato del voto e nelle spiegazioni.
La formulazione del catalogo sostituisce nell'interfaccia quella sintetica
degli asset generati, che restano intatti per il motore e il backup.
Non modificare manualmente gli asset generati per cambiare questi testi.

## Sorgenti e aggiornamenti

- [Adapter e stato del relatore](packages/frontend/src/game.ts).
- [Spiegazioni e profili](packages/frontend/src/teaching.ts).
- [Testi della presentazione e scene](packages/frontend/src/round-stories.ts).
- [Grafici](packages/frontend/src/CapacityLab.tsx).
- [Modello compute e storage](packages/frontend/src/capacity-model.ts).
- [Sincronizzazione degli asset](scripts/sync_game.py): esporta i contenuti Python
  originali e copia il Judge JavaScript esistente, senza duplicare la matrice.
- [Configurazione servizi](rayfin/rayfin.yml).

Node 22 LTS e Python devono essere disponibili. Dalla cartella di questa app:

```powershell
npm run typecheck
npm run build
npm run lint
npm test
npm run validate:visual
```

Le hook dei comandi sincronizzano gli asset del gioco e rigenerano i diagrammi.
`npm run diagrams:build` rigenera solo le architetture. Non modificare direttamente
i file generati. Se necessario, installare le dipendenze con
`npx -y npm@11 ci`: npm 10 ha fallito l'installazione di questo template.

Aggiornare solo il workspace Dev esistente:

```powershell
npx rayfin login status
npx rayfin up -n --workspace-id 6508c9c6-ca81-4809-b43d-3ac39a9917b7 --json
npx rayfin up --workspace-id 6508c9c6-ca81-4809-b43d-3ac39a9917b7 --json
npx rayfin up status --json
```

## Verifiche del 2026-10-30: revisione descrittiva dei testi

- Completamento della revisione: cinque titoli e incidenti, quindici
  etichette e quindici motivazioni del voto riscritti nel catalogo.
  Le stesse formulazioni sono usate nella Control Room e nelle spiegazioni;
  test di coerenza aggiornati senza cambiare identita o punteggi delle scelte.
  Suite completa da 413 test, typecheck, build, lint e tre spec grafici
  ripetuti e superati anche per questo completamento.
  Pubblicato sulla stessa app Dev protetta. Verificati online i cinque titoli,
  le quindici etichette condivise fra voto e spiegazioni e le quindici immagini.
  Nessun overflow rilevato nella Control Room a 390, 768 e 1440 px o nelle
  quindici spiegazioni a 390 px. Percorso BCACB concluso a 500/500, timer boss
  01:30 e totali compute del boss 1130/830/380 CU(s) invariati.
  Nessun errore JavaScript osservato durante il percorso; app riportata
  al briefing iniziale per la revisione dei testi.
- **413 test** passati, typecheck, build, lint e tre spec Vega-Lite superati.
  Dopo l'ultima correzione del nome della scheda mobile sono stati ripetuti
  i 22 test di missione, build e lint, tutti superati.
- Nuovi controlli su ruolo degli item, termini spiegati, criteri delle quindici
  risposte, distinzione tra energia e CU, approvazione e esempi CU(s)/retention.
- Pubblicazione sullo stesso AppBackend protetto in Blackout Milano Dev,
  dopo anteprima con auth e hosting invariati, senza nuovi servizi,
  workspace, capacita o workload.
- Collaudo autenticato del briefing a 390, 768 e 1440 px, senza overflow di
  pagina o paragrafi. Le scene dei cinque round sono state controllate nei
  tre passaggi su mobile; spiegazioni e grafici delle quindici alternative
  verificati, con tutte le immagini di architettura decodificate.
- Totali CU(s) invariati nella tabella per tutti i round e nessuna tabella
  storage aggiuntiva. Grafico del primo round ancora con 93 campioni.
  Dettagli compute e retention apribili senza overflow.
- Percorso B/C/A/C/B a 500/500 e nessun errore JavaScript nel collaudo
  completo. Sulla pubblicazione finale, boss riprodotto da tastiera fino a
  18 secondi, timer ancora a 01:30 e percorso massimo confermato.
- Tema scuro e movimento ridotto verificati; il monitor mobile usa
  Chi autorizza per evitare spezzature poco leggibili del nome della scheda.
- Nessun commit o push, nuovo video, modifica al notebook o esecuzione dei
  workload descritti dalle lezioni. Resta il warning noto sul chunk Vega.

## Verifiche del 2026-10-30: scene su tutti i round (storico)

- **410 test** passati; typecheck, build, lint e tre spec Vega-Lite superati.
  Dopo la correzione CSS mobile sono stati ripetuti build e lint, entrambi
  superati. Resta il warning di dimensione del chunk Vega gia documentato.
- Test parametrizzati sui cinque round per assenza di autoplay, controlli
  manuali, play/pausa/ripresa, termine a 18 secondi e isolamento dal timer.
  Verificati reset della scena al cambio round, catalogo e quindici descrizioni
  accessibili, senza cambiare etichette o scoring.
- Revisione pubblicata sullo stesso AppBackend Dev, con servizi e
  autenticazione invariati, senza creare workspace, capacita o workload.
- Collaudo sull'hosting Fabric: riproduzione reale a 18 secondi nei cinque
  round; boss ancora a 01:30 dopo la scena. Comando Play da tastiera verificato.
- Sulla revisione finale, tre passaggi di ciascuna scena verificati a 390 px:
  nessun overflow di testo o pagina e nessuna sovrapposizione titolo/monitor.
  La parola Autorizzazione nel boss ora va a capo anche in una scheda stretta.
  Preferenza di movimento ridotto rispettata da simboli, barre e scansione.
  Ispezione visiva del boss mobile in tema scuro.
- Regressione finale nel browser: B/C/A/C/B a 500/500, tutte le quindici
  immagini decodificate e Capacity Lab del boss con entrambi i grafici.
  I controlli delle scene non eseguono workload Fabric.

## Verifiche del 2026-10-30: briefing e pilota narrativo (storico)

- **397 test** passati, typecheck, build e lint passati senza errori o warning
  del linter; tre spec Vega-Lite validati. Resta il warning di dimensione del
  chunk Vega gia documentato.
- Test aggiunti per ingresso sul briefing, contenuti e assenza di reveal,
  landmark decorativi, nessun autoplay, avanzamento manuale, play/pausa/ripresa,
  arresto e riavvio a 18 secondi, relazione con timer/voto, conservazione della
  partita e isolamento del pilota al round 1. I test di autenticazione verificano
  che anche il nuovo briefing resti protetto.
- Aggiornamento autorizzato dello stesso AppBackend e workspace Dev, dopo
  anteprima senza modifiche a servizi, autenticazione, workspace o capacita.
- Collaudo sull'hosting Fabric reale: caricamento del briefing autenticato,
  nomi degli strumenti, ingresso nella Control Room, tre passaggi della scena,
  pausa al secondo 6, ripresa e termine al secondo 18. Il timer del round e
  rimasto fermo durante la scena e la visita al briefing.
- Browser a 390 px: nessun overflow orizzontale esterno nel briefing o nella
  Control Room, controlli utilizzabili e tema scuro verificato. Tastiera Space
  sul controllo Play e passaggi manuali verificati; con movimento ridotto tutti
  i simboli hanno animation-name none. Ispezione visiva su desktop e mobile.
- Regressione nel browser: quindici immagini delle soluzioni caricate, percorso
  B/C/A/C/B a 500/500, boss a 01:30 e nessuna scena del pilota nei round 2-5.
  Grafico storage del primo round ancora con 93 campioni e senza tabella
  aggiuntiva. Nessun errore JavaScript nei percorsi di regressione osservati.

## Verifiche del 2026-10-30: gerarchie su tutti i round

- **390 test** passati, TypeScript, build e lint passati; tre spec Vega-Lite
  validati senza esclusioni. Restano invariati scoring, timer, profili CU,
  ipotesi e campioni storage.
- Test aggiunti per tipi, relazioni padre-figlio, contenimento geometrico,
  assenza di sovrapposizioni tra blocchi foglia, icone solo sugli item,
  endpoint delle frecce, ForEach e percorso di approvazione del boss.
- Pubblicazione sullo stesso AppBackend Dev con autenticazione e servizi
  invariati; nessuna creazione di workspace, capacita o workload didattici.
- Collaudo sull'hosting Fabric protetto dopo accesso: quindici SVG caricati,
  tipi e gerarchie corretti, testi contenuti nei blocchi con il font reale,
  nessun errore JavaScript durante il percorso osservato.
- Percorso B/C/A/C/B a 500/500; timer boss a 01:30 e timer fermo durante
  il confronto delle tre alternative di ogni round.
- Grafici di tutti i round: 12 punti di utilizzo per confronto e totali CU(s)
  delle quindici alternative invariati. Verificati 36 campioni cumulativi
  nei round 3-5 e 93 campioni storage nel primo; nessuna nuova proiezione
  numerica storage negli altri round e nessuna tabella storage.
- Ispezione visiva delle gerarchie del round 3 e del boss C. Ingrandimento
  a 1120 px, scorrimento orizzontale e verticale a viewport 390 px, Escape,
  ripristino del focus e tema scuro verificati. Nessun overflow esterno.
- Anche il nuovo tentativo del validatore Mermaid non ha risposto entro il
  timeout del tool. La preview precedente era gia scaduta: non e stata ripetuta
  per evitare un altro blocco. La validazione remota Mermaid non e dichiarata
  superata; XML e resa degli SVG sono verificati indipendentemente.

## Verifiche del 2026-10-29

### Revisione architetture, compute e storage

- TypeScript, build e lint passati; **374 test** passati.
- Tre spec Vega-Lite validati, copertura completa e nessuno spec escluso.
- Test su tutti i quindici SVG: XML, testi accessibili, icone incorporate e licenza.
- Test su aggregazioni 30 s, valori al 100% e 200%, integrale CU(s),
  profili non validi, retention e volumi storage dichiarati.
- Aggiornamento dello stesso item Dev riuscito; hosting protetto e servizi invariati.
- Collaudo sull'hosting Fabric reale, dopo ri-autenticazione: quindici immagini
  corrette, icone incorporate decodificate, confronto compute in tutti i round
  e percorso B/C/A/C/B a 500/500. Nessun errore JavaScript nei percorsi osservati.
- In ogni confronto verificati 12 valori di utilizzo (4 timepoint per alternativa)
  e 36 campioni cumulativi, con calcoli percentuali e tabelle coerenti.
- Verificati tutti i 93 campioni storage (giorni 0-30 per tre alternative)
  rispetto alle ipotesi e alle retention dichiarate.
- Ingrandimento interno, immagine a 1120 px, scorrimento mobile, pulsante di
  chiusura, Escape e ripristino del focus verificati nella revisione finale.
- Layout a 390 px: tre grafici, legende non tagliate, nessun overflow orizzontale
  esterno. Verificati tema scuro, layout desktop e conservazione di timer/punteggio.
- Gerarchia dei tre SVG del primo round verificata dai test e nel browser: un Eventhouse,
  un database KQL e oggetti interni con tipo esplicito, senza icone database sulle foglie.
- Storage senza riepilogo tabellare o frasi che anticipano il confronto dei volumi;
  grafico, descrizioni e ipotesi dichiarate invariati nel significato.
- Verificato sull'app pubblicata per A/B/C: nessuna tabella storage, 93 campioni
  grafici invariati e ipotesi disponibili. Nuove immagini a 1120 x 590 px;
  ingrandimento, scorrimento, Escape e layout a 390 px verificati.
- Il validatore Mermaid richiede ancora il login; l'ultima richiesta di preview
  non ha restituito risposta entro il timeout del tool. Non viene dichiarata
  superata quella validazione remota.

### Collaudo della revisione didattica precedente

- Deployment Rayfin riuscito e stato management verificato sul workspace corretto.
- Browser sull'URL Fabric reale: accesso protetto, ripristino dell'accesso dopo reload,
  partita completa a 500/500 e tutte le quindici spiegazioni.
- Revisione didattica pubblicata sullo stesso item: verificati nel browser tutti
  i nomi degli item, i quattro passaggi per alternativa, i riferimenti ufficiali
  e l'assenza delle note rivolte al relatore. Punteggi e profili CU invariati.
- Due grafici realmente renderizzati; interazione sul grafico verificata.
  In tutti e cinque i round, punti medi e cumulativi confrontati con le tabelle:
  dodici intervalli per alternativa, picchi e CU-secondi coerenti.
- Timer, reveal, pausa al ritorno, boss, conferma reset e scadenza verificati.
- Tastiera, cambio tema e layout a 1440 px e 390 px verificati;
  nessun overflow orizzontale nelle tre viste mobili.
- Nessun errore JavaScript non gestito durante i percorsi osservati.

Questo e un collaudo Dev, non la certificazione del workspace WPC Stage/Backup.

## Avvisi aperti

`npm audit --omit=dev` segnala quattro nodi High e zero Critical nell'albero
production, riconducibili a Zod. Rayfin tools-common 1.36.2 richiede `~4.3.6`;
un aggiornamento entro i vincoli non ha eliminato l'avviso. Nessun downgrade
del SDK, override o aggiornamento forzato e stato applicato.

Source: official - https://github.com/advisories/GHSA-mrhx-c7xc-m3w5 -
supports: avviso High relativo all'esaurimento di memoria nella validazione
Zod di collezioni sovradimensionate. Il conteggio npm dei pacchetti dipendenti
non dimostra quattro vulnerabilita indipendenti nell'app.

Il bundle grafico Vega e caricato solo entrando nel Capacity Lab; resta
l'avviso di build sulla dimensione del relativo chunk.
