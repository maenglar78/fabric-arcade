import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, SkipForward } from 'lucide-react';
import { MilanoSkyline } from './MilanoSkyline';
import { rounds, type RoundId } from './game';
import { roundStories } from './round-stories';

const duration = 18;

export function RoundScene({ roundId, playing, onPlayingChange }: {
  roundId: RoundId; playing: boolean; onPlayingChange: (playing: boolean) => void;
}) {
  const [elapsed, setElapsed] = useState(0);
  const stage = Math.min(2, Math.floor(elapsed / 6));
  const story = roundStories[roundId];
  const scene = story.frames[stage];
  const roundNumber = rounds.indexOf(roundId) + 1;

  useEffect(() => {
    if (!playing || elapsed >= duration) return;
    const timer = window.setTimeout(() => {
      const next = elapsed + 1;
      setElapsed(next);
      if (next === duration) onPlayingChange(false);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [elapsed, playing, onPlayingChange]);

  function restart() {
    onPlayingChange(false);
    setElapsed(0);
  }

  return <section aria-label={`Scenario del round ${roundNumber}`} className="space-y-400">
    <div>
      <p className="mb-200 text-300 font-semibold uppercase tracking-widest text-primary">Dentro l’emergenza · Round {roundNumber}{roundId === 'boss' ? ' · Boss' : ''}</p>
      <h2 className="font-heading text-hero-800 font-semibold">{story.heading}</h2>
    </div>
    <div className="grid gap-400 lg:grid-cols-[3fr_2fr]">
      <div className="min-w-0 overflow-hidden rounded-3xl border bg-card">
        <div className="mission-scene" data-stage={stage} data-playing={playing} data-visual={story.visual} data-round={roundId}>
          <div className="scene-topline"><span>Milano / {story.visual === 'telemetry' ? 'telemetria' : 'sala operativa'} di scenario</span><span>{playing ? 'IN RIPRODUZIONE' : elapsed === duration ? 'FINE SCENA' : 'IN PAUSA'}</span></div>
          <div className="scene-city-label">{story.cityTitle}<span>{story.cityCaption}</span></div>
          <MilanoSkyline />
          {story.visual === 'telemetry' ? <div className="scene-traffic" aria-hidden="true">
            {['evt 104', 'evt 105', 'evt 106', 'evt 104', 'evt 107', 'evt 108', 'evt 109', 'evt 105'].map((packet, index) =>
              <span key={index} className={`scene-packet ${index === 3 || index === 7 ? 'scene-duplicate' : ''}`}>{packet}</span>)}
          </div> : <div className="scene-monitor" aria-label="Monitor simbolico dello scenario">
            <div className="scene-monitor-scan" aria-hidden="true" />
            {story.cards.map((card, index) => <div key={card.label} className="scene-status-card">
              <span className="scene-card-number" aria-hidden="true">0{index + 1}</span>
              <p className="scene-card-label">{card.label}</p>
              <p className="scene-card-state">{card.states[stage]}</p>
              <div className="scene-meter" aria-hidden="true"><span /></div>
            </div>)}
          </div>}
          <div className="scene-observations">
            {story.observations.map(observation => <span key={observation.label}>{observation.value}<small>{observation.label}</small></span>)}
          </div>
        </div>
        <div className="space-y-400 p-500">
          <div aria-live="polite" aria-atomic="true" className="scene-caption">
            <h3 className="font-semibold text-primary">{scene.title}</h3>
            <p className="mt-200 text-400 leading-400">{scene.caption}</p>
          </div>
          <progress aria-label="Avanzamento della simulazione" max={duration} value={elapsed} className="h-200 w-full accent-primary" />
          <div className="flex flex-wrap items-center gap-200">
            <button type="button" className="mission-scene-action" onClick={() => {
              if (!playing && elapsed === duration) setElapsed(0);
              onPlayingChange(!playing);
            }}>{playing ? <Pause aria-hidden className="icon-size-300" /> : <Play aria-hidden className="icon-size-300" />}{playing ? 'Pausa simulazione' : 'Riproduci simulazione'}</button>
            <button type="button" className="mission-scene-action" onClick={restart}><RotateCcw aria-hidden className="icon-size-300" />Ricomincia</button>
            <button type="button" className="mission-scene-action" disabled={stage === 2} onClick={() => {
              onPlayingChange(false);
              setElapsed((stage + 1) * 6);
            }}><SkipForward aria-hidden className="icon-size-300" />Passaggio successivo</button>
            <span className="font-numeric text-300 text-muted-foreground">{elapsed.toString().padStart(2, '0')} / {duration} s</span>
          </div>
          <p className="text-200 leading-300 text-muted-foreground">Animazione simbolica, non un filmato né telemetria reale. Simboli e indicatori grafici non sono misure in scala né esiti calcolati. Riproduzione e avanzamento manuale non consumano il tempo del round.</p>
        </div>
      </div>
      <div className="space-y-400 rounded-3xl border bg-card p-600">
        <div><h3 className="text-500 font-semibold">Che cosa sta succedendo</h3><p className="mt-300 leading-400">{story.situation}</p></div>
        <div><h3 className="text-500 font-semibold">Perché è un problema</h3><p className="mt-300 leading-400">{story.problem}</p></div>
        <div className="rounded-2xl border border-primary/30 bg-primary/10 p-400"><h3 className="text-500 font-semibold">La decisione richiesta</h3><p className="mt-300 leading-400">{story.decision}</p></div>
        <p className="text-300 leading-300 text-muted-foreground">{story.closing}</p>
      </div>
    </div>
  </section>;
}
