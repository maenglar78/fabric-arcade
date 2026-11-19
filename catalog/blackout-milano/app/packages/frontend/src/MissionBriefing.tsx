import { Activity, ArrowRight, Database, MapPin, ShieldCheck, Users, Workflow } from 'lucide-react';
import { lessons } from './teaching';
import { MilanoSkyline } from './MilanoSkyline';

const stations = [
  { title: 'Ascoltare la rete', icon: Activity, items: lessons.round_1.options.A.items,
    role: 'I sensori della rete elettrica inviano continuamente letture e segnalazioni, per esempio un calo di tensione in un quartiere. L’Eventstream MilanoGridStream raccoglie questo flusso di messaggi e lo invia all’Eventhouse MilanoGrid_EH. L’Eventhouse ospita il database KQL GridOperations, nel quale gli eventi vengono conservati in tabelle. Da queste tabelle possiamo leggere e confrontare le segnalazioni per capire dove e quando si verificano i problemi. Nel primo round decideremo come preparare i dati: gestire i duplicati, uniformare gli orari e scegliere quali informazioni conservare.' },
  { title: 'Capire di quali segnali fidarsi', icon: Database, items: lessons.round_2.options.A.items.filter(item => item.kind === 'KQL Queryset'),
    role: 'I sensori possono inviare segnalazioni discordanti sullo stesso quartiere. Per confrontarle usiamo il KQL Queryset EmergencyAnalysis, l’ambiente in cui scriviamo ed eseguiamo query, cioè richieste di analisi sui dati. Lo colleghiamo al database GridOperations e interroghiamo le stesse tabelle, senza creare un altro database. Possiamo contare le letture recenti, esaminare lo storico dei sensori o cercare conferme da origini diverse nello stesso intervallo. Questi criteri rispondono a domande diverse: inviare più messaggi non significa essere più precisi, uno storico positivo non garantisce una lettura corretta e sensori diversi possono dipendere dalla stessa origine. Nel secondo round sceglieremo come valutare le segnalazioni per distinguere un’anomalia della rete da un errore nei dati.' },
  { title: 'Preparare e coordinare il ripristino', icon: Workflow,
    items: [...lessons.round_3.options.A.items, ...lessons.round_4.options.A.items.filter(item => item.kind === 'Notebook')],
    role: 'Per ripristinare i servizi non basta individuare il guasto: dobbiamo sapere quali interventi possono partire, quali devono attendere e come distribuire l’energia disponibile. Nel Lakehouse MilanoGrid_LH conserviamo le informazioni sui componenti della rete, sui loro collegamenti e sui servizi che dipendono da essi, insieme ai piani di ripristino e agli esiti delle verifiche. Il Notebook PlanRecovery usa queste informazioni per costruire un piano e stabilire l’ordine degli interventi. Il Notebook ValidateRecoveryStep controlla, nel modello della rete, che siano soddisfatte le condizioni necessarie per ogni passaggio e ne registra l’esito. La Data Pipeline MilanoEmergencyRecovery coordina le attività: richiama i Notebook e gestisce quali passaggi eseguire in sequenza o in parallelo. L’ordine corretto dipende dai collegamenti della rete, non dalla sola possibilità tecnica di avviare più attività contemporaneamente. Il Notebook AllocateEmergencyPower confronta invece come distribuire l’energia disponibile tra quartieri e servizi essenziali, secondo l’obiettivo che sceglieremo.' },
  { title: 'Decidere che cosa può partire', icon: ShieldCheck,
    items: lessons.boss.options.A.items.filter(item => item.kind !== 'Lakehouse'),
    role: 'Quando i segnali soddisfano una condizione di allarme, l’Activator BlackoutCommander la rileva e attiva la risposta configurata: per esempio, inviare una notifica oppure avviare la Data Pipeline MilanoContainment. La pipeline coordina le attività previste dal piano. Il Notebook ValidateActionPolicy verifica quali azioni sono ammesse, quali richiedono un’approvazione e come registrarne gli esiti, secondo le regole che avremo definito. Questi controlli sono logica applicativa che costruiamo nel Notebook: Activator rileva la condizione, ma non stabilisce da solo se un intervento sulla rete sia sicuro o autorizzato. Anche ricevere una notifica è diverso dall’approvare un’azione. Nel round finale decideremo dove porre il confine: quali interventi far partire automaticamente e quali lasciare in attesa di una decisione umana, considerando urgenza, conseguenze e possibilità di tornare indietro.' },
];

export function MissionBriefing({ onEnter }: { onEnter: () => void }) {
  return <section aria-label="Briefing di missione" className="space-y-600">
    <div className="mission-briefing-hero rounded-3xl border border-primary/30 bg-card p-600 lg:p-800">
      <MilanoSkyline className="briefing-city" />
      <div className="mission-briefing-copy">
        <p className="mb-300 flex items-center gap-200 text-300 font-semibold uppercase tracking-widest text-primary"><MapPin aria-hidden className="icon-size-300" />Milano · Sala operativa dati</p>
        <h1 className="font-heading text-hero-900 font-bold leading-hero-900">La città si spegne.<br />Le decisioni cominciano qui.</h1>
        <p className="mt-400 text-500 leading-500">Nel gioco siete la squadra dati della sala operativa. Una rete elettrica instabile mette sotto pressione ospedali, trasporti e quartieri. Per coordinare il ripristino servono informazioni affidabili, non soltanto più velocità.</p>
        <button type="button" onClick={onEnter} className="mission-primary-action mt-600">
          Entra nella Control Room<ArrowRight aria-hidden className="icon-size-300" />
        </button>
      </div>
    </div>

    <div className="grid gap-400 lg:grid-cols-3">
      <article className="rounded-2xl border bg-card p-600">
        <Users aria-hidden className="mb-300 icon-size-500 text-primary" />
        <h2 className="text-500 font-semibold">Chi siamo</h2>
        <p className="mt-300 leading-400">Una squadra che trasforma segnali in decisioni: interpreta la telemetria, verifica le dipendenze e delimita l’automazione. Sarete voi a scegliere: vincerà l’opzione più votata e insieme ne scopriremo le conseguenze.</p>
      </article>
      <article className="rounded-2xl border bg-card p-600">
        <MapPin aria-hidden className="mb-300 icon-size-500 text-primary" />
        <h2 className="text-500 font-semibold">Dove ci troviamo</h2>
        <p className="mt-300 leading-400">Siamo a Milano. La rete elettrica mostra i primi segni di instabilità: alcuni quartieri restano al buio e il problema rischia di estendersi a ospedali, metropolitana e servizi essenziali. Dalla sala operativa dobbiamo capire che cosa sta succedendo e coordinare gli interventi prima che il blackout si allarghi.</p>
      </article>
      <article className="rounded-2xl border bg-card p-600">
        <ShieldCheck aria-hidden className="mb-300 icon-size-500 text-primary" />
        <h2 className="text-500 font-semibold">La nostra missione</h2>
        <p className="mt-300 leading-400">Proteggere i servizi essenziali, mantenere dati attendibili e scegliere interventi sostenibili. Con Microsoft Fabric raccoglieremo i segnali della rete tramite Eventstream, li analizzeremo nell’Eventhouse e useremo Notebook e Data Pipeline per preparare e coordinare gli interventi. Consumo, tempestività e rischio vanno valutati insieme: nessun indicatore decide da solo.</p>
      </article>
    </div>

    <section aria-label="Architettura Fabric di riferimento" className="space-y-400">
      <div>
        <p className="mb-200 text-300 font-semibold uppercase tracking-widest text-primary">Gli strumenti della sala operativa</p>
        <h2 className="font-heading text-hero-800 font-semibold">Una piattaforma. Responsabilità diverse.</h2>
        <p className="mt-300 text-400 leading-400 text-muted-foreground">La sala operativa si basa su Microsoft Fabric e collega raccolta dei segnali, analisi e coordinamento degli interventi. Eventstream riceve la telemetria dei sensori e la invia all’Eventhouse: il database KQL contiene le tabelle e le viste che analizziamo con il KQL Queryset. Nel Lakehouse conserviamo le informazioni sui componenti della rete elettrica, sui collegamenti da cui dipendono ospedali e trasporti e sui piani di ripristino. I Notebook usano questi dati per preparare gli interventi; le Data Pipeline ne coordinano l’esecuzione. Activator rileva le condizioni di allarme e attiva le azioni configurate. In ogni round sceglieremo come usare questi item: quali dati conservare, di quali segnali fidarci, come ordinare gli interventi e dove richiedere un’approvazione umana.</p>
      </div>
      <div className="grid gap-400 lg:grid-cols-2">{stations.map(({ title, icon: Icon, items, role }, index) =>
        <article key={title} className="rounded-2xl border bg-card p-600">
          <div className="flex items-center gap-300"><Icon aria-hidden className="icon-size-400 shrink-0 text-primary" /><h3 className="text-500 font-semibold"><span className="mr-200 font-numeric text-primary">0{index + 1}</span>{title}</h3></div>
          <p className="mt-400 leading-400">{role}</p>
          <ul className="mt-400 flex flex-wrap gap-200">{items.map(item => <li key={item.name} className="max-w-full rounded-xl border bg-muted px-300 py-200 text-300">
            <span className="font-semibold text-primary">{item.kind}</span><span className="block break-words font-monospace">{item.name}</span>
          </li>)}</ul>
        </article>)}</div>
    </section>

    <section aria-label="Come si gioca" className="rounded-2xl border border-primary/30 bg-primary/10 p-600">
      <h2 className="text-500 font-semibold">Cinque decisioni, una città da tenere in piedi</h2>
      <ol className="mt-400 grid list-inside list-decimal gap-400 lg:grid-cols-3">
        <li>In ogni round scopriamo che cosa sta succedendo a Milano, quali servizi sono coinvolti e quale problema dobbiamo risolvere. La scena animata accompagna il racconto e può essere riprodotta o avanzata un passaggio alla volta.</li>
        <li>Confrontiamo tre strategie e gli strumenti Fabric che useremmo per realizzarle. Votiamo, scegliamo l’opzione più votata e ne osserviamo le conseguenze. Il tempo del round parte solo quando premiamo Riprendi.</li>
        <li>Dopo la scelta analizziamo tutte e tre le alternative: quali item selezionare, come configurarli e quali compromessi comportano. Nel Capacity Lab confrontiamo il lavoro di elaborazione, misurato in CU, e i dati da conservare nello storage.</li>
      </ol>
      <p className="mt-400 text-300 text-muted-foreground">Puoi rivedere il briefing e le spiegazioni senza perdere le decisioni o il punteggio. La navigazione e i controlli della scena mettono in pausa il tempo del round; per farlo ripartire serve il comando Riprendi.</p>
    </section>
  </section>;
}
