import { useEffect, useState } from 'react';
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
    onPlayingChange(true);
  }, [onPlayingChange, roundId]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      const next = (elapsed + 1) % duration;
      setElapsed(next);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [elapsed, playing, onPlayingChange]);

  return <section aria-label={`Round scenario ${roundNumber}`} className="space-y-400">
    <div>
      <p className="mb-200 text-300 font-semibold uppercase tracking-widest text-primary">Inside the emergency · Round {roundNumber}{roundId === 'boss' ? ' · Boss' : ''}</p>
      <h2 className="font-heading text-hero-800 font-semibold">{story.heading}</h2>
    </div>
    <div className="grid gap-400 lg:grid-cols-[3fr_2fr]">
      <div className="min-w-0 overflow-hidden rounded-3xl border bg-card">
        <div className="mission-scene" data-stage={stage} data-playing={playing} data-visual={story.visual} data-round={roundId}>
          <div className="scene-topline"><span>Milano / {story.visual === 'telemetry' ? 'telemetry' : 'control room'} simulation</span><span>{playing ? 'PLAYING' : elapsed === duration ? 'SCENE ENDED' : 'PAUSED'}</span></div>
          <div className="scene-city-label">{story.cityTitle}<span>{story.cityCaption}</span></div>
          <MilanoSkyline />
          {story.visual === 'telemetry' ? <div className="scene-traffic" aria-hidden="true">
            {['evt 104', 'evt 105', 'evt 106', 'evt 104', 'evt 107', 'evt 108', 'evt 109', 'evt 105'].map((packet, index) =>
              <span key={index} className={`scene-packet ${index === 3 || index === 7 ? 'scene-duplicate' : ''}`}>{packet}</span>)}
          </div> : <div className="scene-monitor" aria-label="Symbolic scenario monitor">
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
          <progress aria-label="Simulation progress" max={duration} value={elapsed} className="h-200 w-full accent-primary" />
          <span className="font-numeric text-300 text-muted-foreground">{elapsed.toString().padStart(2, '0')} / {duration} s</span>
        </div>
      </div>
      <div className="space-y-400 rounded-3xl border bg-card p-600">
        <div><h3 className="text-500 font-semibold">What is happening</h3><p className="mt-300 leading-400">{story.situation}</p></div>
        <div><h3 className="text-500 font-semibold">Why it is a problem</h3><p className="mt-300 leading-400">{story.problem}</p></div>
        <div className="rounded-2xl border border-primary/30 bg-primary/10 p-400"><h3 className="text-500 font-semibold">Your decision</h3><p className="mt-300 leading-400">{story.decision}</p></div>
        <p className="text-300 leading-300 text-muted-foreground">{story.closing}</p>
      </div>
    </div>
  </section>;
}
