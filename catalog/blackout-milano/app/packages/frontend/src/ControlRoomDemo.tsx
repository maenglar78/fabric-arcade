import { useCallback, useEffect, useLayoutEffect, useState, type ButtonHTMLAttributes } from 'react';
import { ArrowRight, ExternalLink, Moon, Pause, Play, RotateCcw, Sun, Zap } from 'lucide-react';
import { useTheme } from './hooks/theme.context';
import { MilanoSkyline } from './MilanoSkyline';
import rounds from './control-room-rounds.json';
import manifest from './control-room-items.json';
import { DecisionImpact } from './DecisionImpact';
import type { OptionId, RoundId } from './game';

type Phase = 'briefing' | 'evidence' | 'voting' | 'reveal' | 'summary';
interface EvidenceItem { label: string; url: string; status: string; note: string }
type EvidenceRegistry = Record<string, EvidenceItem>;
interface Decision { roundId: string; optionId: string; points: number }

const participantUrl = 'https://vevox.app/#/m/139740079';
const capacityComparisons: { roundId: RoundId; title: string; metric: string; workIndex: Record<OptionId, number> }[] = [
  { roundId: 'round_1', title: 'Data Storm', metric: 'Conservazione + trasformazioni', workIndex: { A: 55, B: 100, C: 35 } },
  { roundId: 'round_2', title: 'Phantom Blackout', metric: 'Righe e attributi letti', workIndex: { A: 100, B: 70, C: 45 } },
  { roundId: 'round_3', title: 'Recovery Under Pressure', metric: 'Versioni, staging e rollback', workIndex: { A: 70, B: 100, C: 40 } },
  { roundId: 'round_4', title: 'Freshness Check', metric: 'Refresh tentati', workIndex: { A: 100, B: 35, C: 50 } },
  { roundId: 'boss', title: 'Ninety Seconds', metric: 'Pipeline avviate', workIndex: { A: 100, B: 20, C: 5 } },
];
const buttonClass = 'inline-flex items-center justify-center gap-200 rounded-xl border border-border bg-card px-400 py-300 text-400 font-semibold transition-colors hover:border-primary hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-40';

function Action({ className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={`${buttonClass} ${className}`} {...props} />;
}

function isVerifiedEvidence(item: EvidenceItem | undefined): item is EvidenceItem & { status: 'verified' } {
  return item?.status === 'verified' && /^https:\/\/app\.(fabric\.microsoft|powerbi)\.com\//.test(item.url);
}

function EvidenceLink({ item, onOpen }: { item: EvidenceItem | undefined; onOpen: () => void }) {
  return isVerifiedEvidence(item) ? <a aria-label={`Apri ${item.label} in Fabric (nuova scheda)`} className={`${buttonClass} border-primary text-primary`} href={item.url} target="_blank" rel="noopener noreferrer" onClick={onOpen}>
    <ExternalLink aria-hidden className="icon-size-300" />Apri {item.label} in Fabric<span className="sr-only"> (nuova scheda)</span>
  </a> : <p role="alert" className="rounded-xl border border-destructive bg-destructive/10 p-400 text-destructive">
    Evidenza Fabric non pronta. {item?.note || 'Manca il riferimento verificato per questo round. Completare la preparazione prima di aprire il voto.'}
  </p>;
}

export function ControlRoomDemo({ onLegacy, evidence = manifest.items }: { onLegacy: () => void; evidence?: EvidenceRegistry }) {
  const [phase, setPhase] = useState<Phase>('briefing');
  const [roundIndex, setRoundIndex] = useState(0);
  const [decisions, setDecisions] = useState<Decision[]>([]);
  const [remaining, setRemaining] = useState(60);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [resetArmed, setResetArmed] = useState(false);
  const { isDark, toggleTheme } = useTheme();
  const round = rounds[roundIndex];
  const item = evidence[round.id];
  const ready = isVerifiedEvidence(item);
  const result = decisions.find(decision => decision.roundId === round.id);
  const score = decisions.reduce((total, decision) => total + decision.points, 0);
  const page = phase === 'briefing' || phase === 'summary' ? phase : 'control';
  const clock = `${Math.floor(remaining / 60).toString().padStart(2, '0')}:${(remaining % 60).toString().padStart(2, '0')}`;

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [page, roundIndex]);

  useEffect(() => {
    if (deadline === null) return;
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(seconds);
      if (seconds === 0) setDeadline(null);
    };
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [deadline]);

  useEffect(() => {
    if (!resetArmed) return;
    const timer = window.setTimeout(() => setResetArmed(false), 4000);
    return () => window.clearTimeout(timer);
  }, [resetArmed]);

  const pause = useCallback(() => {
    if (deadline !== null) setRemaining(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    setDeadline(null);
  }, [deadline]);

  const toggleTimer = useCallback(() => {
    if (deadline === null) setDeadline(Date.now() + remaining * 1000);
    else pause();
  }, [deadline, remaining, pause]);

  function choose(optionId: string) {
    if (phase !== 'voting' || result) return;
    const option = round.options.find(candidate => candidate.id === optionId);
    if (!option) throw new Error('Risposta non presente nel round.');
    pause();
    setDecisions(previous => [...previous, { roundId: round.id, optionId, points: option.points }]);
    setPhase('reveal');
  }

  function reset() {
    if (!resetArmed) { setResetArmed(true); return; }
    pause();
    setRoundIndex(0);
    setDecisions([]);
    setRemaining(60);
    setResetArmed(false);
    setPhase('briefing');
  }

  function next() {
    if (!result) return;
    if (roundIndex === rounds.length - 1) { setPhase('summary'); return; }
    setRoundIndex(index => index + 1);
    setRemaining(60);
    setPhase('evidence');
  }

  return <div className="mission-shell min-h-full bg-background text-foreground">
    <header className="border-b bg-card">
      <div className="mx-auto flex max-w-stage flex-wrap items-center justify-between gap-400 px-600 py-500">
        <div className="flex items-center gap-300">
          <div className="rounded-xl bg-primary p-300 text-primary-foreground"><Zap aria-hidden className="icon-size-500" /></div>
          <div><p className="font-heading text-500 font-bold tracking-widest">BLACKOUT MILANO</p><p className="text-300 text-muted-foreground">FABRIC ARCADE / EVIDENCE-LED CONTROL ROOM</p></div>
        </div>
        <Action aria-label={isDark ? 'Tema chiaro' : 'Tema scuro'} onClick={toggleTheme}>{isDark ? <Sun aria-hidden className="icon-size-300" /> : <Moon aria-hidden className="icon-size-300" />}</Action>
      </div>
    </header>
    <main className="mx-auto max-w-stage space-y-600 px-600 py-600">
      <p className="rounded-xl border border-primary/30 bg-primary/10 p-400 text-300">
        SCENARIO SINTETICO · Dati preparati in Fabric · Snapshot 11 novembre 2026, 09:04 UTC · Non è telemetria live.
      </p>
      {phase === 'briefing' ? <>
        <section aria-label="Briefing di missione" className="control-hero relative overflow-hidden rounded-3xl border bg-card p-600 lg:p-800">
          <MilanoSkyline className="control-hero-city" />
          <p className="mb-300 text-300 font-semibold uppercase tracking-widest text-primary">Prima le evidenze. Poi la decisione.</p>
          <h1 className="font-heading text-hero-900 font-bold leading-hero-900">La sala di controllo di Milano</h1>
          <p className="mt-400 text-500 leading-500">Cinque decisioni su dati, fiducia, pipeline, freschezza e automazione. Per ogni scenario apriamo un item reale in Fabric, leggiamo i dati e torniamo qui per applicare il voto del pubblico.</p>
          <p className="mt-400 text-400 leading-400 text-muted-foreground">50 minuti: 15 di introduzione, 30 di demo, 5 di riepilogo. Ogni round: 2 minuti di scenario ed evidenze, 1 di voto, 2 di spiegazione e 1 di transizione.</p>
        </section>
        <section className="grid gap-400 lg:grid-cols-3" aria-label="Come funziona la missione">
          {['1 · Osserva gli item Fabric', '2 · Vota su Vevox', '3 · Confronta le conseguenze'].map(label => <div key={label} className="rounded-2xl border bg-card p-600"><h2 className="font-heading text-500 font-semibold">{label}</h2></div>)}
        </section>
        <p className="text-400 leading-400">Le evidenze sono snapshot simulati realmente caricati, non una rete cittadina collegata. I voti non avviano job e non modificano i workload. I punti sono didattici: non sono CU, costi o misure di produzione.</p>
        <div className="flex flex-wrap gap-300">
          <Action className="border-primary text-primary" onClick={() => setPhase('evidence')}>Entra nella Control Room<ArrowRight aria-hidden className="icon-size-300" /></Action>
          <a className={buttonClass} href={participantUrl} target="_blank" rel="noopener noreferrer">Vevox · 139-740-079<ExternalLink aria-hidden className="icon-size-300" /></a>
        </div>
        <details className="rounded-xl border bg-card p-400">
          <summary className="cursor-pointer text-300 text-muted-foreground">Percorso Golden 500</summary>
          <p className="my-400 text-300">Questa è la versione Evidence-Led conservata come backup. Il percorso Golden 500 è ora l'esperienza principale dell'app.</p>
          <Action onClick={onLegacy}>Torna a Golden 500</Action>
        </details>
      </> : phase === 'summary' ? <section className="space-y-500 rounded-3xl border bg-card p-600 lg:p-800" aria-label="Riepilogo missione">
        <h1 className="font-heading text-hero-900 font-bold leading-hero-900">Missione completata</h1>
        <p className="font-numeric text-hero-900" data-testid="control-room-score">{score} / 500</p>
        <ol className="space-y-400">{rounds.map((entry, index) => {
          const decision = decisions.find(candidate => candidate.roundId === entry.id);
          return <li key={entry.id} className="rounded-xl border p-400"><h2 className="font-heading text-500 font-semibold">{index + 1}. {entry.title} · {decision?.optionId} · {decision?.points} punti</h2><p className="mt-300 text-400 leading-400">{entry.principle}</p></li>;
        })}</ol>
        <section className="space-y-400 rounded-2xl border border-primary/40 bg-primary/10 p-500" aria-label="Confronto capacità finale">
          <h2 className="font-heading text-600 font-semibold">Impatto sulla capacità: cosa è cambiato</h2>
          <p className="text-300 leading-300 text-muted-foreground">L'indice è relativo al campione di ciascun round e non rappresenta CU misurati. 100 è la scelta più impegnativa di quel confronto; il consumo reale va letto in Fabric Capacity Metrics.</p>
          <div className="grid gap-300 md:grid-cols-2 xl:grid-cols-5">{capacityComparisons.map(comparison => <article key={comparison.roundId} className="rounded-xl border bg-card p-400">
            <h3 className="font-heading text-400 font-semibold">{comparison.title}</h3>
            <div className="mt-300 grid grid-cols-3 gap-200">{rounds.find(round => round.id === comparison.roundId)?.options.map(option => <div key={option.id} className="rounded-lg border p-200 text-center">
              <p className="font-numeric font-bold text-primary">{option.id}</p>
              <p className="font-numeric text-500">{comparison.workIndex[option.id as OptionId]}</p>
            </div>)}</div>
            <p className="mt-300 text-300 text-muted-foreground">{comparison.metric}</p>
          </article>)}</div>
        </section>
        <p className="text-300 text-muted-foreground">Confronto didattico completato. Nessun workload è stato eseguito o riconfigurato dalle risposte.</p>
      </section> : <>
        <ol aria-label="Avanzamento dei round" className="grid grid-cols-5 gap-200">
          {rounds.map((entry, index) => <li key={entry.id} aria-current={index === roundIndex ? 'step' : undefined} className={`border-t-2 pt-300 text-300 ${index === roundIndex ? 'border-primary font-semibold text-primary' : 'border-border text-muted-foreground'}`}>
            <span className="font-numeric">0{index + 1}</span><span className="ml-200 hidden sm:inline">{entry.title}</span>
          </li>)}
        </ol>
        <section className="grid gap-400 lg:grid-cols-[2fr_1fr]">
          <div className="rounded-3xl border bg-card p-600">
            <div className="mb-400 flex flex-wrap items-center gap-300">
              <span className="rounded-full border border-primary/40 bg-primary/10 px-400 py-200 font-numeric text-300 font-bold text-primary">{round.storyTime} UTC</span>
              <span className="text-300 font-semibold text-primary">{round.stack}</span>
            </div>
            <h1 className="font-heading text-hero-800 font-bold leading-hero-800">{round.title}</h1>
            <p className="mt-400 border-l-4 border-primary pl-400 text-400 font-semibold leading-400">{round.storyState}</p>
            <p className="mt-400 text-500 leading-500">{round.scenario}</p>
            <p className="mt-400 rounded-xl bg-muted/60 p-400 text-400 italic text-muted-foreground">{round.cliffhanger}</p>
          </div>
          <aside className="space-y-400 rounded-3xl border border-primary/30 bg-primary/10 p-600" aria-label="Regia e punteggio">
            <p className="text-300 font-semibold">VOTO · 60 SECONDI</p>
            <p role="timer" aria-label="Tempo rimanente" className="font-numeric text-hero-900">{clock}</p>
            <p data-testid="control-room-score" className="font-numeric text-600">{score} / 500</p>
            <p className="text-300 text-muted-foreground">Il timer dell'app è locale. Il relatore apre separatamente lo stesso poll in Vevox e applica qui la maggioranza.</p>
            {phase === 'voting' && remaining > 0 && <Action onClick={toggleTimer}>
              {deadline === null ? <Play aria-hidden className="icon-size-300" /> : <Pause aria-hidden className="icon-size-300" />}{deadline === null ? 'Riprendi timer' : 'Pausa timer'}
            </Action>}
            {phase === 'voting' && remaining === 0 && <p role="status">Tempo terminato. Chiudi il poll in Vevox e applica la maggioranza.</p>}
          </aside>
        </section>
        <>
          <section className="grid gap-400 lg:grid-cols-2" aria-label="Evidenze prima del voto">
            <div className="space-y-400 rounded-2xl border bg-card p-600"><h2 className="font-heading text-500 font-semibold">Requisiti della decisione</h2><ul className="list-disc space-y-300 pl-500">{round.requirements.map(text => <li key={text} className="text-400 leading-400">{text}</li>)}</ul></div>
            <div className="flex flex-col items-start justify-center space-y-400 rounded-2xl border bg-card p-600"><EvidenceLink item={item} onOpen={pause} /><p className="text-300 text-muted-foreground">{ready ? item.note : 'Il voto rimane bloccato finché manca un item verificato.'} Apri in una nuova scheda; torna a questa scheda per votare.</p></div>
          </section>
          <section className="space-y-400" aria-label="Decisione del pubblico">
            <div className="flex flex-wrap items-center justify-between gap-300"><h2 className="font-heading text-600 font-semibold">{round.question}</h2>
              <Action disabled={phase !== 'evidence' || !ready} onClick={() => { setRemaining(60); setDeadline(Date.now() + 60_000); setPhase('voting'); }}>Apri voto</Action>
            </div>
            <p className="text-300 text-muted-foreground">Risposte A/B/C nello stesso ordine di Vevox. Qui interviene il relatore: la selezione registra la maggioranza, non invia voti.</p>
            <div className="grid gap-400 lg:grid-cols-3">{round.options.map(option => <button key={option.id} type="button" aria-label={`Applica risposta ${option.id}`} disabled={phase !== 'voting'} onClick={() => choose(option.id)}
              className={`rounded-2xl border bg-card p-600 text-left focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-default ${result?.optionId === option.id ? 'border-primary bg-primary/10' : 'border-border'}`}>
              <span className="mb-300 inline-flex rounded-xl bg-muted px-400 py-200 font-numeric text-500 font-bold text-primary">{option.id}</span><p className="text-500 leading-500">{option.label}</p>
              {result && <p className="mt-300 font-numeric text-500 text-primary">{option.points} punti</p>}
            </button>)}</div>
          </section>
          {result && <section className="space-y-400 rounded-2xl border border-primary/40 bg-primary/10 p-600" aria-label="Reveal">
            <p className="text-300 font-semibold text-primary">RISPOSTA {result.optionId} · +{result.points} PUNTI DIDATTICI</p>
            <h2 className="font-heading text-600 font-semibold">{round.principle}</h2>
            <p className="rounded-xl border border-primary/30 bg-card p-400 text-400 font-semibold leading-400">{round.options.find(option => option.id === result.optionId)?.narrative}</p>
            <p className="text-500 leading-500">{round.options.find(option => option.id === result.optionId)?.explanation}</p>
            <DecisionImpact
              roundId={round.id as RoundId}
              requirements={round.requirements}
              options={round.options}
              selectedOption={result.optionId as OptionId}
            />
            <div className="flex flex-wrap gap-300"><Action onClick={next}>{roundIndex === rounds.length - 1 ? 'Riepilogo missione' : 'Prossimo round'}<ArrowRight aria-hidden className="icon-size-300" /></Action></div>
          </section>}
        </>
      </>}
      <footer className="flex flex-wrap items-center justify-between gap-300 border-t pt-500">
        <a className="text-300 underline" href={participantUrl} target="_blank" rel="noopener noreferrer">Vevox · ID 139-740-079</a>
        <p className="text-300 text-muted-foreground">Partita nella scheda corrente: ricaricare azzera i voti registrati nell'app, non quelli Vevox.</p>
        <Action onClick={reset}><RotateCcw aria-hidden className="icon-size-300" />{resetArmed ? 'Conferma nuova sessione' : 'Nuova sessione'}</Action>
      </footer>
    </main>
  </div>;
}
