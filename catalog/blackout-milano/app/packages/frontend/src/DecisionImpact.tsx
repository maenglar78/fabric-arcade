import { useMemo } from 'react';
import type { OptionId, RoundId } from './game';
import { lessons } from './teaching';
import { capacitySummary, projectStorage, storageHorizonDays } from './capacity-model';
import { ArchitectureImage } from './ArchitectureImage';

interface ImpactOption {
  id: string;
  points: number;
  label: string;
  requirementsMatch?: string[];
}

interface DecisionImpactProps {
  roundId: RoundId;
  requirements: readonly string[];
  options: readonly ImpactOption[];
  selectedOption: OptionId;
  showArchitecture?: boolean;
}

const matchLabels: Record<string, { label: string; className: string }> = {
  yes: { label: '✓', className: 'border-primary/40 bg-primary/10 text-primary' },
  partial: { label: '△', className: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300' },
  no: { label: '✕', className: 'border-destructive/40 bg-destructive/10 text-destructive' },
};

export function DecisionImpact({ roundId, requirements, options, selectedOption, showArchitecture = false }: DecisionImpactProps) {
  const summaries = useMemo(() => options.map(option => {
    const lesson = lessons[roundId]?.options[option.id as OptionId];
    const capacity = lesson ? capacitySummary(lesson.cu) : null;
    const storageGb = roundId === 'round_1'
      ? projectStorage(option.id as OptionId, storageHorizonDays)
      : null;
    return { option, capacity, storageGb };
  }), [roundId, options]);

  const maxCu = Math.max(...summaries.map(row => row.capacity?.total ?? 0), 1);
  const maxStorage = Math.max(...summaries.map(row => row.storageGb ?? 0), 1);

  return <section className="space-y-500" aria-label="Confronto delle conseguenze">
    <div className="grid gap-400 lg:grid-cols-[1.25fr_1fr]">
      <div className="rounded-2xl border bg-card p-500">
        <p className="text-300 font-semibold uppercase tracking-widest text-primary">Tre alternative · impatto sintetico</p>
        <div className="mt-400 space-y-400">
          {summaries.map(row => {
            const cuWidth = row.capacity ? Math.max(8, row.capacity.total / maxCu * 100) : 0;
            const storageWidth = row.storageGb !== null ? Math.max(8, row.storageGb / maxStorage * 100) : 0;
            return <article key={row.option.id} className={`rounded-xl border p-400 ${row.option.id === selectedOption ? 'border-primary bg-primary/10' : 'border-border'}`}>
              <div className="flex items-center justify-between gap-300">
                <div><span className="mr-300 inline-flex rounded-lg bg-muted px-300 py-200 font-numeric font-bold text-primary">{row.option.id}</span>
                  <span className="text-400 font-semibold">{row.option.points} punti</span></div>
                {row.option.id === selectedOption && <span className="text-300 font-semibold text-primary">Scelta</span>}
              </div>
              {row.capacity && <div className="mt-400">
                <div className="mb-200 flex justify-between gap-300 text-300 text-muted-foreground">
                  <span>Elaborazione · CU(s)</span><span className="font-numeric">{row.capacity.total.toLocaleString('it-IT', { maximumFractionDigits: 0 })}</span>
                </div>
                <div className="h-200 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${cuWidth}%` }} /></div>
              </div>}
              {row.storageGb !== null && <div className="mt-400">
                <div className="mb-200 flex justify-between gap-300 text-300 text-muted-foreground">
                  <span>Storage logico · giorno 30</span><span className="font-numeric">{row.storageGb.toLocaleString('it-IT', { maximumFractionDigits: 2 })} GB</span>
                </div>
                <div className="h-200 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-amber-500" style={{ width: `${storageWidth}%` }} /></div>
              </div>}
            </article>;
          })}
        </div>
      </div>
      <div className="rounded-2xl border bg-card p-500">
        <p className="text-300 font-semibold uppercase tracking-widest text-primary">Risposta selezionata</p>
        <p className="mt-300 font-heading text-700 font-semibold">Risposta {selectedOption}</p>
        {roundId === 'round_1'
          ? <p className="mt-400 text-400 leading-400 text-muted-foreground">Il punteggio premia la ricostruibilità, non il minimo consumo. Confronta punti, lavoro Fabric e dati conservati separatamente.</p>
          : <p className="mt-400 text-400 leading-400 text-muted-foreground">Il consumo e la conservazione sono indicazioni didattiche. Il dettaglio dello storage richiede dimensione dei dati, frequenza e retention; per gli altri round non vengono inventati numeri arbitrari.</p>}
        <p className="mt-400 text-300 leading-300 text-muted-foreground">CU(s) = lavoro totale ipotizzato su 120 secondi. A, B e C sono scenari alternativi, non carichi che si sommano.</p>
      </div>
    </div>

    {summaries.some(row => row.option.requirementsMatch) && <div className="overflow-auto rounded-2xl border bg-card">
      <table className="w-full text-left text-400">
        <caption className="p-400 text-left font-semibold">Requisiti · perché la risposta ha più o meno punti</caption>
        <thead className="bg-muted">
          <tr>
            <th className="p-400">Requisito</th>
            {summaries.map(row => <th key={row.option.id} className="p-400 text-center">{row.option.id}</th>)}
          </tr>
        </thead>
        <tbody>
          {requirements.map((requirement, index) => <tr key={requirement} className="border-t">
            <th className="p-400 align-top font-medium">{requirement}</th>
            {summaries.map(row => {
              const state = row.option.requirementsMatch?.[index] ?? 'partial';
              const match = matchLabels[state] ?? matchLabels.partial;
              return <td key={row.option.id} className="p-400 text-center">
                <span aria-label={state === 'yes' ? 'soddisfatto' : state === 'partial' ? 'parzialmente soddisfatto' : 'non soddisfatto'}
                  className={`inline-flex h-700 w-700 items-center justify-center rounded-full border font-numeric font-bold ${match.className}`}>{match.label}</span>
              </td>;
            })}
          </tr>)}
        </tbody>
      </table>
      <p className="border-t px-400 py-300 text-300 text-muted-foreground">✓ soddisfa · △ soltanto in parte · ✕ non soddisfa</p>
    </div>}

    {showArchitecture && <ArchitectureImage roundId={roundId} optionId={selectedOption} />}
  </section>;
}
