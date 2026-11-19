import { useMemo, useState } from 'react';
import { VegaVisual, useCssTheme, type VisualizationSpec } from '@microsoft/fabric-visuals';
import type { DataTable } from '@microsoft/fabric-visuals-core';
import { options, type OptionId, type RoundId } from './game';
import { intervalSeconds, lessons } from './teaching';
import { capacityReference, capacitySummary, projectStorage, storageHorizonDays, storageLessons, storageModels } from './capacity-model';

const utilizationSpec: VisualizationSpec = {
  $schema: 'https://vega.github.io/schema/vega-lite/v6.json',
  width: 'container',
  height: 'container',
  layer: [
    {
      mark: { type: 'bar' },
      encoding: {
        x: { field: 'seconds', type: 'ordinal', title: 'Fine intervallo di 30 s', sort: 'ascending' },
        xOffset: { field: 'strategy', sort: ['A', 'B', 'C'] },
        y: { field: 'utilization', type: 'quantitative', title: 'Utilizzo CU (%) · F32', scale: { zero: true } },
        color: { field: 'strategy', type: 'nominal', title: 'Risposta', sort: ['A', 'B', 'C'], legend: { orient: 'bottom', direction: 'horizontal', columns: 3 } },
        tooltip: [
          { field: 'strategy', type: 'nominal', title: 'Risposta' },
          { field: 'seconds', type: 'ordinal', title: 'Secondi' },
          { field: 'utilization', type: 'quantitative', title: 'Utilizzo CU (%)', format: '.2f' },
        ],
      },
    },
    {
      transform: [{ aggregate: [{ op: 'max', field: 'utilization', as: 'maximum' }] }],
      mark: { type: 'rule', strokeDash: [6, 4] },
      encoding: { y: { datum: 100, type: 'quantitative' }, tooltip: { value: '100% = 32 CU' } },
    },
  ],
};

const cumulativeSpec: VisualizationSpec = {
  $schema: 'https://vega.github.io/schema/vega-lite/v6.json',
  width: 'container',
  height: 'container',
  mark: { type: 'line', point: true },
  encoding: {
    x: { field: 'seconds', type: 'quantitative', title: 'Fine intervallo (s)' },
    y: { field: 'cumulative', type: 'quantitative', title: 'CU(s) cumulativi', scale: { zero: true } },
    color: { field: 'strategy', type: 'nominal', title: 'Risposta', sort: ['A', 'B', 'C'], legend: { orient: 'bottom', direction: 'horizontal', columns: 3 } },
    tooltip: [
      { field: 'strategy', type: 'nominal', title: 'Risposta' },
      { field: 'seconds', type: 'quantitative', title: 'Secondi' },
      { field: 'cumulative', type: 'quantitative', title: 'CU(s)' },
    ],
  },
};

const storageSpec: VisualizationSpec = {
  $schema: 'https://vega.github.io/schema/vega-lite/v6.json',
  width: 'container',
  height: 'container',
  mark: { type: 'line', point: true },
  encoding: {
    x: { field: 'day', type: 'quantitative', title: 'Giorno', axis: { tickMinStep: 1 } },
    y: { field: 'gb', type: 'quantitative', title: 'Volume logico conservato (GB)', scale: { zero: true } },
    color: { field: 'strategy', type: 'nominal', title: 'Risposta', sort: ['A', 'B', 'C'], legend: { orient: 'bottom', direction: 'horizontal', columns: 3 } },
    tooltip: [
      { field: 'strategy', type: 'nominal', title: 'Risposta' },
      { field: 'day', type: 'quantitative', title: 'Giorno' },
      { field: 'gb', type: 'quantitative', title: 'GB logici', format: '.2f' },
    ],
  },
};

const number = (value: number) => value.toLocaleString('it-IT', { maximumFractionDigits: 2 });
const sources = [
  { url: 'https://learn.microsoft.com/en-us/fabric/enterprise/metrics-app-compute-page', supports: 'utilizzo CU, timepoint di 30 secondi, durata e tempo di elaborazione; smoothing e throttling della capacità reale.' },
  { url: 'https://learn.microsoft.com/en-us/fabric/enterprise/metrics-app-storage-page', supports: 'monitoraggio storage su 30 giorni e distinzione tra volume corrente e fatturabile.' },
  { url: 'https://learn.microsoft.com/en-us/fabric/enterprise/licenses', supports: 'la SKU F32 offre 32 Capacity Units; CU non equivale a percentuale CPU.' },
];

export function CapacityLab({ roundId, optionId }: { roundId: RoundId; optionId: OptionId }) {
  const theme = useCssTheme();
  const [selected, setSelected] = useState(false);
  const summaries = options.map(option => ({ option, ...capacitySummary(lessons[roundId].options[option].cu) }));
  const summary = capacitySummary(lessons[roundId].options[optionId].cu);
  const storage = storageLessons[roundId][optionId];
  const utilization = useMemo<DataTable>(() => ({
    columns: [
      { name: 'strategy', displayName: 'Risposta' }, { name: 'seconds', displayName: 'Secondi' },
      { name: 'utilization', displayName: 'Utilizzo CU (%)' },
    ],
    rows: options.flatMap(option => capacitySummary(lessons[roundId].options[option].cu).samples.map(sample =>
      [option, sample.seconds, sample.utilization])),
  }), [roundId]);
  const cumulative = useMemo<DataTable>(() => ({
    columns: [
      { name: 'strategy', displayName: 'Risposta' }, { name: 'seconds', displayName: 'Secondi' },
      { name: 'cumulative', displayName: 'CU(s)' },
    ],
    rows: options.flatMap(option => {
      let total = 0;
      return lessons[roundId].options[option].cu.map((rate, index) => {
        total += rate * intervalSeconds;
        return [option, (index + 1) * intervalSeconds, total];
      });
    }),
  }), [roundId]);
  const storageData = useMemo<DataTable>(() => ({
    columns: [
      { name: 'strategy', displayName: 'Risposta' }, { name: 'day', displayName: 'Giorno' },
      { name: 'gb', displayName: 'GB logici' },
    ],
    rows: options.flatMap(option => Array.from({ length: storageHorizonDays + 1 }, (_, day) =>
      [option, day, projectStorage(option, day)])),
  }), []);
  const cards = [
    ['SKU di riferimento', `${capacityReference.sku} · ${capacityReference.cu} CU`],
    ['CU(s)', number(summary.total)],
    ['Utilizzo medio', `${number(summary.averagePercent)}%`],
    ['Picco medio su 30 s', `${number(summary.peakPercent30s)}%`],
    ['Durata', `${summary.duration} s`],
  ];

  return <section className="space-y-600" aria-label="Capacity Lab">
    <div className="rounded-2xl border border-primary/40 bg-primary/10 p-600">
      <p className="font-semibold text-primary">CAPACITY LAB · COMPUTE E STORAGE SIMULATI</p>
      <h2 className="mt-400 font-heading text-600 font-semibold leading-600">{lessons[roundId].principle}</h2>
      <p className="mt-400 text-300 text-muted-foreground">Confrontiamo due aspetti della stessa decisione: il lavoro di elaborazione richiesto agli item Fabric e i dati che scegliamo di conservare. I grafici si ispirano alla Fabric Capacity Metrics app e mostrano 120 secondi su una capacità di riferimento F32, pari a 32 CU. Sono valori didattici, non consumi misurati né stime di costo. A, B e C sono scenari alternativi: non si sommano.</p>
    </div>
    <section className="space-y-400" aria-label={`Metriche della risposta ${optionId}`}>
      <h3 className="font-heading text-500 font-semibold">Risposta {optionId} · compute</h3>
      <dl className="grid gap-400 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map(([label, value]) => <div key={label} className="rounded-xl border bg-card p-400">
          <dt className="text-300 text-muted-foreground">{label}</dt>
          <dd className="mt-300 font-numeric text-600 font-semibold">{value}</dd>
        </div>)}
      </dl>
      <p className="text-300 leading-400 text-muted-foreground">Le CU, Capacity Units, esprimono le risorse di elaborazione della capacità: non sono la percentuale di utilizzo di una CPU né l’energia disponibile a Milano. La media descrive l’intera finestra; il picco evidenzia l’intervallo più intenso. Il totale CU(s) misura invece il lavoro accumulato nel tempo.</p>
    </section>
    <div className="grid gap-600 lg:grid-cols-2">
      <div className="flex h-chart flex-col rounded-2xl border bg-card p-600">
        <h3 className="mb-400 font-heading text-500">Utilizzo CU (%) · limite F32 al 100%</h3>
        <div className="flex min-h-0 flex-1 flex-col">
          <VegaVisual spec={utilizationSpec} data={utilization} theme={theme}
            onInteraction={events => setSelected(events.some(event => event.action === 'select'))} />
        </div>
      </div>
      <div className="flex h-chart flex-col rounded-2xl border bg-card p-600">
        <h3 className="mb-400 font-heading text-500">Consumo cumulativo · CU(s)</h3>
        <div className="flex min-h-0 flex-1 flex-col">
          <VegaVisual spec={cumulativeSpec} data={cumulative} theme={theme}
            onInteraction={events => setSelected(events.some(event => event.action === 'select'))} />
        </div>
      </div>
    </div>
    <p className="text-300 text-muted-foreground" aria-live="polite">
      {selected ? 'Hai selezionato un punto del grafico. Clicca di nuovo per cancellare la selezione e confrontare gli altri valori.' : 'Le colonne mostrano quando si concentra il lavoro; le linee mostrano quanto lavoro si accumula. Confronta anche la tabella: un consumo inferiore non basta se la strategia non soddisfa il requisito del round.'}
    </p>
    <details className="rounded-xl border p-400 text-300">
      <summary className="cursor-pointer font-semibold">Come leggere compute e limite</summary>
      <p className="mt-400">CU non significa CPU. Nel nostro modello Utilizzo = CU medi / 32 × 100: 16 CU medie corrispondono al 50% del riferimento F32. Ogni colonna raggruppa tre campioni di 10 secondi in un intervallo di 30 secondi, chiamato timepoint. Il picco percentuale è la più alta di queste medie; il picco originale su 10 secondi resta nella tabella e può raccontare un’intensità diversa.</p>
      <p className="mt-400">CU(s) = somma(CU medi × 10 s). Per esempio, 8 CU medie per 10 secondi producono 80 CU(s). La linea cumulativa somma il lavoro fino a quel momento; il valore finale è il totale dei 120 secondi, non una durata aggiuntiva né una misura in euro.</p>
      <p className="mt-400">La capacità reale gestisce anche distribuzione del consumo nel tempo, chiamata smoothing, eventuale riporto del consumo sui periodi successivi, limitazione delle richieste, chiamata throttling, e aumento automatico delle risorse, chiamato autoscale. Qui questi meccanismi non sono modellati; non separiamo neppure lavoro interattivo e in background perché i profili non lo descrivono. Per questo la sola linea del 100% non permette di dedurre se una capacità reale rallenterebbe le richieste.</p>
    </details>
    <div className="overflow-auto rounded-2xl border bg-card">
      <table className="w-full text-left text-400">
        <caption className="p-400 text-left font-semibold">Riepilogo compute · profili simulati</caption>
        <thead className="bg-muted"><tr>
          <th className="p-400">Risposta</th><th className="p-400">Media (%)</th><th className="p-400">Picco 30 s (%)</th>
          <th className="p-400">Picco 10 s (CU)</th><th className="p-400">Totale CU(s)</th>
        </tr></thead>
        <tbody>{summaries.map(row => <tr key={row.option} className={`border-t ${row.option === optionId ? 'bg-primary/10' : ''}`}>
          <th className="p-400">{row.option}</th><td className="p-400 font-numeric">{number(row.averagePercent)}</td>
          <td className="p-400 font-numeric">{number(row.peakPercent30s)}</td>
          <td className="p-400 font-numeric">{number(row.peakCu10s)}</td><td className="p-400 font-numeric">{number(row.total)}</td>
        </tr>)}</tbody>
      </table>
    </div>
    <section className="space-y-400 rounded-2xl border bg-card p-600" aria-label={`Storage della risposta ${optionId}`}>
      <p className="text-300 font-semibold text-primary">STORAGE · COSA CONSERVIAMO E PERCHÉ</p>
      <h3 className="font-heading text-500 font-semibold">Risposta {optionId} · dati, storia e prove</h3>
      <p>{storage.keep}</p>
      <p className="text-muted-foreground">{storage.tradeoff}</p>
      {roundId === 'round_1' ? <>
        <div className="flex h-chart flex-col rounded-xl border p-400">
          <h4 className="mb-400 font-heading text-500">Volume logico conservato · 30 giorni</h4>
          <div className="flex min-h-0 flex-1 flex-col">
            <VegaVisual spec={storageSpec} data={storageData} theme={theme} />
          </div>
        </div>
        <details className="rounded-xl border p-400 text-300">
          <summary className="cursor-pointer font-semibold">Ipotesi di storage e retention · risposta {optionId}</summary>
          <p className="mt-400">La retention è il periodo per cui scegliamo di conservare un insieme di dati. Il grafico parte da zero e aggiunge ogni giorno i nuovi dati, mentre quelli arrivati prima della finestra di conservazione scadono. Usiamo ipotesi illustrative: 100 GB/giorno di raw, cioè messaggi originali; 25 GB/giorno di dati con formato uniforme; 23,25 GB/giorno dopo l’eliminazione delle copie; 2 GB/giorno di riepiloghi e 5 GB/giorno di dettaglio critico. Non ricaviamo questi volumi dai 28.000 eventi/s: per farlo servirebbe anche la dimensione di ogni evento.</p>
          <ul className="mt-400 space-y-300">{storageModels[optionId].map(dataset => <li key={dataset.name}>
            {dataset.name}: {number(dataset.dailyGb)} GB/giorno, {dataset.retentionDays} giorni di retention.
          </li>)}</ul>
          <p className="mt-400">Per ogni insieme di dati: GB conservati al giorno d = GB/giorno × min(d, retention). Con 25 GB al giorno conservati per sette giorni, dopo sette giorni il modello mantiene 175 GB: ai nuovi ingressi corrisponde la scadenza dei più vecchi. Sommiamo i dati delle tabelle e dei risultati materializzati mantenuti. I CU non determinano questi volumi; retention zero esclude il grezzo dal volume persistente del modello.</p>
          <p className="mt-400">Il grafico rappresenta GB logici ipotizzati, non una misura dello spazio occupato né una fattura. Sono esclusi compressione, indici, cache, spazio aggiuntivo di gestione e tempi effettivi di cancellazione. Nella Metrics app Current storage indica il volume corrente e Billable storage quello fatturabile: i dati cancellati ma ancora recuperabili, chiamati soft-deleted, possono restare fatturabili. Non convertiamo il grafico in prezzi.</p>
        </details>
      </> : <p className="text-300 text-muted-foreground">Non assegniamo GB arbitrari a questa scelta: per calcolarli servono dimensione dei risultati, frequenza delle esecuzioni e retention, cioè periodo di conservazione. Il consumo CU misura il lavoro di elaborazione e non basta a ricavare lo spazio occupato. In un ambiente operativo confronteremmo volume corrente e fatturabile nella pagina Storage della Metrics app.</p>}
    </section>
    <details className="rounded-xl border p-400 text-300">
      <summary className="cursor-pointer font-semibold text-primary">Fonti · metriche, SKU e storage</summary>
      {sources.map(source => <a key={source.url} className="mt-400 block break-all text-primary underline" href={source.url} target="_blank" rel="noreferrer">
        Source: official - {source.url} - supports: {source.supports}
      </a>)}
    </details>
  </section>;
}
