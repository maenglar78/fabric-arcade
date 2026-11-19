import { intervalSeconds, summarizeCu } from './teaching';
import type { OptionId, RoundId } from './game';

export const capacityReference = { sku: 'F32', cu: 32 } as const;
export const timepointSeconds = 30;
export const storageHorizonDays = 30;

export function capacitySummary(profile: readonly number[]) {
  const { peak, total } = summarizeCu(profile);
  const duration = profile.length * intervalSeconds;
  const samples = Array.from({ length: profile.length / 3 }, (_, index) => {
    const mean = profile.slice(index * 3, index * 3 + 3).reduce((sum, cu) => sum + cu, 0) / 3;
    return { seconds: (index + 1) * timepointSeconds, utilization: mean / capacityReference.cu * 100 };
  });
  return {
    total, duration, peakCu10s: peak, samples,
    averagePercent: total / duration / capacityReference.cu * 100,
    peakPercent30s: Math.max(...samples.map(sample => sample.utilization)),
  };
}

interface StoredDataset { name: string; dailyGb: number; retentionDays: number }
export const storageModels: Record<OptionId, readonly StoredDataset[]> = {
  A: [
    { name: 'GridIngress', dailyGb: 100, retentionDays: 0 },
    { name: 'GridClean', dailyGb: 25, retentionDays: 7 },
    { name: 'GridOperational', dailyGb: 23.25, retentionDays: 7 },
  ],
  B: [
    { name: 'GridRaw', dailyGb: 100, retentionDays: 30 },
    { name: 'GridNormalized', dailyGb: 25, retentionDays: 7 },
    { name: 'GridOperational', dailyGb: 23.25, retentionDays: 7 },
  ],
  C: [
    { name: 'GridIngress', dailyGb: 100, retentionDays: 1 },
    { name: 'GridNormalized', dailyGb: 25, retentionDays: 1 },
    { name: 'Grid10s', dailyGb: 2, retentionDays: 30 },
    { name: 'GridCritical', dailyGb: 5, retentionDays: 30 },
  ],
};

export function projectStorage(option: OptionId, day: number): number {
  if (!Number.isInteger(day) || day < 0) throw new RangeError('Storage day must be a nonnegative integer');
  return storageModels[option].reduce((sum, dataset) => sum + dataset.dailyGb * Math.min(day, dataset.retentionDays), 0);
}

interface StorageLesson { keep: string; tradeoff: string }
export const storageLessons: Record<RoundId, Record<OptionId, StorageLesson>> = {
  round_1: {
    A: { keep: 'Conserviamo per sette giorni GridClean, con gli eventi riportati a un formato comune, e GridOperational, la vista che elimina le copie dal risultato operativo. I messaggi originali attraversano GridIngress senza restare in un archivio persistente.', tradeoff: 'Possiamo consultare il dato preparato, ma non il contenuto e gli orari originali di ogni copia ricevuta. Questa scelta di conservazione non permette una ricostruzione completa di ciò che è arrivato durante l’incidente.' },
    B: { keep: 'Conserviamo per trenta giorni GridRaw, la tabella dei messaggi originali, e per sette giorni GridNormalized e la vista GridOperational. Ogni tabella o vista ha una retention distinta, cioè un proprio periodo di conservazione.', tradeoff: 'L’archivio originale permette di verificare le prove e ripetere le trasformazioni con regole diverse. La durata di conservazione deve coprire il periodo in cui prevediamo di analizzare l’incidente; il grafico mostra gli effetti delle ipotesi adottate.' },
    C: { keep: 'Conserviamo per un giorno GridIngress e GridNormalized. Per trenta giorni restano Grid10s, il riepilogo per intervalli di dieci secondi, e GridCritical, il dettaglio dei componenti classificati come critici.', tradeoff: 'Dopo la scadenza delle tabelle di partenza possiamo ancora leggere gli andamenti e gli eventi critici. Non possiamo però risalire da un conteggio o da una media a tutti i singoli eventi degli altri componenti.' },
  },
  round_2: {
    A: { keep: 'La query legge gli eventi già presenti in GridTelemetry e restituisce la sorgente con più letture recenti. Non scrive una seconda tabella della telemetria: i dati originali restano soggetti ai propri tempi di conservazione.', tradeoff: 'Cambiare il criterio di diagnosi non cambia automaticamente i dati archiviati. Se vogliamo conservare il risultato della scelta dobbiamo stabilire quali informazioni salvare e per quanto tempo.' },
    B: { keep: 'Leggiamo lo storico esistente per calcolare ReliabilityScorePct, la percentuale di letture con stato OK. Nella configurazione descritta il punteggio è un risultato della query, non una tabella aggiuntiva mantenuta nel database.', tradeoff: 'Per ripetere la diagnosi in seguito potremmo salvare punteggi, periodo esaminato e versione della regola. Sarebbe una scelta ulteriore, con un volume e un periodo di conservazione da definire.' },
    C: { keep: 'Cerchiamo conferme negli stessi eventi già archiviati. Le informazioni sulla provenienza descrivono quali sensori condividono un’origine: non richiedono di creare una copia completa della telemetria per ogni fonte.', tradeoff: 'Anche le segnalazioni discordanti sono utili per ricostruire perché abbiamo accettato o scartato un allarme. Decidiamo per quanto conservarle in base alla possibilità di verificare la diagnosi dopo l’emergenza.' },
  },
  round_3: {
    A: { keep: 'Nel Lakehouse conserviamo asset_dependencies, con i collegamenti della rete, recovery_plans, con il piano ordinato, e recovery_runs, con gli esiti dei controlli. I passaggi leggono gli stessi dati di ingresso, senza copiarli a ogni attività.', tradeoff: 'Lo spazio occupato dipende da quanti piani produciamo, dal dettaglio degli esiti e da quanto a lungo teniamo lo storico delle verifiche. Eseguire i passaggi uno dopo l’altro non elimina questi dati.' },
    B: { keep: 'Le tre iterazioni del piano leggono gli stessi dati nel Lakehouse. Registriamo piani ed esiti per ciascuna esecuzione: non creiamo tre Lakehouse né tre copie complete dei dati di ingresso.', tradeoff: 'Eseguire più attività insieme può concentrare l’elaborazione nello stesso momento. Lo storage dipende invece dai risultati, dalle copie e dai dati intermedi che scegliamo di salvare; questo esempio non introduce copie aggiuntive.' },
    C: { keep: 'In recovery_plans salviamo il piano che privilegia i servizi essenziali; in recovery_runs gli esiti e i passaggi rinviati. Manteniamo il riferimento alla versione dei collegamenti usata per costruirlo.', tradeoff: 'Dare priorità a un servizio non determina da solo il volume archiviato. Lo storico deve permettere di spiegare sia ciò che è stato ripristinato sia ciò che abbiamo deciso di lasciare in attesa.' },
  },
  round_4: {
    A: { keep: 'Gli stessi dati di ingresso restano nel Lakehouse. In recovery_allocations salviamo il piano population, che privilegia i cittadini serviti, insieme a budget energetico, vincoli e versione dei dati usati.', tradeoff: 'Il numero di cittadini alimentati non è una misura dei GB. Per valutare lo spazio servono il numero di piani salvati, il dettaglio di ciascun risultato e il periodo di conservazione delle versioni precedenti.' },
    B: { keep: 'Nella stessa tabella recovery_allocations salviamo il piano critical-services, i valori di priorità assegnati ai servizi essenziali e i vincoli rispettati. Non duplichiamo le tabelle di ingresso per cambiare obiettivo.', tradeoff: 'Un criterio di scelta diverso non implica da solo un diverso volume di dati. Se salviamo anche risultati intermedi o punti di ripartenza del calcolo, dobbiamo decidere esplicitamente quali mantenere e per quanto tempo.' },
    C: { keep: 'Salviamo il piano resilience, che considera la fragilità della rete, insieme ai pesi del modello, ai collegamenti esaminati e alla versione dei dati. Queste informazioni permettono di ripetere e spiegare il confronto.', tradeoff: 'Lo storico serve a confrontare gli obiettivi e motivare le rinunce. Il periodo di conservazione dipende da quanto a lungo dobbiamo verificare le decisioni, non dal consumo CU del Notebook.' },
  },
  boss: {
    A: { keep: 'Conserviamo l’elenco delle azioni e lo storico action_audit: quale regola è scattata, quali parametri sono stati usati, quali controlli sono passati e che cosa è successo. Registriamo anche gli eventuali tentativi di annullare gli effetti.', tradeoff: 'L’esecuzione automatica deve restare verificabile. Per gli interventi irreversibili è particolarmente importante poter risalire ai segnali, alle autorizzazioni e alle condizioni che hanno portato alla decisione.' },
    B: { keep: 'Nel Lakehouse manteniamo action_catalog, l’elenco delle azioni e dei requisiti; action_requests, le richieste in attesa di approvazione; e action_audit, lo storico di azioni ammesse, rifiutate e rinviate.', tradeoff: 'Una richiesta in attesa è una registrazione della decisione, non una seconda copia di tutti gli eventi. Conserviamo prove, approvazioni e verifiche di annullamento per poter ricostruire il percorso di autorizzazione.' },
    C: { keep: 'Conserviamo la raccomandazione, l’identità di chi approva, la decisione, i tempi e gli esiti. La notifica Teams o email informa il destinatario; l’approvazione deve essere raccolta, verificata e registrata separatamente.', tradeoff: 'Anche una decisione umana deve lasciare una traccia consultabile e protetta. Stabiliamo quali prove servono e chi può accedervi, senza dedurre il volume archiviato dal livello di automazione.' },
  },
};
