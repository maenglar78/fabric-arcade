import type { OptionId, RoundId } from './game';

interface SceneFrame {
  title: string;
  caption: string;
}

interface SceneCard {
  label: string;
  states: readonly [string, string, string];
}

interface RoundStory {
  visual: 'telemetry' | 'diagnosis' | 'recovery' | 'allocation' | 'command';
  title: string;
  incident: string;
  optionLabels: Record<OptionId, string>;
  optionConsequences: Record<OptionId, string>;
  heading: string;
  question: string;
  cityTitle: string;
  cityCaption: string;
  situation: string;
  problem: string;
  decision: string;
  closing: string;
  observations: readonly [{ value: string; label: string }, { value: string; label: string }, { value: string; label: string }];
  frames: readonly [SceneFrame, SceneFrame, SceneFrame];
  cards: readonly SceneCard[];
  optionHints: Record<OptionId, string>;
}

export const roundStories: Record<RoundId, RoundStory> = {
  round_1: {
    visual: 'telemetry',
    title: 'Tempesta di dati',
    incident: 'Durante il blackout arrivano 28.000 eventi al secondo dai sensori della rete. Il 7% ripete eventi già ricevuti e due fornitori scrivono data e ora in formati diversi. Dobbiamo preparare i dati per leggere lo stato della città, conservando le informazioni necessarie a ricostruire l’incidente dopo l’emergenza.',
    optionLabels: {
      A: 'Uniformare gli orari ed eliminare i duplicati dal dato operativo, senza conservare un archivio completo dei messaggi originali.',
      B: 'Conservare tutti i messaggi originali e ricavare una vista separata, con orari uniformi e senza duplicati, per il monitoraggio.',
      C: 'Conservare riepiloghi ogni dieci secondi e mantenere il dettaglio degli eventi soltanto per i componenti critici.',
    },
    optionConsequences: {
      A: 'La sala operativa ottiene dati più semplici da leggere: le copie non alterano i conteggi e gli orari sono confrontabili. Tuttavia, senza un archivio dei messaggi originali non possiamo verificare tutte le forme e le ripetizioni con cui sono arrivati. La configurazione è realizzabile in Fabric, ma non soddisfa il requisito di ricostruzione completa dell’incidente.',
      B: 'Separiamo due esigenze: seguire lo stato della rete e poter riesaminare ciò che è arrivato. La vista operativa offre dati preparati, mentre la tabella originale permette di ripetere l’analisi o correggere le regole di trasformazione. Il profilo di elaborazione richiede più lavoro, ma risponde al requisito del round: scegliere il consumo minimo non sarebbe sufficiente.',
      C: 'I riepiloghi permettono di osservare l’andamento della rete e il dettaglio rimane disponibile per i componenti critici. Per gli altri componenti, però, una media o un conteggio non permette di recuperare tutti i singoli eventi quando il dato di partenza è scaduto. È una scelta coerente con un monitoraggio per andamenti, non con una ricostruzione completa di questo incidente.',
    },
    heading: 'Il guasto è nella rete. Il primo problema è nei dati.',
    question: 'Quali dati teniamo, e in quale forma?',
    cityTitle: 'MILANO',
    cityCaption: 'La città aspetta un segnale affidabile.',
    situation: 'Milano sta perdendo alimentazione in alcuni quartieri. I sensori di due fornitori continuano a inviare alla sala operativa letture e segnalazioni sulla rete: arrivano 28.000 eventi al secondo. Quando un invio viene ripetuto, lo stesso evento può comparire più volte; inoltre i fornitori scrivono data e ora in due formati diversi.',
    problem: 'Il 7% dei messaggi è duplicato: contare tutte le copie farebbe sembrare più frequenti alcuni problemi. Anche gli orari, chiamati timestamp, devono essere riportati a un formato comune per confrontare correttamente gli eventi. Dobbiamo ottenere dati leggibili senza perdere le informazioni che serviranno a spiegare l’incidente.',
    decision: 'L’Eventstream MilanoGridStream porta i messaggi nel database KQL GridOperations dell’Eventhouse MilanoGrid_EH. Scegliamo come conservare gli originali, uniformare gli orari ed eliminare le copie dalle letture operative. Il requisito è preciso: dopo la crisi dobbiamo poter ricostruire la sequenza dell’incidente, non soltanto conoscere l’ultimo stato della rete.',
    closing: 'Tutte e tre le strategie sono realizzabili con gli stessi item Fabric. Confrontiamole in base alle informazioni che rendono disponibili durante l’emergenza e a quelle che permettono di recuperare dopo.',
    observations: [{ value: '28.000', label: 'eventi/s' }, { value: '7%', label: 'duplicati' }, { value: '2', label: 'formati timestamp' }],
    frames: [
      { title: '01 · La rete parla', caption: 'I sensori di due fornitori raccontano lo stesso blackout. Ospedali, trasporti e quartieri dipendono da ciò che riusciamo a capire.' },
      { title: '02 · L’ondata arriva', caption: 'Arrivano 28.000 eventi al secondo, ma il 7% ripete eventi già ricevuti. Anche data e ora arrivano in due formati diversi: non possiamo confrontare i messaggi senza prepararli.' },
      { title: '03 · Serve una strategia', caption: 'Servono sia una lettura chiara della rete sia le informazioni per ricostruire l’incidente. Decidiamo quali dati mantenere e quali trasformazioni applicare.' },
    ],
    cards: [],
    optionHints: {
      A: 'Eventhouse/KQL · Una update policy trasforma i messaggi all’arrivo e uniforma gli orari. Una vista materializzata mantiene il risultato senza duplicati; gli originali non restano in un archivio completo.',
      B: 'Eventhouse/KQL · Una tabella conserva i messaggi originali. Da questi ricaviamo dati con orari uniformi e una vista operativa senza duplicati, mantenendo separate analisi e conservazione.',
      C: 'Eventhouse/KQL · Una vista materializzata riassume gli eventi in intervalli di 10 secondi. Una tabella separata conserva il dettaglio dei componenti classificati come critici.',
    },
  },
  round_2: {
    visual: 'diagnosis',
    title: 'Un blackout da verificare',
    incident: 'Tre quartieri segnalano un calo di tensione, ma i sistemi degli ospedali non lo confermano. Le letture potrebbero descrivere un problema della rete oppure sensori guasti, messaggi in ritardo o errori comuni a più sorgenti. Dobbiamo decidere a quali segnali dare fiducia prima di pianificare gli interventi.',
    optionLabels: {
      A: 'Affidarci temporaneamente a una sola sorgente, scelta in base alle letture degli ultimi dieci minuti.',
      B: 'Assegnare un peso alle misure di ogni sensore usando il suo comportamento passato come criterio di affidabilità.',
      C: 'Confermare l’anomalia quando almeno due origini indipendenti la segnalano nello stesso intervallo di tempo.',
    },
    optionConsequences: {
      A: 'Scegliere una sola sorgente semplifica e accelera la diagnosi, ma dobbiamo dimostrare perché sia attendibile. La query di partenza conta le letture recenti: un sensore che comunica spesso non è necessariamente quello che misura meglio. Se gli attribuiamo autorità senza verificarlo, rischiamo di trasformare un errore ripetuto in una decisione sulla rete.',
      B: 'Il comportamento passato può aiutare ad assegnare fiducia alle misure, purché lo storico rappresenti correttamente il sensore. In questo incidente i primi minuti della crisi hanno già contaminato lo storico: il punteggio può quindi dare peso alla sorgente sbagliata. La query calcola una percentuale di letture con stato OK; la regola che converte quel valore in peso deve essere definita e verificata.',
      C: 'Non dipendiamo da un’unica sorgente: cerchiamo conferme riferite allo stesso periodo e provenienti da origini indipendenti. Dobbiamo però verificare la provenienza, perché identificativi di sensore diversi possono condividere lo stesso dispositivo di raccolta. La query di partenza conta i sensori distinti; il modello delle origini è ciò che permette di interpretare quel conteggio come una conferma indipendente.',
    },
    heading: 'Tre quartieri lanciano l’allarme. I segnali non concordano.',
    question: 'Come distinguiamo un guasto reale da un segnale ingannevole?',
    cityTitle: 'RETE O RUMORE?',
    cityCaption: 'Prima di intervenire, dobbiamo fidarci della diagnosi.',
    situation: 'Tre quartieri segnalano un calo di tensione, ma i sistemi degli ospedali non lo confermano. La sala operativa vede versioni diverse dello stesso momento.',
    problem: 'Le segnalazioni potrebbero descrivere un problema della rete oppure un errore di misura. Un sensore guasto può ripetere una lettura sbagliata; messaggi in ritardo possono riferirsi a momenti diversi. Anche due sensori possono condividere lo stesso dispositivo di raccolta e quindi lo stesso errore.',
    decision: 'Apriamo il KQL Queryset EmergencyAnalysis, l’ambiente in cui eseguiamo le query sul database GridOperations. Confrontiamo tre criteri: il numero di letture recenti, il comportamento passato dei sensori o le conferme tra origini diverse nello stesso intervallo. La scelta cambia il modo in cui interpretiamo gli stessi dati, non il database che usiamo.',
    closing: 'Dobbiamo spiegare perché una segnalazione merita fiducia. Il nome della query e il numero di messaggi non bastano a dimostrare che la misura sia corretta.',
    observations: [{ value: '3', label: 'quartieri' }, { value: '?', label: 'conferma ospedali' }, { value: 'Fonti', label: 'da verificare' }],
    frames: [
      { title: '01 · Arrivano gli allarmi', caption: 'I quartieri segnalano un calo di tensione. La sala apre la verifica: un allarme non è ancora una diagnosi.' },
      { title: '02 · Le letture divergono', caption: 'Gli ospedali non confermano. Sensori guasti, ritardi e origini condivise possono alterare ciò che sembra un accordo tra misure.' },
      { title: '03 · Scegliamo il criterio', caption: 'Con gli stessi eventi confrontiamo tre strategie di diagnosi. Prima di dichiarare un guasto, dobbiamo sapere su quali prove ci basiamo.' },
    ],
    cards: [
      { label: 'Quartieri', states: ['Calo segnalato', 'Allarmi presenti', 'Prove da confrontare'] },
      { label: 'Ospedali', states: ['Conferma assente', 'Letture discordanti', 'Diagnosi da formulare'] },
      { label: 'Origini', states: ['Sensori da verificare', 'Possibili ritardi', 'Criterio da scegliere'] },
    ],
    optionHints: {
      A: 'KQL Queryset · DetectByAuthoritativeSource seleziona la sorgente con più letture recenti. Misura quanto comunica, non garantisce da sola che il sensore sia corretto.',
      B: 'KQL Queryset · DetectByReliability calcola un punteggio sullo storico. Dobbiamo stabilire come usare quel punteggio per assegnare fiducia alle letture attuali.',
      C: 'KQL Queryset · DetectByConsensus cerca conferme nello stesso intervallo. Dobbiamo verificare che sensori diversi rappresentino davvero origini indipendenti.',
    },
  },
  round_3: {
    visual: 'recovery',
    title: 'Ripristino sotto pressione',
    incident: 'Una linea alimenta un ospedale, una stazione della metropolitana e due quartieri residenziali. Tutti chiedono di tornare operativi, ma gli interventi usano infrastrutture comuni. Dobbiamo organizzare il ripristino senza considerare disponibile un servizio prima della linea che lo alimenta e senza provocare un nuovo blackout.',
    optionLabels: {
      A: 'Ripristinare la rete per passaggi, partendo dalle infrastrutture necessarie agli altri servizi e verificando ogni stadio prima di proseguire.',
      B: 'Avviare in parallelo i ripristini per quartiere, fino a tre alla volta, e riunire gli esiti in una verifica finale.',
      C: 'Dare precedenza a ospedali e servizi essenziali, rinviando i consumi non prioritari.',
    },
    optionConsequences: {
      A: 'Il piano segue i collegamenti della rete: prima rendiamo disponibile l’infrastruttura necessaria, poi abilitiamo i servizi che la usano. Ogni esito positivo consente di passare allo stadio successivo. Questa sequenza può richiedere più attesa, ma nel modello evita di dichiarare ripristinato un servizio che dipende ancora da una linea indisponibile.',
      B: 'Più attività contemporanee possono riportare rapidamente in servizio diversi quartieri, ma coinvolgono nello stesso momento le risorse condivise. Il limite di tre iterazioni controlla il parallelismo della pipeline, non dimostra che gli interventi siano indipendenti sulla rete elettrica. La verifica finale non sostituisce il controllo dei vincoli prima dell’avvio.',
      C: 'La priorità protegge i servizi essenziali e rende esplicito quali consumi possiamo rinviare. Non basta però ordinare gli interventi per importanza del destinatario: una linea comune, pur non essendo un ospedale, può essere indispensabile per alimentarlo. Il criterio deve quindi essere combinato con i collegamenti della rete, altrimenti alcune condizioni restano irrisolte.',
    },
    heading: 'Riaccendere tutto insieme può spegnere di nuovo la città.',
    question: 'Quali interventi avviamo prima, e quali possono procedere insieme?',
    cityTitle: 'RIACCENDERE MILANO',
    cityCaption: 'La fretta non elimina le dipendenze.',
    situation: 'Una linea condivisa alimenta un ospedale, una stazione della metropolitana e quartieri residenziali. Le richieste di ripristino arrivano contemporaneamente.',
    problem: 'Per rialimentare un servizio deve essere disponibile anche la linea da cui dipende. Dare priorità all’ospedale non basta se quella linea è ancora fuori servizio. Avviare più richieste contemporaneamente può inoltre coinvolgere la stessa infrastruttura: dobbiamo sapere quali interventi possono davvero procedere insieme.',
    decision: 'Il Notebook PlanRecovery legge dal Lakehouse MilanoGrid_LH i collegamenti della rete e prepara un piano. La Data Pipeline MilanoEmergencyRecovery coordina le attività; il Notebook ValidateRecoveryStep verifica le condizioni necessarie per ogni passaggio. Scegliamo l’ordine, il numero di attività contemporanee e le priorità da applicare.',
    closing: 'Fabric può coordinare attività una dopo l’altra oppure in parallelo. Spetta al nostro modello descrivere i vincoli della rete e impedire che un servizio risulti disponibile prima della linea che lo alimenta.',
    observations: [{ value: '1', label: 'linea condivisa' }, { value: 'Ordine', label: 'da scegliere' }, { value: 'Esiti', label: 'da verificare' }],
    frames: [
      { title: '01 · I servizi aspettano', caption: 'Ospedale, metropolitana e quartieri chiedono il ripristino. La stessa linea lega richieste che sembrano separate.' },
      { title: '02 · Le richieste si sovrappongono', caption: 'Le richieste usano la stessa linea. Per decidere quali avviare insieme dobbiamo controllare che le risorse necessarie siano disponibili per ciascun intervento.' },
      { title: '03 · Prepariamo il ripristino', caption: 'Il piano deve dire che cosa viene prima e quali verifiche consentono di proseguire. La pipeline coordinerà le attività secondo la strategia scelta.' },
    ],
    cards: [
      { label: 'Linea condivisa', states: ['Stato da verificare', 'Dipendenza comune', 'Vincolo del piano'] },
      { label: 'Ospedale / metro', states: ['Servizi in attesa', 'Stessa alimentazione', 'Condizioni da verificare'] },
      { label: 'Quartieri', states: ['Richieste di ripristino', 'Carichi da coordinare', 'Ordine da scegliere'] },
    ],
    optionHints: {
      A: 'Data Pipeline + Notebook · PlanRecovery ordina il piano in base ai collegamenti della rete. Un’attività ForEach ripete la verifica su ogni passaggio, uno alla volta.',
      B: 'Data Pipeline + Notebook · L’attività ForEach avvia fino a tre iterazioni contemporanee, con Batch count 3. Una verifica finale riunisce gli esiti dei diversi rami.',
      C: 'Data Pipeline + Notebook · PlanRecovery mette al primo posto i servizi essenziali. Il Notebook deve comunque verificare le linee e gli altri componenti da cui quei servizi dipendono.',
    },
  },
  round_4: {
    visual: 'allocation',
    title: 'L’energia non basta per tutti',
    incident: 'L’energia ancora disponibile non permette di rialimentare tutti. Abbiamo gli stessi dati su quartieri, servizi essenziali e collegamenti della rete e un budget di 100 unità energetiche. Dobbiamo scegliere quale risultato privilegiare: cittadini serviti, continuità dei servizi essenziali o resistenza a un nuovo guasto.',
    optionLabels: {
      A: 'Distribuire l’energia in modo da rialimentare il maggior numero possibile di cittadini.',
      B: 'Distribuire l’energia dando precedenza ai servizi con maggiore criticità, come ospedali e servizi di emergenza.',
      C: 'Scegliere il piano che limita il rischio di un nuovo blackout, considerando i collegamenti più fragili della rete.',
    },
    optionConsequences: {
      A: 'Il criterio rende visibile il numero di persone nuovamente servite e, nel confronto del gioco, ne alimenta 8.000. Questo risultato non descrive però tutta la qualità del piano: protegge un servizio critico e può dipendere da collegamenti fragili. Aumentare la copertura della popolazione non equivale automaticamente a proteggere il sistema da un nuovo guasto.',
      B: 'Il piano privilegia i servizi essenziali: nel confronto ne protegge tre e alimenta 5.000 cittadini. È una scelta diversa dal massimizzare la popolazione servita, ma non garantisce da sola che la rete sia resistente a un secondo guasto. Dobbiamo ancora controllare i collegamenti comuni e le fragilità da cui quei servizi dipendono.',
      C: 'Il criterio considera le fragilità dei collegamenti e sfavorisce i piani che concentrano il ripristino sulle parti più vulnerabili. Nel confronto alimenta 6.000 cittadini e protegge due servizi critici, evitando le dipendenze fragili individuate dal modello. Rinuncia ai massimi delle altre misure per contenere il rischio complessivo; il risultato dipende dalla validità del modello, non da una garanzia automatica di Fabric.',
    },
    heading: 'L’energia non basta per tutti. Dobbiamo decidere che cosa proteggere.',
    question: 'Come distribuiamo l’energia disponibile, e quale risultato vogliamo privilegiare?',
    cityTitle: 'ENERGIA LIMITATA',
    cityCaption: 'Stesso budget. Conseguenze diverse.',
    situation: 'L’energia ancora disponibile non basta ad alimentare tutti i quartieri e tutti i servizi. Nel Lakehouse MilanoGrid_LH abbiamo i dati sulla popolazione, sui servizi essenziali e sui collegamenti della rete. Dobbiamo scegliere come distribuire una quantità limitata di energia.',
    problem: 'Alimentare il maggior numero di cittadini non equivale a proteggere il maggior numero di ospedali e servizi di emergenza. Anche un piano che privilegia questi servizi può concentrarsi su una linea fragile. Migliorare un risultato può quindi lasciare scoperto un altro bisogno.',
    decision: 'Nel Notebook AllocateEmergencyPower confrontiamo piani che rispettano gli stessi vincoli e lo stesso budget di 100 unità energetiche. Scegliamo la funzione obiettivo, cioè il criterio con cui il codice confronta i piani: cittadini serviti, servizi essenziali protetti oppure resistenza della rete a un nuovo guasto. Le unità energetiche dello scenario non sono CU Fabric.',
    closing: 'Il Notebook esegue il confronto secondo il criterio che gli diamo. Dobbiamo scegliere quale risultato privilegiare e dichiarare a quali benefici rinunciamo.',
    observations: [{ value: '100', label: 'unità energetiche' }, { value: 'Stessi', label: 'dati e vincoli' }, { value: '3', label: 'obiettivi' }],
    frames: [
      { title: '01 · La domanda supera l’offerta', caption: 'Possiamo distribuire 100 unità energetiche, ma non bastano per tutti. Le tre strategie devono rispettare la stessa disponibilità.' },
      { title: '02 · Le priorità competono', caption: 'Un quartiere popoloso, un servizio essenziale e una linea fragile pongono esigenze diverse. Scegliere una priorità cambia chi proteggiamo e quali rischi restano.' },
      { title: '03 · Scegliamo l’obiettivo', caption: 'Chiediamo al Notebook di confrontare i piani secondo un criterio esplicito. Non stiamo scegliendo un nuovo strumento, ma il risultato che vogliamo ottenere.' },
    ],
    cards: [
      { label: 'Popolazione', states: ['Domanda da coprire', 'Copertura da valutare', 'Obiettivo possibile'] },
      { label: 'Servizi essenziali', states: ['Carichi prioritari', 'Criticità da pesare', 'Obiettivo possibile'] },
      { label: 'Dipendenze', states: ['Vincoli della rete', 'Fragilità da valutare', 'Obiettivo possibile'] },
    ],
    optionHints: {
      A: 'Lakehouse + Notebook · AllocateEmergencyPower usa il criterio population: tra i piani compatibili con il budget, cerca quello che alimenta più cittadini.',
      B: 'Lakehouse + Notebook · AllocateEmergencyPower usa il criterio critical-services: confronta i piani in base alla priorità dei servizi essenziali protetti.',
      C: 'Lakehouse + Notebook · AllocateEmergencyPower usa il criterio resilience: penalizza i piani che dipendono da collegamenti fragili, per limitare il rischio di un nuovo blackout.',
    },
  },
  boss: {
    visual: 'command',
    title: 'Novanta secondi per decidere',
    incident: 'La capacità indicata dal gioco supera l’85%, la frequenza della rete elettrica torna instabile e due ospedali condividono la stessa linea. Abbiamo 90 secondi per decidere quali azioni del piano possono partire automaticamente e quali devono attendere una decisione umana.',
    optionLabels: {
      A: 'Avviare automaticamente l’intero piano di contenimento, comprese le azioni con effetti irreversibili.',
      B: 'Avviare automaticamente solo le azioni reversibili autorizzate e preparare le richieste di approvazione per le altre.',
      C: 'Inviare la raccomandazione e attendere un’approvazione umana prima di eseguire qualsiasi azione del piano.',
    },
    optionConsequences: {
      A: 'L’avvio completo riduce l’attesa, ma concede al processo anche l’esecuzione di azioni che non possiamo annullare. Se la diagnosi è sbagliata o i dati sono incompleti, il piano può trasformare un allarme incerto in un danno ad alto impatto. La regola Activator rileva la condizione; non rende automaticamente sicura ogni conseguenza autorizzata dal processo.',
      B: 'Manteniamo la rapidità per le azioni già consentite e con un procedimento di annullamento verificato. Le altre restano richieste in attesa, senza essere eseguite. Il compromesso funziona soltanto se il Notebook controlla davvero permessi, condizioni e possibilità di annullamento, e se le approvazioni successive sono raccolte e registrate in modo verificabile.',
      C: 'Ogni intervento resta sotto decisione umana, ma occorre che una persona autorizzata sia disponibile e risponda entro la finestra utile. Inviare una notifica non significa aver ricevuto un’approvazione: dobbiamo raccoglierla e verificarla prima di avviare la pipeline. Il consumo di elaborazione non misura il rischio di attendere troppo a lungo.',
    },
    heading: 'Novanta secondi per decidere quanto possiamo automatizzare.',
    question: 'Quali azioni autorizziamo, e con quali controlli?',
    cityTitle: 'ULTIMA FINESTRA',
    cityCaption: 'Rilevare il rischio non significa autorizzare ogni azione.',
    situation: 'La capacità indicata dal gioco supera l’85%, la frequenza della rete elettrica torna instabile e due ospedali dipendono dalla stessa linea. Abbiamo 90 secondi per decidere come avviare il piano di contenimento. L’85% è un dato dell’emergenza, distinto dalle metriche CU del Capacity Lab.',
    problem: 'Il piano contiene interventi che possiamo annullare e altri con conseguenze irreversibili. Far partire tutto subito riduce l’attesa, ma può amplificare un errore di diagnosi. Chiedere una conferma umana introduce invece un tempo di risposta che dobbiamo rendere compatibile con l’urgenza.',
    decision: 'Nell’Activator BlackoutCommander configuriamo la regola che rileva l’allarme. La Data Pipeline MilanoContainment coordina il piano e il Notebook ValidateActionPolicy applica i controlli sulle azioni. Scegliamo tra esecuzione completa, esecuzione automatica delle sole azioni reversibili autorizzate oppure approvazione umana prima di ogni intervento.',
    closing: 'Dobbiamo definire le azioni consentite, verificare come annullarle quando possibile e registrare le approvazioni. Una notifica non equivale a un’approvazione: informa qualcuno, ma non dimostra che abbia autorizzato il piano.',
    observations: [{ value: '85%+', label: 'capacità di scenario' }, { value: '2', label: 'ospedali' }, { value: '90 s', label: 'finestra di gioco' }],
    frames: [
      { title: '01 · Scatta la condizione', caption: 'La pressione aumenta e due ospedali condividono la stessa linea. La regola rileva il segnale; l’esecuzione non è ancora autorizzata.' },
      { title: '02 · Il piano ha impatti diversi', caption: 'Alcuni interventi si possono annullare, altri no. Prima di avviarli controlliamo condizioni, permessi e conseguenze: rilevare un allarme non equivale ad autorizzare il piano.' },
      { title: '03 · Delimitiamo l’automazione', caption: 'Scegliamo quali interventi possono partire automaticamente e quali richiedono una decisione umana. La regola di allarme resta la stessa: cambia il controllo sull’esecuzione.' },
    ],
    cards: [
      { label: 'Azioni reversibili', states: ['Da preparare', 'Annullamento da verificare', 'Non ancora eseguite'] },
      { label: 'Alto impatto', states: ['Da valutare', 'Conseguenze da verificare', 'Non ancora eseguite'] },
      { label: 'Chi autorizza', states: ['Perimetro da scegliere', 'Controlli da definire', 'Strategia richiesta'] },
    ],
    optionHints: {
      A: 'Activator + Pipeline + Notebook · L’azione Run Pipeline avvia MilanoContainment. Il Notebook usa la modalità all-actions e ammette l’intero piano, comprese le azioni irreversibili.',
      B: 'Activator + Pipeline + Notebook · La modalità reversible-only ammette solo azioni autorizzate che si possono annullare. Per le altre registra una richiesta pending-approval, cioè in attesa di approvazione.',
      C: 'Activator + Pipeline + Notebook · La regola invia una notifica Teams o email. Un processo umano deve approvare il piano prima dell’avvio della pipeline; il Notebook verifica l’approvazione.',
    },
  },
};
