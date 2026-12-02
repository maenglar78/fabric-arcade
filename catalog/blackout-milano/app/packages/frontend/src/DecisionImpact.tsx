import type { OptionId, RoundId } from './game';
import { lessons } from './teaching';
import { capacitySummary, projectStorage, storageHorizonDays } from './capacity-model';
import { roundStories } from './round-stories';

interface ImpactOption {
  id: string;
  points: number;
  label: string;
  work?: string;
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

export function DecisionImpact({ requirements, options, selectedOption, showArchitecture = false }: DecisionImpactProps) {
  return <section className="space-y-500" aria-label="Confronto delle conseguenze">
    <div className="grid gap-400 lg:grid-cols-[1.25fr_1fr]">
      <div className="rounded-2xl border bg-card p-500">
        <p className="text-300 font-semibold uppercase tracking-widest text-primary">Tre alternative · lavoro osservabile</p>
        <div className="mt-400 space-y-400">
          {options.map(option => <article key={option.id} className={`rounded-xl border p-400 ${option.id === selectedOption ? 'border-primary bg-primary/10' : 'border-border'}`}>
              <div className="flex items-center justify-between gap-300">
                <div><span className="mr-300 inline-flex rounded-lg bg-muted px-300 py-200 font-numeric font-bold text-primary">{option.id}</span>
                  <span className="text-400 font-semibold">{option.points} punti</span></div>
                {option.id === selectedOption && <span className="text-300 font-semibold text-primary">Scelta</span>}
              </div>
              <p className="mt-300 text-300 leading-300 text-muted-foreground">{option.work ?? 'Conseguenze qualitative da leggere nel reveal.'}</p>
            </article>)}
        </div>
      </div>
      <div className="rounded-2xl border bg-card p-500">
        <p className="text-300 font-semibold uppercase tracking-widest text-primary">Risposta selezionata</p>
        <p className="mt-300 font-heading text-700 font-semibold">Risposta {selectedOption}</p>
        <p className="mt-400 text-400 leading-400 text-muted-foreground">Il punteggio valuta i requisiti dichiarati. Il contatore descrive lavoro e conseguenze osservabili nel campione, non costo o consumo Fabric.</p>
        <p className="mt-400 text-300 leading-300 text-muted-foreground">Per misurare CU, durata e concorrenza servono run reali e la Fabric Capacity Metrics app. {showArchitecture ? 'Il dettaglio tecnico sottostante resta sintetico.' : ''}</p>
      </div>
    </div>

    {options.some(option => option.requirementsMatch) && <div className="overflow-auto rounded-2xl border bg-card">
      <table className="w-full text-left text-400">
        <caption className="p-400 text-left font-semibold">Requisiti · perché la risposta ha più o meno punti</caption>
        <thead className="bg-muted">
          <tr>
            <th className="p-400">Requisito</th>
            {options.map(option => <th key={option.id} className="p-400 text-center">{option.id}</th>)}
          </tr>
        </thead>
        <tbody>
          {requirements.map((requirement, index) => <tr key={requirement} className="border-t">
            <th className="p-400 align-top font-medium">{requirement}</th>
            {options.map(option => {
              const state = option.requirementsMatch?.[index] ?? 'partial';
              const match = matchLabels[state] ?? matchLabels.partial;
              return <td key={option.id} className="p-400 text-center">
                <span aria-label={state === 'yes' ? 'soddisfatto' : state === 'partial' ? 'parzialmente soddisfatto' : 'non soddisfatto'}
                  className={`inline-flex h-700 w-700 items-center justify-center rounded-full border font-numeric font-bold ${match.className}`}>{match.label}</span>
              </td>;
            })}
          </tr>)}
        </tbody>
      </table>
      <p className="border-t px-400 py-300 text-300 text-muted-foreground">✓ soddisfa · △ soltanto in parte · ✕ non soddisfa</p>
    </div>}
  </section>;
}

const goldenRequirements: Record<RoundId, readonly string[]> = {
  round_1: ['Consistent operational reads', 'Incident reconstruction', 'Reliable time comparison'],
  round_2: ['Recent signal', 'Independent confirmation', 'Explicit trust rule'],
  round_3: ['Respect dependencies', 'Contain cascade risk', 'Verified recovery'],
  round_4: ['Grid continuity', 'Essential services', 'Overall risk'],
  boss: ['Response time', 'Action scope', 'Authorize irreversible actions'],
};

const goldenMatches: Record<RoundId, Record<OptionId, readonly ('yes' | 'partial' | 'no')[]>> = {
  round_1: {
    A: ['yes', 'no', 'yes'],
    B: ['yes', 'yes', 'yes'],
    C: ['partial', 'partial', 'yes'],
  },
  round_2: {
    A: ['yes', 'no', 'no'],
    B: ['yes', 'partial', 'yes'],
    C: ['yes', 'yes', 'yes'],
  },
  round_3: {
    A: ['yes', 'yes', 'yes'],
    B: ['no', 'no', 'partial'],
    C: ['partial', 'partial', 'yes'],
  },
  round_4: {
    A: ['partial', 'partial', 'no'],
    B: ['yes', 'yes', 'partial'],
    C: ['yes', 'yes', 'yes'],
  },
  boss: {
    A: ['yes', 'no', 'no'],
    B: ['yes', 'yes', 'yes'],
    C: ['no', 'yes', 'yes'],
  },
};

export function GoldenDecisionImpact({
  roundId,
  selectedOption,
}: {
  roundId: RoundId;
  selectedOption: OptionId;
}) {
  const optionIds: OptionId[] = ['A', 'B', 'C'];
  const requirements = goldenRequirements[roundId];
  const capacity = optionIds.map(option => ({
    option,
    value: capacitySummary(lessons[roundId].options[option].cu).averagePercent,
  }));
  const storage = roundId === 'round_1'
    ? optionIds.map(option => ({
        option,
        value: projectStorage(option, storageHorizonDays),
      }))
    : null;
  const maxCapacity = Math.max(...capacity.map(item => item.value), 1);
  const maxStorage = storage ? Math.max(...storage.map(item => item.value), 1) : 1;

  return <section className="space-y-500" aria-label="Consequence comparison">
    <div className="grid gap-300 lg:grid-cols-3">{optionIds.map(option => {
      const capacityValue = capacity.find(item => item.option === option)?.value ?? 0;
      const storageValue = storage?.find(item => item.option === option)?.value ?? null;
      return <article key={option} className={`rounded-xl border bg-card p-400 ${option === selectedOption ? 'border-primary bg-primary/10' : ''}`}>
        <div className="flex items-center justify-between gap-300">
          <span className="font-numeric text-600 font-bold text-primary">{option}</span>
          <span className="text-300 font-semibold">{option === selectedOption ? 'Your choice' : 'Alternative'}</span>
        </div>
        <p className="mt-300 text-400 font-semibold leading-400">{roundStories[roundId].optionLabels[option]}</p>
        <div className="mt-400 space-y-200">
          <div className="flex justify-between gap-200 text-200 text-muted-foreground">
            <span className="whitespace-nowrap">Synthetic CU consumption</span><span className="font-numeric">{Math.round(capacityValue / maxCapacity * 100)}%</span>
          </div>
          <div className="h-200 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary" style={{width: `${capacityValue / maxCapacity * 100}%`}} /></div>
          {storageValue !== null && <>
            <div className="flex justify-between gap-200 text-200 text-muted-foreground">
              <span className="whitespace-nowrap">Synthetic data volume</span><span className="font-numeric">{Math.round(storageValue / maxStorage * 100)}%</span>
            </div>
            <div className="h-200 overflow-hidden rounded-full bg-muted"><div className="h-full bg-amber-500" style={{width: `${storageValue / maxStorage * 100}%`}} /></div>
          </>}
        </div>
      </article>;
    })}</div>

    <div className="overflow-auto rounded-2xl border bg-card">
      <table className="w-full text-left text-400">
        <caption className="p-400 text-left font-semibold">Requirements · met by the three strategies</caption>
        <thead className="bg-muted"><tr>
          <th className="p-400">Requirement</th>
          {optionIds.map(option => <th key={option} className="p-400 text-center">{option}</th>)}
        </tr></thead>
        <tbody>{requirements.map((requirement, index) => <tr key={requirement} className="border-t">
          <th className="p-400 font-medium">{requirement}</th>
          {optionIds.map(option => {
            const state = goldenMatches[roundId][option][index];
            const match = matchLabels[state];
            return <td key={option} className="p-400 text-center">
              <span aria-label={state === 'yes' ? 'met' : state === 'partial' ? 'partially met' : 'not met'}
                className={`inline-flex h-700 w-700 items-center justify-center rounded-full border font-numeric font-bold ${match.className}`}>{match.label}</span>
            </td>;
          })}
        </tr>)}</tbody>
      </table>
    </div>
  </section>;
}
