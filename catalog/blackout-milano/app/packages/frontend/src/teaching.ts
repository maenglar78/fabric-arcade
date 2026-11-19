import type { OptionId, RoundId } from './game';

export interface FabricItem {
  kind: string;
  name: string;
  role: string;
}

export interface Lesson {
  activate: string;
  items: readonly FabricItem[];
  steps: readonly string[];
  selection: string;
  tradeoff: string;
  takeaway: string;
  cu: number[];
}

export interface RoundLesson {
  objective: string;
  introduction: string;
  principle: string;
  stack: readonly string[];
  sources: readonly { url: string; supports: string }[];
  options: Record<OptionId, Lesson>;
}

const rtiItems: readonly FabricItem[] = [
  { kind: 'Eventstream', name: 'MilanoGridStream', role: 'Riceve il flusso di letture e segnalazioni dei fornitori e lo invia al database KQL selezionato come destinazione nell’Eventhouse.' },
  { kind: 'Eventhouse', name: 'MilanoGrid_EH', role: 'È l’item che ospita i database KQL e mette a disposizione le risorse per acquisire e analizzare gli eventi. In questo scenario contiene GridOperations.' },
  { kind: 'Database KQL', name: 'GridOperations', role: 'Organizza i dati in tabelle e viste materializzate, cioè risultati di query mantenuti aggiornati. Qui definiamo anche le trasformazioni all’arrivo e per quanto tempo conservare ciascun insieme di dati.' },
];
const queryItems: readonly FabricItem[] = [
  rtiItems[1], rtiItems[2],
  { kind: 'KQL Queryset', name: 'EmergencyAnalysis', role: 'È l’ambiente in cui selezioniamo GridOperations, scriviamo ed eseguiamo le query e confrontiamo i risultati delle tre strategie. Conserva le query, non una seconda copia dell’intero database.' },
];
const recoveryItems: readonly FabricItem[] = [
  { kind: 'Data Pipeline', name: 'MilanoEmergencyRecovery', role: 'Richiama i Notebook e coordina le attività: quali devono attendere il completamento delle precedenti e quali possono essere avviate insieme. Non calcola da sola i vincoli elettrici della rete.' },
  { kind: 'Notebook', name: 'PlanRecovery', role: 'Esegue il codice che legge i collegamenti della rete e costruisce il piano di ripristino secondo il criterio scelto, per esempio ordine delle dipendenze o priorità dei servizi.' },
  { kind: 'Notebook', name: 'ValidateRecoveryStep', role: 'Per ogni intervento controlla nel modello che i componenti necessari siano disponibili. Registra se il passaggio è ammesso, completato o rinviato, così il piano può proseguire in base all’esito.' },
  { kind: 'Lakehouse', name: 'MilanoGrid_LH', role: 'Conserva le tabelle Delta asset_dependencies, che descrivono i collegamenti necessari tra componenti; recovery_plans, con i piani da valutare; e recovery_runs, con gli esiti delle verifiche. Sono tabelle dello stesso Lakehouse, non item separati.' },
];
const allocationItems: readonly FabricItem[] = [
  { kind: 'Lakehouse', name: 'MilanoGrid_LH', role: 'Conserva districts, con i dati dei quartieri; critical_services, con i servizi essenziali; asset_dependencies, con i collegamenti della rete; e recovery_allocations, con i piani di distribuzione dell’energia. I dati di ingresso restano gli stessi per le tre alternative.' },
  { kind: 'Notebook', name: 'AllocateEmergencyPower', role: 'Legge i dati del Lakehouse ed esegue il codice che confronta i piani compatibili con il budget energetico. Salva il piano selezionato insieme al criterio di scelta e ai vincoli rispettati.' },
];
const commandItems: readonly FabricItem[] = [
  { kind: 'Activator', name: 'BlackoutCommander', role: 'Contiene la regola che controlla il flusso e rileva la condizione critica. Nella sua azione scegliamo se avviare una pipeline oppure inviare una notifica: il rilevamento non sostituisce i controlli di autorizzazione.' },
  { kind: 'Data Pipeline', name: 'MilanoContainment', role: 'Coordina le attività del piano dopo l’avvio autorizzato. Richiama il Notebook di controllo e distingue il percorso delle azioni ammesse da quello delle richieste che devono attendere una decisione.' },
  { kind: 'Notebook', name: 'ValidateActionPolicy', role: 'Contiene il codice che verifica azioni consentite, condizioni necessarie, approvazioni e possibilità di annullare gli interventi. Registra gli esiti; queste regole vanno implementate, non sono una protezione automatica di Activator.' },
  { kind: 'Lakehouse', name: 'MilanoGrid_LH', role: 'Conserva action_catalog, l’elenco delle azioni e dei loro requisiti; action_requests, le richieste da approvare; e action_audit, lo storico di decisioni ed esiti. Sono tre tabelle dello stesso Lakehouse.' },
];

const streamSource = { url: 'https://learn.microsoft.com/en-us/fabric/real-time-intelligence/event-streams/overview', supports: 'acquisizione e instradamento degli eventi verso le destinazioni Fabric.' };
const eventhouseSource = { url: 'https://learn.microsoft.com/en-us/fabric/real-time-intelligence/eventhouse', supports: 'Eventhouse come contenitore di database KQL, tabelle ed eventi da analizzare.' };
const viewSource = { url: 'https://learn.microsoft.com/en-us/kusto/management/materialized-views/materialized-view-use-cases?view=microsoft-fabric', supports: 'viste materializzate KQL per deduplicazione e aggregazioni temporali.' };
const retentionSource = { url: 'https://learn.microsoft.com/en-us/kusto/management/retention-policy?view=microsoft-fabric', supports: 'retention indipendente per tabelle e viste; ingresso non persistito con retention zero e update policy transazionale.' };
const updateSource = { url: 'https://learn.microsoft.com/en-us/kusto/management/update-policy?view=microsoft-fabric', supports: 'trasformazione all’ingestione e scrittura in tabelle di destinazione con schema e policy distinti.' };
const querySource = { url: 'https://learn.microsoft.com/en-us/fabric/real-time-intelligence/kusto-query-set', supports: 'selezione del database KQL nel Queryset ed esecuzione delle query; i criteri di diagnosi sono logica dello scenario.' };
const foreachSource = { url: 'https://learn.microsoft.com/en-us/fabric/data-factory/foreach-activity', supports: 'ForEach in pipeline, opzione Sequential, elenco Items e limite Batch count per il parallelismo.' };
const notebookSource = { url: 'https://learn.microsoft.com/en-us/fabric/data-factory/notebook-activity', supports: 'attività Notebook in pipeline, selezione del notebook e passaggio dei parametri.' };
const lakehouseSource = { url: 'https://learn.microsoft.com/en-us/fabric/data-engineering/lakehouse-overview', supports: 'tabelle Delta nel Lakehouse e notebook Spark per leggere, trasformare e scrivere i dati.' };
const activatorSource = { url: 'https://learn.microsoft.com/en-us/fabric/real-time-intelligence/data-activator/activator-trigger-fabric-items', supports: 'selezione dell’item nella sezione Action di Activator; passaggio di parametri agli item in anteprima.' };
const notificationSource = { url: 'https://learn.microsoft.com/en-us/fabric/real-time-intelligence/data-activator/activator-introduction', supports: 'rilevazione di condizioni, avvio di item Fabric e notifiche Teams o email.' };

export const lessons: Record<RoundId, RoundLesson> = {
  round_1: {
    objective: 'La tecnologia abilita tutte e tre le strategie. Il requisito decide quale scegliere.',
    introduction: 'MilanoGridStream riceve gli eventi e li porta nel database GridOperations dell’Eventhouse MilanoGrid_EH. Le tre alternative usano questi stessi item: cambia il percorso dei dati, dalle copie originali alle tabelle trasformate e alle viste per il monitoraggio. Per valutare la scelta dobbiamo capire che cosa rimane disponibile dopo ogni trasformazione.',
    principle: 'Non sempre vince la scelta che consuma meno. Qui dobbiamo ricostruire l’incidente: conservare il dato grezzo, cioè i messaggi nella forma originale ricevuta, è un requisito e non uno spreco da eliminare.',
    stack: ['Eventstream', 'Eventhouse', 'Database KQL'],
    sources: [streamSource, eventhouseSource, viewSource, retentionSource, updateSource],
    options: {
      A: {
        activate: 'Costruiamo un dato operativo normalizzato e senza duplicati, rinunciando all’archivio completo di ciò che è arrivato.',
        items: rtiItems,
        steps: [
          'Nel workspace selezioniamo MilanoGridStream e una destinazione Eventhouse collegata al database GridOperations di MilanoGrid_EH.',
          'Nel database definiamo GridIngress come tabella di passaggio: retention zero, cioè nessuna conservazione persistente del grezzo, e recoverability disabilitata. Una update policy transazionale, la regola che trasforma i nuovi dati e li scrive nella tabella di destinazione, produce GridClean uniformando i timestamp, cioè data e ora degli eventi.',
          'Su GridClean definiamo GridOperational come vista materializzata: il risultato della query viene mantenuto aggiornato eliminando le copie con la stessa SessionId ed EventId, gli identificativi della partita e dell’evento. Definiamo come risolvere eventuali conflitti e quale finestra passata controllare, chiamata lookback. Questa deduplicazione è una regola KQL, non una garanzia exactly-once dell’Eventstream, cioè di ricezione una sola volta.',
          'Le query operative leggono GridOperational. Il dato originale non è un archivio interrogabile: dal risultato pulito non possiamo ricostruire tutte le copie e le rappresentazioni originali.',
        ],
        selection: 'Eventstream gestisce l’arrivo continuo dei messaggi; il database KQL li trasforma e mette a disposizione una lettura operativa senza duplicati. Questa configurazione risponde alla necessità di monitorare lo stato corrente, ma non mantiene un archivio completo per indagare in seguito sull’incidente.',
        tradeoff: 'La trasformazione e il mantenimento della vista richiedono comunque lavoro di elaborazione. Soprattutto, perdendo gli originali non possiamo più verificare tutte le copie e le forme in cui i messaggi sono arrivati. Il requisito di ricostruzione dell’incidente rimane quindi insoddisfatto.',
        takeaway: 'Un dato più pulito non sostituisce un dato originale conservato.',
        cu: [5, 8, 10, 9, 7, 6, 5, 5, 4, 4, 4, 4],
      },
      B: {
        activate: 'Separiamo due esigenze: conservare gli eventi originali per l’analisi dell’incidente e offrire una lettura operativa pulita.',
        items: rtiItems,
        steps: [
          'Selezioniamo MilanoGridStream e instradiamo gli eventi senza eliminare le copie verso GridRaw nel database GridOperations dell’Eventhouse MilanoGrid_EH.',
          'Definiamo la retention di GridRaw, cioè per quanti giorni conservare gli eventi, in base al periodo di indagine richiesto. Manteniamo il payload, ossia il contenuto originale del messaggio, l’identificativo EventId, la provenienza e sia l’orario del fornitore sia quello di ricezione.',
          'Una update policy trasforma i nuovi messaggi e scrive GridNormalized con orari confrontabili, senza modificare GridRaw. Su GridNormalized creiamo GridOperational, una vista materializzata che mantiene il risultato operativo senza copie dello stesso evento, identificato da SessionId ed EventId.',
          'Per il monitoraggio interroghiamo GridOperational; per ricostruire l’incidente torniamo a GridRaw. Tabella originale, tabella normalizzata e vista restano nello stesso database KQL. Configuriamo separatamente i loro tempi di conservazione: la scadenza della vista non elimina automaticamente i dati della tabella sorgente.',
        ],
        selection: 'Usiamo gli stessi item di A, ma con una diversa politica di conservazione. Il requisito decisivo è poter tornare a ciò che è realmente arrivato, non soltanto a ciò che abbiamo deciso di mostrare.',
        tradeoff: 'Conserviamo e trasformiamo più dati. È un costo motivato dalla ricostruzione dell’incidente: il confronto corretto è consumo rispetto al requisito soddisfatto, non consumo minimo in assoluto.',
        takeaway: 'La scelta migliore può consumare di più perché conserva il valore che ci serve.',
        cu: [8, 10, 12, 12, 11, 10, 9, 9, 8, 8, 8, 8],
      },
      C: {
        activate: 'Manteniamo un riepilogo ogni dieci secondi e conserviamo il dettaglio soltanto dei componenti classificati come critici per i servizi essenziali.',
        items: rtiItems,
        steps: [
          'Selezioniamo MilanoGridStream e lo stesso database GridOperations. GridIngress riceve gli eventi; una update policy applica la trasformazione all’arrivo e scrive GridNormalized con data e ora in un formato comune.',
          'Su GridNormalized definiamo Grid10s, una vista materializzata che mantiene riepiloghi per distretto in intervalli di dieci secondi: conteggi, minimi, massimi e medie al posto dell’intera sequenza di letture.',
          'Una seconda update policy seleziona gli eventi dei componenti critici e ne conserva le righe complete nella tabella GridCritical. Dobbiamo definire nel modello quali componenti appartengono a questa categoria: non è una classificazione decisa automaticamente da Fabric.',
          'Conserviamo brevemente GridIngress e GridNormalized e più a lungo Grid10s e GridCritical. La retention è il tempo dopo il quale i dati possono scadere. Una volta perso il dettaglio sorgente, un riepilogo non permette di ricostruire tutti i singoli eventi dei componenti non critici.',
        ],
        selection: 'Questa configurazione risponde a una domanda diversa: vedere l’andamento della rete e mantenere il dettaglio di alcuni componenti prioritari. Gli item sono gli stessi, ma scegliamo una granularità diversa: un dato per evento oppure un riepilogo per intervallo.',
        tradeoff: 'Il riepilogo può ridurre il dettaglio mantenuto, ma una media non conserva ordine, variazioni puntuali o tutte le prove. Il profilo CU più basso dello scenario non rende C adatta al requisito forense.',
        takeaway: 'Risparmiare eliminando informazione è utile solo se quell’informazione non ci servirà.',
        cu: [4, 6, 7, 6, 5, 4, 3, 3, 3, 3, 3, 3],
      },
    },
  },
  round_2: {
    objective: 'Stessi dati e stesso motore KQL. Cambia la regola con cui crediamo a un allarme.',
    introduction: 'Apriamo EmergencyAnalysis, il KQL Queryset dove raccogliamo ed eseguiamo le query, e lo colleghiamo a GridOperations. Le tre alternative leggono gli stessi eventi della stessa partita e dello stesso intervallo: cambiano le regole con cui interpretiamo le segnalazioni, non il database o l’Eventhouse.',
    principle: 'Contare i messaggi, misurare il comportamento passato e cercare conferme indipendenti risponde a tre domande diverse. Una query più complessa non rende corretta una misura sbagliata.',
    stack: ['Eventhouse', 'Database KQL', 'KQL Queryset'],
    sources: [eventhouseSource, querySource],
    options: {
      A: {
        activate: 'Affidiamo temporaneamente la diagnosi alla sorgente con il maggior numero di letture recenti nel distretto.',
        items: queryItems,
        steps: [
          'Apriamo EmergencyAnalysis. Nell’Explorer selezioniamo Add data source, Eventhouse / KQL Database, poi GridOperations e Connect.',
          'Selezioniamo la query DetectByAuthoritativeSource e leggiamo la tabella GridTelemetry. SessionId limita l’analisi alla nostra partita; EventId permette di riconoscere le copie dello stesso evento. Eliminate le copie dal risultato, consideriamo gli ultimi dieci minuti.',
          'Contiamo le letture per AssetId, l’identificativo del sensore o componente, e per distretto. Selezioniamo la sorgente con più letture; LatestTimestamp indica l’orario della sua lettura più recente, non una certificazione della sua precisione.',
          'Prima di trattarlo come fonte autorevole verifichiamo il significato della misura: questa query seleziona frequenza di lettura, non certifica accuratezza o coerenza del sensore.',
        ],
        selection: 'Il Queryset organizza il confronto, il database KQL esegue il calcolo. Scegliere una singola fonte può essere sensato quando la sua autorità è verificata, non semplicemente perché invia più messaggi.',
        tradeoff: 'Una sorgente che invia molte letture può prevalere anche se misura male. Inoltre due messaggi che rappresentano la stessa osservazione con identificativi diversi possono sembrare letture distinte. Dobbiamo verificare come nascono i dati, non soltanto contarli.',
        takeaway: 'La sorgente più frequente non è automaticamente la più attendibile.',
        cu: [3, 4, 5, 4, 3, 3, 2, 2, 2, 2, 2, 2],
      },
      B: {
        activate: 'Usiamo lo storico per stimare l’affidabilità degli asset prima di assegnare peso ai loro segnali.',
        items: queryItems,
        steps: [
          'Nello stesso KQL Queryset selezioniamo GridOperations e la query DetectByReliability. Manteniamo lo stesso identificativo di partita SessionId e lo stesso periodo, così confrontiamo criteri diversi sugli stessi dati.',
          'La query elimina le copie dal risultato e calcola TotalTicks, il numero di letture, e OkTicks, quelle con stato OK, per sensore e distretto. ReliabilityScorePct esprime la percentuale di letture con stato OK: è il punteggio storico che useremo nel confronto.',
          'Decidiamo come trasformare questa classifica in un peso, cioè quanta influenza assegnare alle segnalazioni di ogni sorgente. La query di partenza non applica già questo voto pesato; inoltre uno stato OK non prova da solo che la misura descriva correttamente la rete.',
          'Definiamo quale storico è valido, escludiamo intervalli contaminati quando identificati e rendiamo esplicita la regola che converte il punteggio storico in peso.',
        ],
        selection: 'Restiamo su KQL perché servono aggregazioni sullo storico degli eventi. Il valore viene dalla qualità dello storico e dalla validazione del criterio, non dall’aggiunta di un nuovo item.',
        tradeoff: 'Il punteggio dipende dallo storico che scegliamo: se include un periodo anomalo o stati classificati male, può dare fiducia alla sorgente sbagliata. Dobbiamo spiegare perché quel periodo e quegli stati siano adatti a valutare il sensore.',
        takeaway: 'Un punteggio storico è un’ipotesi da validare, non una garanzia di verità.',
        cu: [5, 7, 8, 7, 6, 5, 4, 4, 3, 3, 3, 3],
      },
      C: {
        activate: 'Cerchiamo conferme da origini indipendenti nella stessa finestra temporale prima di dichiarare l’anomalia.',
        items: queryItems,
        steps: [
          'Selezioniamo GridOperations e DetectByConsensus in EmergencyAnalysis e filtriamo la stessa sessione.',
          'Eliminiamo le copie con lo stesso EventId e consideriamo gli stati DEGRADED, servizio degradato, e OFFLINE, componente non disponibile. Raggruppiamo le segnalazioni dello stesso distretto in intervalli di un minuto, per confrontare lo stesso momento.',
          'La query di partenza conta gli AssetId distinti e richiede almeno due segnalazioni. Identificativi diversi non significano però origini indipendenti: due sensori possono dipendere dallo stesso gateway, il dispositivo che raccoglie e inoltra i loro messaggi.',
          'Verifichiamo quindi a quale origine appartiene ogni sensore. Se più sensori condividono la stessa origine, estendiamo la regola per contarla una sola volta. Definiamo anche come confrontare gli orari e gestire le letture arrivate tardi.',
        ],
        selection: 'Cerchiamo conferme tra fonti che non condividano lo stesso possibile errore. Restiamo nel medesimo Queryset e database: la qualità della diagnosi dipende da come descriviamo la provenienza dei messaggi e dalla regola che traduciamo in KQL.',
        tradeoff: 'Aspettare una seconda conferma può richiedere tempo e dati aggiuntivi sulla provenienza. Se non verifichiamo l’indipendenza, due sensori possono confermare lo stesso errore comune anziché un guasto della rete.',
        takeaway: 'Contare origini indipendenti è diverso dal contare messaggi o identificativi.',
        cu: [6, 8, 9, 8, 7, 6, 5, 4, 4, 4, 3, 3],
      },
    },
  },
  round_3: {
    objective: 'La pipeline coordina le attività. Il piano deve rispettare i collegamenti della rete.',
    introduction: 'Nel Lakehouse MilanoGrid_LH conserviamo quali componenti devono essere disponibili prima di riattivare un servizio. PlanRecovery costruisce il piano; ValidateRecoveryStep controlla ogni passaggio. La Data Pipeline MilanoEmergencyRecovery richiama questi Notebook e coordina l’esecuzione. Le tre alternative cambiano ordine, attività contemporanee e priorità.',
    principle: 'Prima di aumentare il parallelismo dobbiamo sapere quali attività possono davvero partire insieme.',
    stack: ['Data Pipeline', 'Notebook', 'Lakehouse'],
    sources: [foreachSource, notebookSource, lakehouseSource],
    options: {
      A: {
        activate: 'Costruiamo un piano dependency-first, cioè ordinato in base ai componenti necessari: un servizio può essere ripristinato soltanto dopo le infrastrutture da cui dipende.',
        items: recoveryItems,
        steps: [
          'Nel Lakehouse definiamo asset_dependencies, la tabella che descrive quali componenti devono essere disponibili prima di altri. Nel Notebook PlanRecovery selezioniamo quel Lakehouse e scriviamo il codice che calcola un ordine compatibile. La pipeline non ricava da sola questi vincoli.',
          'Apriamo la Data Pipeline MilanoEmergencyRecovery e aggiungiamo un’attività Notebook, cioè un passaggio che esegue un Notebook scelto. Selezioniamo PlanRecovery e gli passiamo il criterio dependency-first per ottenere l’elenco ordinato.',
          'Aggiungiamo un’attività ForEach, che ripete le attività contenute per ogni elemento dell’elenco. Attiviamo Sequential per lavorare su uno stadio alla volta; al suo interno richiamiamo ValidateRecoveryStep passando il passaggio da controllare.',
          'Registriamo le verifiche in recovery_runs e vincoliamo l’avvio dello stadio successivo all’esito positivo del precedente. Una sequenza di riferimento è dorsale, ospedale, metropolitana, quartieri.',
        ],
        selection: 'La Data Pipeline coordina i richiami ai Notebook; PlanRecovery stabilisce l’ordine e ValidateRecoveryStep controlla ogni passaggio. Il Lakehouse mantiene piano ed esiti. Usiamo la sequenza quando più servizi dipendono da componenti comuni che devono essere disponibili prima di proseguire.',
        tradeoff: 'Attendere l’esito di ogni passaggio allunga il percorso, ma evita di considerare pronto un servizio prima dell’infrastruttura necessaria. Non significa che ogni attività debba sempre aspettare tutte le altre: il modello deve distinguere i vincoli effettivi dagli interventi indipendenti.',
        takeaway: 'L’ordine giusto nasce dal modello delle dipendenze, non dal solo valore di parallelismo.',
        cu: [4, 7, 8, 7, 8, 7, 6, 7, 6, 5, 4, 3],
      },
      B: {
        activate: 'Prepariamo un ramo di attività per quartiere e consentiamo fino a tre iterazioni contemporanee. Al termine confrontiamo gli esiti per verificare il piano nel suo insieme.',
        items: recoveryItems,
        steps: [
          'Selezioniamo MilanoGrid_LH e chiediamo a PlanRecovery il criterio parallel-districts: il Notebook produce un elenco di interventi organizzato per quartiere, invece di una sola sequenza per tutta la rete.',
          'Nella stessa Data Pipeline selezioniamo l’attività ForEach, il ciclo che ripete le verifiche per ogni quartiere. Disattiviamo Sequential e impostiamo Batch count a tre: consentiamo fino a tre iterazioni contemporanee, senza garantire che siano sempre tutte attive.',
          'Per ogni quartiere richiamiamo ValidateRecoveryStep come attività Notebook. I rami lavorano contemporaneamente e registrano gli esiti in recovery_runs; una verifica comune li legge dopo il completamento dei rami.',
          'Prima di autorizzare il piano controlliamo se i quartieri usano la stessa linea o altre risorse comuni. Il limite di tre stabilisce quante iterazioni possono procedere insieme, non dimostra che gli interventi siano elettricamente indipendenti.',
        ],
        selection: 'Usiamo la stessa pipeline e gli stessi Notebook per organizzare più rami contemporanei. Questa possibilità è utile quando le attività non si ostacolano e le risorse disponibili bastano. Il limite ForEach controlla il lavoro informatico; il modello dei collegamenti deve stabilire se gli interventi sulla rete siano compatibili.',
        tradeoff: 'Possiamo accorciare il tempo trascorso, ma più attività richiedono risorse nello stesso intervallo. Il grafico CU mostra il lavoro informatico dei Notebook e della pipeline, non misura quanta corrente passa nella linea elettrica. Le due verifiche devono restare distinte.',
        takeaway: 'Meno tempo trascorso non significa automaticamente meno consumo o meno rischio.',
        cu: [10, 18, 22, 16, 8, 4, 2, 1, 1, 1, 1, 1],
      },
      C: {
        activate: 'Mettiamo ospedali e servizi di emergenza prima dei consumi rinviabili. Il piano deve comunque considerare le linee e gli altri componenti necessari ad alimentarli.',
        items: recoveryItems,
        steps: [
          'Nel Lakehouse aggiungiamo la classificazione dei servizi essenziali, per esempio ospedali e servizi di emergenza. PlanRecovery legge questa classificazione insieme ai collegamenti della rete.',
          'Nella Data Pipeline richiamiamo PlanRecovery con il criterio critical-first, cioè priorità ai servizi essenziali. Il Notebook produce un elenco che li mette prima dei consumi rinviabili.',
          'Un’attività ForEach scorre l’elenco e richiama ValidateRecoveryStep per ogni intervento. Registriamo in recovery_runs sia i passaggi ammessi sia quelli rinviati, per capire che cosa è rimasto da fare.',
          'Confrontiamo il piano con asset_dependencies: una dorsale non classificata come servizio critico può essere comunque indispensabile per un ospedale.',
        ],
        selection: 'PlanRecovery applica nel codice la priorità dei servizi; MilanoEmergencyRecovery coordina poi le attività risultanti. Scegliamo questo criterio quando la continuità dei servizi essenziali prevale sulla copertura generale, senza eliminare i vincoli descritti in asset_dependencies.',
        tradeoff: 'Un ospedale può avere la massima priorità ma dipendere da una dorsale comune, cioè una linea principale che alimenta più zone. Se consideriamo soltanto il destinatario, possiamo rinviare proprio l’infrastruttura che rende possibile il suo ripristino.',
        takeaway: 'La priorità di un servizio non coincide sempre con la priorità della sua dipendenza.',
        cu: [6, 10, 12, 10, 8, 6, 5, 4, 4, 3, 3, 2],
      },
    },
  },
  round_4: {
    objective: 'Stesso budget energetico, stessi dati. Cambia ciò che chiediamo al modello di ottimizzare.',
    introduction: 'AllocateEmergencyPower legge dal Lakehouse MilanoGrid_LH gli stessi dati su quartieri, servizi essenziali e collegamenti. Confronta le allocazioni, cioè i possibili modi di distribuire l’energia, rispettando un budget comune di 100 unità energetiche. Questa energia alimenta i servizi del gioco: non è una quota CU della capacità Fabric.',
    principle: 'La tecnologia può confrontare i piani, ma siamo noi a definire il criterio. Servire più cittadini, proteggere più servizi essenziali e ridurre la fragilità della rete porta a risultati diversi.',
    stack: ['Lakehouse', 'Notebook'],
    sources: [lakehouseSource, notebookSource],
    options: {
      A: {
        activate: 'Tra i piani che rispettano il budget e i vincoli della rete scegliamo quello che alimenta il maggior numero di cittadini.',
        items: allocationItems,
        steps: [
          'Nel workspace apriamo il Lakehouse MilanoGrid_LH. Selezioniamo districts per i dati dei quartieri, critical_services per i servizi essenziali e asset_dependencies per i collegamenti necessari tra componenti.',
          'Apriamo AllocateEmergencyPower, colleghiamo il Lakehouse e impostiamo il budget energetico comune a 100.',
          'Nel Notebook definiamo l’obiettivo population: è il criterio scritto nel codice che confronta i piani compatibili con budget e vincoli e privilegia il numero di cittadini serviti.',
          'Salviamo in recovery_allocations piano, obiettivo e vincoli. Nel caso di confronto A assegna 100 unità, serve 8.000 cittadini e protegge un servizio critico.',
        ],
        selection: 'Il Lakehouse conserva gli stessi dati di ingresso e i risultati del confronto; il Notebook esegue il calcolo con Spark. La funzione obiettivo è la regola con cui il codice preferisce un piano a un altro, non un’opzione predefinita del Lakehouse.',
        tradeoff: 'Il risultato massimizza la copertura, ma può lasciare esposta una dipendenza fragile o servizi con pochi utenti e alta criticità.',
        takeaway: 'Ottimizzare il numero più visibile può trascurare il vincolo più importante.',
        cu: [7, 9, 11, 9, 7, 5, 3, 2, 2, 2, 2, 2],
      },
      B: {
        activate: 'Scegliamo come distribuire l’energia dando più valore alla continuità dei servizi essenziali, anche quando servono meno persone di un grande quartiere residenziale.',
        items: allocationItems,
        steps: [
          'Selezioniamo lo stesso Lakehouse e lo stesso notebook, senza cambiare dati di ingresso o budget energetico.',
          'In AllocateEmergencyPower impostiamo l’obiettivo critical-services. Nel codice assegniamo pesi espliciti ai servizi, cioè valori che rappresentano la loro priorità, e definiamo quali condizioni ogni piano deve rispettare.',
          'Confrontiamo i piani compatibili con il budget in base alla priorità dei servizi protetti. Un servizio essenziale può pesare più di un numero maggiore di cittadini: dobbiamo rendere questa scelta visibile nel modello.',
          'Salviamo il risultato in recovery_allocations. Nel confronto B assegna 100 unità, serve 5.000 cittadini e protegge tre servizi critici.',
        ],
        selection: 'AllocateEmergencyPower legge gli stessi dati del Lakehouse ma confronta i piani in base alla priorità dei servizi protetti. Scegliamo questa funzione quando la continuità dei servizi essenziali conta più del solo numero di persone rialimentate: è una decisione sul criterio, non un cambio di prodotto.',
        tradeoff: 'Nel confronto proteggiamo più servizi essenziali ma alimentiamo meno cittadini rispetto al piano orientato alla popolazione. Questo vantaggio non elimina il rischio di guasti sui collegamenti condivisi: dobbiamo ancora verificare che il ripristino non provochi interruzioni a catena.',
        takeaway: 'Proteggere più servizi critici e minimizzare il rischio sistemico non sono lo stesso obiettivo.',
        cu: [8, 11, 13, 11, 8, 6, 4, 3, 2, 2, 2, 2],
      },
      C: {
        activate: 'Scegliamo il piano che, nel modello, evita di concentrare il ripristino sui collegamenti più fragili e cerca di contenere il rischio di un secondo blackout.',
        items: allocationItems,
        steps: [
          'Selezioniamo MilanoGrid_LH e AllocateEmergencyPower con gli stessi dati e lo stesso budget di 100.',
          'Impostiamo l’obiettivo resilience, cioè capacità di resistere a nuovi guasti. Nel Notebook definiamo una funzione che attribuisce penalità ai collegamenti fragili: i coefficienti sono pesi del nostro modello da verificare, non probabilità certificate da Fabric.',
          'Confrontiamo i piani che rispettano budget e vincoli e sfavoriamo quelli che dipendono troppo da collegamenti fragili. Il criterio può scegliere un piano diverso da quello con più cittadini o più servizi protetti.',
          'Salviamo piano, coefficienti e vincoli in recovery_allocations. Nel confronto C assegna 100 unità, serve 6.000 cittadini e protegge due servizi critici, escludendo le dipendenze fragili del modello.',
        ],
        selection: 'Scegliamo il criterio di resilienza quando evitare una nuova interruzione è l’obiettivo dominante. Il Notebook rende espliciti i pesi con cui valutiamo le fragilità; il Lakehouse conserva dati e risultati per ripetere il confronto. Nessuno dei due garantisce che il modello descriva correttamente ogni guasto possibile.',
        tradeoff: 'Accettiamo di non massimizzare né il numero di cittadini né quello dei servizi essenziali protetti, per contenere il rischio dell’intero sistema. Il compromesso ha valore soltanto se i collegamenti e le fragilità del modello rappresentano quelli che vogliamo proteggere.',
        takeaway: 'Un buon piano esplicita ciò che protegge e ciò a cui rinuncia.',
        cu: [10, 14, 16, 13, 10, 7, 5, 3, 3, 2, 2, 2],
      },
    },
  },
  boss: {
    objective: 'Activator rileva quando intervenire. Il processo di esecuzione decide che cosa può partire.',
    introduction: 'BlackoutCommander rileva l’allarme, MilanoContainment coordina le attività e ValidateActionPolicy verifica le regole prima di ammettere le azioni. Nel Lakehouse registriamo richieste e decisioni. Dobbiamo scrivere i controlli su autorizzazione, approvazione e possibilità di annullare un intervento: non vengono aggiunti automaticamente scegliendo Activator.',
    principle: 'Non basta automatizzare una decisione: dobbiamo delimitare il danno possibile e il tempo necessario per autorizzarla.',
    stack: ['Activator', 'Data Pipeline', 'Notebook', 'Lakehouse'],
    sources: [activatorSource, notificationSource, notebookSource, lakehouseSource],
    options: {
      A: {
        activate: 'La condizione critica avvia automaticamente tutto il piano di contenimento.',
        items: commandItems,
        steps: [
          'Apriamo l’Activator BlackoutCommander e definiamo l’oggetto da monitorare e la condizione di allarme. L’85% appartiene ai dati dell’emergenza del gioco: non indica l’utilizzo CU della capacità su cui è ospitata l’app.',
          'Nella sezione Action selezioniamo Run Pipeline e l’item MilanoContainment dal catalogo. Il passaggio di parametri da Activator è in anteprima: nome e tipo devono corrispondere a quelli della pipeline.',
          'Nella pipeline aggiungiamo un’attività Notebook e selezioniamo ValidateActionPolicy in modalità all-actions, cioè ammissione dell’intero piano. Il Notebook legge l’elenco degli interventi dalla tabella action_catalog nel Lakehouse.',
          'In questo piano due azioni reversibili e una irreversibile sono ammesse senza un passaggio di approvazione umana; action_audit registra gli esiti.',
        ],
        selection: 'Usiamo Activator per rilevare la condizione, la pipeline per coordinare e il notebook per applicare le regole. Questa scelta privilegia la velocità concedendo al processo un perimetro di azione molto ampio.',
        tradeoff: 'Se l’allarme è errato, anche l’azione ad alto impatto può partire. Rilevare correttamente una soglia e autorizzare una conseguenza sono responsabilità diverse.',
        takeaway: 'Un trigger non è un’autorizzazione universale ad agire.',
        cu: [12, 20, 24, 18, 12, 8, 5, 4, 3, 3, 2, 2],
      },
      B: {
        activate: 'Automatizziamo soltanto le azioni reversibili autorizzate e prepariamo le altre per l’approvazione.',
        items: commandItems,
        steps: [
          'Selezioniamo la stessa regola Activator e la stessa pipeline MilanoContainment: la condizione di partenza non cambia.',
          'Nella pipeline richiamiamo ValidateActionPolicy in modalità reversible-only, cioè solo azioni annullabili. Il Notebook verifica l’allowlist, l’elenco esplicito delle azioni consentite, le condizioni necessarie, i permessi e il rollback, il procedimento verificato per annullare gli effetti quando possibile.',
          'Le due azioni reversibili autorizzate entrano nel percorso automatico. Per quella irreversibile scriviamo nella tabella action_requests una richiesta pending-approval, cioè in attesa di approvazione, senza avviare l’intervento.',
          'Definiamo chi può approvare, come registra la decisione e come il Notebook la verifica prima di proseguire. Il nome di un parametro o l’etichetta reversible non sostituiscono i controlli; la tabella action_audit conserva ciò che è stato ammesso, rinviato o rifiutato.',
        ],
        selection: 'Manteniamo la velocità dove il raggio d’impatto è delimitato. Gli item sono gli stessi di A: ciò che cambia davvero è il confine di autorizzazione implementato nel processo.',
        tradeoff: 'Servono un elenco attendibile delle azioni, un procedimento di annullamento provato e una persona o un processo autorizzato a raccogliere le approvazioni. Un’azione chiamata reversibile non è automaticamente sicura: Activator non ne deduce gli effetti dal nome.',
        takeaway: 'Automazione controllata significa definire anche ciò che non deve partire.',
        cu: [8, 13, 16, 12, 9, 6, 5, 4, 3, 3, 2, 2],
      },
      C: {
        activate: 'La regola invia una raccomandazione e ogni esecuzione richiede prima una decisione umana.',
        items: commandItems,
        steps: [
          'In BlackoutCommander selezioniamo una notifica Teams o email al posto di Run Pipeline. Il messaggio descrive l’allarme e la raccomandazione; da questa regola non parte automaticamente la pipeline.',
          'Una persona autorizzata esamina tutte e tre le azioni del piano e registra la decisione. Prima dell’approvazione nessun intervento del piano viene eseguito automaticamente.',
          'Dopo la verifica, il processo autorizzato avvia MilanoContainment; ValidateActionPolicy controlla l’approvazione prima delle attività consentite e registra gli esiti nel Lakehouse.',
          'Il percorso di approvazione va progettato oltre la notifica: inviare un messaggio non significa aver raccolto una conferma valida né aver rispettato la finestra di 90 secondi.',
        ],
        selection: 'Scegliamo una notifica quando ogni azione richiede valutazione umana. Pipeline, notebook e Lakehouse restano il percorso di esecuzione successivo, non l’azione automatica della regola.',
        tradeoff: 'Aumentiamo il controllo, ma il processo deve garantire presenza e tempi di risposta umani. Il minor CU del profilo non misura il costo dell’attesa né il rischio di intervenire troppo tardi.',
        takeaway: 'Il tempo necessario per una decisione umana conta quanto il tempo di risposta della tecnologia.',
        cu: [3, 5, 6, 5, 4, 3, 2, 2, 2, 2, 2, 2],
      },
    },
  },
};

export const intervalSeconds = 10;

export function summarizeCu(values: readonly number[]) {
  if (values.length !== 12 || values.some((value) => !Number.isFinite(value) || value < 0)) {
    throw new Error('Il modello CU richiede 12 medie di intervallo finite e non negative.');
  }
  return {
    peak: Math.max(...values),
    total: values.reduce((sum, value) => sum + value * intervalSeconds, 0),
  };
}
