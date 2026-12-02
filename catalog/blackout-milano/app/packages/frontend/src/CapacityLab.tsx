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
        x: { field: 'seconds', type: 'ordinal', title: 'End of 30 s interval', sort: 'ascending' },
        xOffset: { field: 'strategy', sort: ['A', 'B', 'C'] },
        y: { field: 'utilization', type: 'quantitative', title: 'CU utilization (%) · F32', scale: { zero: true } },
        color: { field: 'strategy', type: 'nominal', title: 'Option', sort: ['A', 'B', 'C'], legend: { orient: 'bottom', direction: 'horizontal', columns: 3 } },
        tooltip: [
          { field: 'strategy', type: 'nominal', title: 'Option' },
          { field: 'seconds', type: 'ordinal', title: 'Seconds' },
          { field: 'utilization', type: 'quantitative', title: 'CU utilization (%)', format: '.2f' },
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
    x: { field: 'seconds', type: 'quantitative', title: 'Interval end (s)' },
    y: { field: 'cumulative', type: 'quantitative', title: 'Cumulative CU(s)', scale: { zero: true } },
    color: { field: 'strategy', type: 'nominal', title: 'Option', sort: ['A', 'B', 'C'], legend: { orient: 'bottom', direction: 'horizontal', columns: 3 } },
    tooltip: [
      { field: 'strategy', type: 'nominal', title: 'Option' },
      { field: 'seconds', type: 'quantitative', title: 'Seconds' },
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
    x: { field: 'day', type: 'quantitative', title: 'Day', axis: { tickMinStep: 1 } },
    y: { field: 'gb', type: 'quantitative', title: 'Retained logical volume (GB)', scale: { zero: true } },
    color: { field: 'strategy', type: 'nominal', title: 'Option', sort: ['A', 'B', 'C'], legend: { orient: 'bottom', direction: 'horizontal', columns: 3 } },
    tooltip: [
      { field: 'strategy', type: 'nominal', title: 'Option' },
      { field: 'day', type: 'quantitative', title: 'Day' },
      { field: 'gb', type: 'quantitative', title: 'Logical GB', format: '.2f' },
    ],
  },
};

const number = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 2 });
const sources = [
  { url: 'https://learn.microsoft.com/en-us/fabric/enterprise/metrics-app-compute-page', supports: 'CU utilization, 30-second timepoints, duration and processing time; real-capacity smoothing and throttling.' },
  { url: 'https://learn.microsoft.com/en-us/fabric/enterprise/metrics-app-storage-page', supports: '30-day storage monitoring and current versus billable volume.' },
  { url: 'https://learn.microsoft.com/en-us/fabric/enterprise/licenses', supports: 'F32 provides 32 Capacity Units; CU is not CPU percentage.' },
];

export function CapacityLab({ roundId, optionId }: { roundId: RoundId; optionId: OptionId }) {
  const theme = useCssTheme();
  const [selected, setSelected] = useState(false);
  const summaries = options.map(option => ({ option, ...capacitySummary(lessons[roundId].options[option].cu) }));
  const summary = capacitySummary(lessons[roundId].options[optionId].cu);
  const storage = storageLessons[roundId][optionId];
  const utilization = useMemo<DataTable>(() => ({
    columns: [
      { name: 'strategy', displayName: 'Option' }, { name: 'seconds', displayName: 'Seconds' },
      { name: 'utilization', displayName: 'CU utilization (%)' },
    ],
    rows: options.flatMap(option => capacitySummary(lessons[roundId].options[option].cu).samples.map(sample =>
      [option, sample.seconds, sample.utilization])),
  }), [roundId]);
  const cumulative = useMemo<DataTable>(() => ({
    columns: [
      { name: 'strategy', displayName: 'Option' }, { name: 'seconds', displayName: 'Seconds' },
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
      { name: 'strategy', displayName: 'Option' }, { name: 'day', displayName: 'Day' },
      { name: 'gb', displayName: 'Logical GB' },
    ],
    rows: options.flatMap(option => Array.from({ length: storageHorizonDays + 1 }, (_, day) =>
      [option, day, projectStorage(option, day)])),
  }), []);
  const cards = [
    ['Reference SKU', `${capacityReference.sku} · ${capacityReference.cu} CU`],
    ['CU(s)', number(summary.total)],
    ['Average utilization', `${number(summary.averagePercent)}%`],
    ['Peak 30 s average', `${number(summary.peakPercent30s)}%`],
    ['Duration', `${summary.duration} s`],
  ];

  return <section className="space-y-600" aria-label="Capacity Lab">
    <div className="rounded-2xl border border-primary/40 bg-primary/10 p-600">
      <p className="font-semibold text-primary">CAPACITY LAB · SYNTHETIC COMPUTE AND STORAGE</p>
      <h2 className="mt-400 font-heading text-600 font-semibold leading-600">{lessons[roundId].principle}</h2>
      <p className="mt-400 text-300 text-muted-foreground">Compare two aspects of the same decision: compute work required by Fabric items and the data you choose to retain. Inspired by the Fabric Capacity Metrics app, the charts show 120 seconds on an F32 reference capacity of 32 CU. All metrics are synthetic, not measured consumption or cost estimates. A, B and C are alternatives: do not add them together.</p>
    </div>
    <section className="space-y-400" aria-label={`Option metrics ${optionId}`}>
      <h3 className="font-heading text-500 font-semibold">Option {optionId} · compute</h3>
      <dl className="grid gap-400 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map(([label, value]) => <div key={label} className="rounded-xl border bg-card p-400">
          <dt className="text-300 text-muted-foreground">{label}</dt>
          <dd className="mt-300 font-numeric text-600 font-semibold">{value}</dd>
        </div>)}
      </dl>
      <p className="text-300 leading-400 text-muted-foreground">CU, Capacity Units, express capacity compute resources: not CPU utilization percentage or energy available in Milano. The average covers the full window; the peak highlights the busiest interval. Total CU(s) measures work accumulated over time.</p>
    </section>
    <div className="grid gap-600 lg:grid-cols-2">
      <div className="flex h-chart flex-col rounded-2xl border bg-card p-600">
        <h3 className="mb-400 font-heading text-500">CU utilization (%) · F32 limit at 100%</h3>
        <div className="flex min-h-0 flex-1 flex-col">
          <VegaVisual spec={utilizationSpec} data={utilization} theme={theme}
            onInteraction={events => setSelected(events.some(event => event.action === 'select'))} />
        </div>
      </div>
      <div className="flex h-chart flex-col rounded-2xl border bg-card p-600">
        <h3 className="mb-400 font-heading text-500">Cumulative consumption · CU(s)</h3>
        <div className="flex min-h-0 flex-1 flex-col">
          <VegaVisual spec={cumulativeSpec} data={cumulative} theme={theme}
            onInteraction={events => setSelected(events.some(event => event.action === 'select'))} />
        </div>
      </div>
    </div>
    <p className="text-300 text-muted-foreground" aria-live="polite">
      {selected ? 'You selected a chart point. Click again to clear the selection and compare other values.' : 'Bars show when work is concentrated; lines show how much work accumulates. Also compare the table: lower consumption is not enough if the strategy fails the round requirement.'}
    </p>
    <details className="rounded-xl border p-400 text-300">
      <summary className="cursor-pointer font-semibold">How to read compute and the limit</summary>
      <p className="mt-400">CU does not mean CPU. In this model, utilization = average CU / 32 × 100: 16 average CU is 50% of the F32 reference. Each bar groups three 10-second samples into a 30-second timepoint. The percentage peak is the highest of these averages; the original 10-second peak remains in the table and may show a different intensity.</p>
      <p className="mt-400">CU(s) = sum(average CU × 10 s). For example, 8 average CU for 10 seconds produces 80 CU(s). The cumulative line adds work up to that point; its final value totals the 120 seconds, not additional duration or a currency amount.</p>
      <p className="mt-400">Real capacity also handles smoothing of consumption over time, carryforward into later periods, request throttling and autoscale. These mechanisms are not modeled here. Interactive and background work are not separated because the profiles do not describe them. The 100% line alone therefore cannot predict whether a real capacity would delay requests.</p>
    </details>
    <div className="overflow-auto rounded-2xl border bg-card">
      <table className="w-full text-left text-400">
        <caption className="p-400 text-left font-semibold">Compute summary · synthetic profiles</caption>
        <thead className="bg-muted"><tr>
          <th className="p-400">Option</th><th className="p-400">Average (%)</th><th className="p-400">Peak 30 s (%)</th>
          <th className="p-400">Peak 10 s (CU)</th><th className="p-400">Total CU(s)</th>
        </tr></thead>
        <tbody>{summaries.map(row => <tr key={row.option} className={`border-t ${row.option === optionId ? 'bg-primary/10' : ''}`}>
          <th className="p-400">{row.option}</th><td className="p-400 font-numeric">{number(row.averagePercent)}</td>
          <td className="p-400 font-numeric">{number(row.peakPercent30s)}</td>
          <td className="p-400 font-numeric">{number(row.peakCu10s)}</td><td className="p-400 font-numeric">{number(row.total)}</td>
        </tr>)}</tbody>
      </table>
    </div>
    <section className="space-y-400 rounded-2xl border bg-card p-600" aria-label={`Option storage ${optionId}`}>
      <p className="text-300 font-semibold text-primary">STORAGE · WHAT TO RETAIN AND WHY</p>
      <h3 className="font-heading text-500 font-semibold">Option {optionId} · data, history and evidence</h3>
      <p>{storage.keep}</p>
      <p className="text-muted-foreground">{storage.tradeoff}</p>
      {roundId === 'round_1' ? <>
        <div className="flex h-chart flex-col rounded-xl border p-400">
          <h4 className="mb-400 font-heading text-500">Retained logical volume · 30 days</h4>
          <div className="flex min-h-0 flex-1 flex-col">
            <VegaVisual spec={storageSpec} data={storageData} theme={theme} />
          </div>
        </div>
        <details className="rounded-xl border p-400 text-300">
          <summary className="cursor-pointer font-semibold">Storage and retention assumptions · option {optionId}</summary>
          <p className="mt-400">Retention is how long a dataset is kept. Starting at zero, the chart adds new data each day while data older than the retention window expires. Illustrative assumptions: 100 GB/day of raw messages; 25 GB/day of normalized data; 23.25 GB/day after deduplication; 2 GB/day of summaries and 5 GB/day of critical detail. These volumes are not derived from 28,000 events/s: that would also require event size.</p>
          <ul className="mt-400 space-y-300">{storageModels[optionId].map(dataset => <li key={dataset.name}>
            {dataset.name}: {number(dataset.dailyGb)} GB/day, {dataset.retentionDays} days of retention.
          </li>)}</ul>
          <p className="mt-400">For each dataset: retained GB on day d = GB/day × min(d, retention). At 25 GB/day retained for seven days, the model holds 175 GB after day seven: new arrivals replace expiring data. Sum retained tables and materialized results. CU does not determine these volumes; zero retention excludes raw data from persistent modeled volume.</p>
          <p className="mt-400">The chart shows assumed logical GB, not measured space or a bill. Compression, indexes, cache, management overhead and actual deletion timing are excluded. In the Metrics app, Current storage is current volume and Billable storage is billable volume: recoverable soft-deleted data can remain billable. The chart is not converted into prices.</p>
        </details>
      </> : <p className="text-300 text-muted-foreground">No arbitrary GB are assigned to this choice: calculation requires result size, execution frequency and retention. CU measures compute work and cannot determine storage space. In an operational environment, compare current and billable volume on the Metrics app Storage page.</p>}
    </section>
    <details className="rounded-xl border p-400 text-300">
      <summary className="cursor-pointer font-semibold text-primary">Sources · metrics, SKU and storage</summary>
      {sources.map(source => <a key={source.url} className="mt-400 block break-all text-primary underline" href={source.url} target="_blank" rel="noreferrer">
        Source: official - {source.url} - supports: {source.supports}
      </a>)}
    </details>
  </section>;
}
