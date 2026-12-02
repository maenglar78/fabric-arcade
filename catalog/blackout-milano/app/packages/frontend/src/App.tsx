//-----------------------------------------------------------------------
// <copyright company="Microsoft Corporation">
//        Copyright (c) Microsoft Corporation.  All rights reserved.
//        Licensed under the MIT license. See LICENSE file in the project root for full license information.
// </copyright>
//-----------------------------------------------------------------------

import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useReducer, useState, type ButtonHTMLAttributes } from 'react';
import { Activity, ArrowLeft, ArrowRight, BookOpen, ChartNoAxesCombined, Compass, Moon, Pause, Play, RotateCcw, Sun, Zap } from 'lucide-react';
import { useTheme } from './hooks/theme.context';
import { gameData, options, PresenterSession, rounds, type OptionId, type View } from './game';
import { lessons } from './teaching';
import { ArchitectureImage } from './ArchitectureImage';
import { GoldenDecisionImpact } from './DecisionImpact';
import { MissionBriefing } from './MissionBriefing';
import { MilanoSkyline } from './MilanoSkyline';
import { RoundScene } from './RoundScene';
import { roundStories } from './round-stories';
import { MissionFinal } from './MissionFinal';

const CapacityLab = lazy(async () => ({ default: (await import('./CapacityLab')).CapacityLab }));

function Action({ className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={`inline-flex items-center justify-center gap-200 rounded-xl border border-border bg-card px-400 py-300 text-400 font-semibold transition-colors hover:border-primary hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-40 ${className}`} {...props} />;
}

const viewLabels: Record<View, string> = {
  control: 'Control Room',
  teaching: 'Behind the decision',
  capacity: 'Capacity Lab',
};

export function LegacyApp() {
  const [session, setSession] = useState(() => new PresenterSession());
  const [, refresh] = useReducer((version: number) => version + 1, 0);
  const [selected, setSelected] = useState<OptionId | null>(null);
  const [resetArmed, setResetArmed] = useState(false);
  const [error, setError] = useState('');
  const [briefingOpen, setBriefingOpen] = useState(true);
  const [scenePlaying, setScenePlaying] = useState(false);
  const [finalOpen, setFinalOpen] = useState(false);
  const { isDark, toggleTheme } = useTheme();
  const lesson = lessons[session.roundId];
  const story = roundStories[session.roundId];
  const activeOption = selected ?? session.result?.optionId ?? 'A';
  const seconds = Math.ceil(session.remainingMs / 1000);
  const clock = `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [session.view, session.roundId, briefingOpen, finalOpen]);

  useEffect(() => {
    const timer = window.setInterval(() => { session.tick(); refresh(); }, 250);
    return () => window.clearInterval(timer);
  }, [session]);

  useEffect(() => {
    if (!resetArmed) return;
    const timer = window.setTimeout(() => setResetArmed(false), 4000);
    return () => window.clearTimeout(timer);
  }, [resetArmed]);

  function act(command: () => void) {
    try {
      command();
      setError('');
      refresh();
    } catch (failure) {
      if (!(failure instanceof Error)) throw failure;
      setError(failure.message);
    }
  }

  const changeScenePlayback = useCallback((playing: boolean) => {
    session.pause();
    setScenePlaying(playing);
    refresh();
  }, [session]);

  function navigate(view: View) {
    act(() => {
      session.navigate(view);
      setScenePlaying(false);
      setBriefingOpen(false);
    });
  }

  function openBriefing() {
    act(() => {
      session.pause();
      setScenePlaying(false);
      setFinalOpen(false);
      setBriefingOpen(true);
    });
  }

  function reset() {
    if (!resetArmed) { setResetArmed(true); return; }
    session.pause();
    setSession(new PresenterSession());
    setSelected(null);
    setResetArmed(false);
    setError('');
    setScenePlaying(false);
    setFinalOpen(false);
    setBriefingOpen(true);
  }

  return (
    <div className="mission-shell min-h-full bg-background text-foreground">
      {!briefingOpen && session.view === 'control' && <MilanoSkyline className="control-city-backdrop" />}
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-stage flex-wrap items-center justify-between gap-400 px-600 py-500">
          <div className="flex items-center gap-300">
            <div className="rounded-xl bg-primary p-300 text-primary-foreground"><Zap aria-hidden className="icon-size-500" /></div>
            <div><p className="font-heading text-500 font-bold tracking-widest">BLACKOUT MILANO</p><p className="text-300 text-muted-foreground">FABRIC ARCADE · MISSION CONTROL</p></div>
          </div>
          <div className="flex items-center gap-300">
            <span className="rounded-full border border-primary/40 bg-primary/10 px-300 py-200 text-300 font-semibold text-primary">SYNTHETIC SCENARIO</span>
            <Action aria-label={isDark ? 'Light theme' : 'Dark theme'} onClick={toggleTheme}>{isDark ? <Sun className="icon-size-300" /> : <Moon className="icon-size-300" />}</Action>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-stage space-y-600 px-600 py-600">
        <div className="flex flex-wrap items-center justify-between gap-400">
          <nav aria-label="App sections" className="flex flex-wrap gap-200">
            <Action aria-current={briefingOpen ? 'page' : undefined}
              className={briefingOpen ? 'border-primary text-primary' : ''} onClick={openBriefing}>
              <Compass aria-hidden className="icon-size-300" />Mission briefing
            </Action>
            {(['control', 'teaching', 'capacity'] as View[]).map((view) => (
              <Action key={view} aria-current={!briefingOpen && session.view === view ? 'page' : undefined}
                className={!briefingOpen && session.view === view ? 'border-primary text-primary' : ''}
                disabled={view !== 'control' && !session.result} onClick={() => navigate(view)}>
                {view === 'control' ? <Activity className="icon-size-300" /> : view === 'teaching' ? <BookOpen className="icon-size-300" /> : <ChartNoAxesCombined className="icon-size-300" />}
                {viewLabels[view]}
              </Action>
            ))}
          </nav>
          <p className="font-monospace text-300 text-muted-foreground">{briefingOpen ? 'MILANO / MISSION BRIEFING' : `ROUND ${session.roundIndex + 1}/5`}</p>
        </div>

        {briefingOpen ? <MissionBriefing onEnter={() => navigate('control')} /> : <>
        <ol aria-label="Round progress" className="grid grid-cols-5 gap-200">
          {rounds.map((round, index) => <li key={round} className={`border-t-2 pt-300 text-300 ${index === session.roundIndex ? 'border-primary font-semibold text-primary' : 'border-border text-muted-foreground'}`}>
            <button type="button"
              disabled={index > session.roundIndex}
              aria-label={`Go to round ${index + 1}: ${roundStories[round].title}`}
              className="text-left disabled:cursor-default"
              onClick={() => {
                setScenePlaying(false);
                setFinalOpen(false);
                session.pause();
                session.roundIndex = index;
                session.phase = session.state.resolvedRounds[round] ? 'resolved' : 'briefing';
                session.view = 'control';
                setSelected(session.state.resolvedRounds[round]?.optionId ?? null);
                refresh();
              }}>
              <span className="font-numeric">0{index + 1}</span><span className="ml-200 hidden sm:inline">{roundStories[round].title}</span>
            </button>
          </li>)}
        </ol>

        {error && <p role="alert" className="rounded-xl border border-destructive bg-destructive/10 p-400 text-destructive">{error}</p>}

        {session.completed && session.view === 'control' && finalOpen ? <MissionFinal
          score={session.state.score}
          rankName={session.judge.rank(session.id).rankName}
          onReviewTeaching={() => navigate('teaching')}
          onReviewCapacity={() => navigate('capacity')}
        /> : <>
        <section className="grid gap-600 lg:grid-cols-[2fr_1fr]">
          <div className={`rounded-3xl border bg-card p-600 lg:p-800 ${session.view === 'control' ? 'control-hero' : ''}`}>
            {session.view === 'control' && <MilanoSkyline className="control-hero-city" />}
            <p className="mb-300 text-300 font-semibold uppercase tracking-widest text-primary">{session.view === 'control' ? 'The city is waiting for your decision' : viewLabels[session.view]}</p>
            <h1 className="font-heading text-hero-900 font-bold leading-hero-900">
              {session.completed ? session.judge.rank(session.id).finalTitle : story.title}
            </h1>
            <p className="mt-400 text-500 leading-500">{story.incident}</p>
            <p className="mt-400 text-300 text-muted-foreground">{lesson.stack.join(' · ')}</p>
          </div>
          <div className="flex flex-col justify-between rounded-3xl border border-primary/30 bg-primary/10 p-600">
            <div className="flex justify-between gap-300 text-300 font-semibold"><span>{session.roundId === 'boss' ? 'BOSS WINDOW' : 'ROUND TIME'}</span><span>{session.running ? 'RUNNING' : 'PAUSED'}</span></div>
            <p role="timer" aria-label="Time remaining" className="my-400 font-numeric text-hero-1000 leading-hero-1000">{clock}</p>
            <div className="flex items-end justify-between"><div><p className="text-300">SCORE</p><p data-testid="score" className="font-numeric text-hero-900 font-bold">{session.state.score}<span className="text-500 text-muted-foreground"> / 500</span></p></div>
              <Action disabled={session.view !== 'control' || session.completed || session.remainingMs === 0}
                onClick={() => act(() => {
                  setScenePlaying(false);
                  if (session.running) session.pause();
                  else session.resume();
                })}>
                {session.running ? <Pause className="icon-size-300" /> : <Play className="icon-size-300" />}
                {session.running ? 'Pause' : 'Resume'}
              </Action>
            </div>
          </div>
        </section>

        {session.view === 'control' ? <>
          <RoundScene key={session.roundId} roundId={session.roundId} playing={scenePlaying} onPlayingChange={changeScenePlayback} />
          <section className="space-y-400" aria-label="Your decision">
            <div className="flex flex-wrap items-center justify-between gap-300">
              <h2 className="font-heading text-600 font-semibold">{session.result ? 'Decision recorded' : story.question}</h2>
              <Action disabled={session.phase !== 'briefing'} onClick={() => act(() => { setScenePlaying(false); session.openPoll(); })}>Make a decision</Action>
            </div>
            <div className="grid gap-400 lg:grid-cols-3">{options.map((option) => <button key={option} type="button"
              aria-label={`Choose option ${option}`} disabled={session.phase !== 'voting'}
              aria-describedby={`option-${option}-label option-${option}-technology`}
              onClick={() => act(() => { setScenePlaying(false); session.choose(option); setSelected(option); })}
              className={`group rounded-2xl border bg-card p-600 text-left transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-default ${session.result?.optionId === option ? 'border-primary bg-primary/10' : 'border-border'}`}>
              <span className="mb-400 inline-flex rounded-xl bg-muted px-400 py-200 font-numeric text-500 font-bold text-primary">{option}</span>
              <p id={`option-${option}-label`} className="text-500 leading-500">{story.optionLabels[option]}</p>
              <p id={`option-${option}-technology`} className="mt-400 border-t pt-400 text-300 leading-300 text-muted-foreground">{story.optionHints[option]}</p>
              {session.result && <p className="mt-400 font-numeric text-500 text-primary">{gameData.decisionMatrix[session.roundId].options[option].points} points</p>}
            </button>)}</div>
            {session.result && <div className="flex flex-wrap gap-300">
              <Action onClick={() => navigate('teaching')}><BookOpen className="icon-size-300" />Explore in Fabric</Action>
              <Action onClick={() => navigate('capacity')}><ChartNoAxesCombined className="icon-size-300" />Compare CU</Action>
              {session.completed && <Action className="border-primary text-primary" onClick={() => { session.pause(); setFinalOpen(true); }}>Show final result<ArrowRight className="icon-size-300" /></Action>}
              {!session.completed && <Action onClick={() => act(() => { setScenePlaying(false); session.nextRound(); setSelected(null); })}>Next round<ArrowRight className="icon-size-300" /></Action>}
            </div>}
          </section>
          {session.result && <section className="rounded-2xl border border-primary/40 bg-primary/10 p-600" aria-label="Reveal">
            <p className="mb-200 text-300 font-semibold text-primary">OPTION {session.result.optionId} · +{session.result.points} POINTS</p>
            <h2 className="font-heading text-600 font-semibold">Why this decision matters</h2>
            <p className="my-400 text-500 leading-500">{story.optionConsequences[session.result.optionId]}</p>
            <div className="my-500">
              <GoldenDecisionImpact roundId={session.roundId} selectedOption={session.result.optionId} />
            </div>
            <div className="flex flex-wrap gap-300">
              <Action onClick={() => navigate('teaching')}><BookOpen className="icon-size-300" />Explore in Fabric</Action>
              <Action onClick={() => navigate('capacity')}><ChartNoAxesCombined className="icon-size-300" />Compare CU</Action>
              {session.completed && <Action className="border-primary text-primary" onClick={() => { session.pause(); setFinalOpen(true); }}>Show final result<ArrowRight className="icon-size-300" /></Action>}
              {!session.completed && <Action onClick={() => act(() => { setScenePlaying(false); session.nextRound(); setSelected(null); })}>Next round<ArrowRight className="icon-size-300" /></Action>}
            </div>
          </section>}
        </> : <>
          <div className="flex flex-wrap items-center justify-between gap-400">
            <Action onClick={() => navigate('control')}><ArrowLeft className="icon-size-300" />Back to the Control Room</Action>
            <p className="text-300 text-muted-foreground">Pause for analysis</p>
          </div>
          {session.view === 'capacity' ? <Suspense fallback={<p role="status">Loading the compute and retained-data comparison…</p>}><CapacityLab roundId={session.roundId} optionId={activeOption} /></Suspense> : <section className="space-y-600" aria-label="Technical explanation">
            <div><h2 className="font-heading text-hero-800 font-semibold">{lesson.objective}</h2>
              <p className="mt-400 text-500 leading-500 text-muted-foreground">{lesson.introduction}</p></div>
            <p className="rounded-2xl border border-primary/30 bg-primary/10 p-600 text-500 font-semibold leading-500">{lesson.principle}</p>
            <div className="grid gap-300 lg:grid-cols-3">{options.map((option) => <Action key={option}
              aria-pressed={activeOption === option} className={activeOption === option ? 'border-primary text-primary' : ''}
              onClick={() => setSelected(option)}>Option {option} · {gameData.decisionMatrix[session.roundId].options[option].points} points</Action>)}</div>
            <article className="space-y-600 rounded-3xl border bg-card p-600 lg:p-800">
              <h3 className="font-heading text-600 font-semibold">{activeOption} — {story.optionLabels[activeOption]}</h3>
              <p className="text-500 leading-500">{lesson.options[activeOption].activate}</p>
              <ArchitectureImage roundId={session.roundId} optionId={activeOption} />
              <div className="grid gap-600 lg:grid-cols-2">
                <section aria-label="Fabric solution items">
                  <h4 className="mb-400 text-300 font-bold uppercase tracking-widest text-primary">Which items we use</h4>
                  <ul className="space-y-400">{lesson.options[activeOption].items.map((item) => <li key={item.name} className="rounded-xl border bg-muted p-400">
                    <p className="text-300 font-semibold text-primary">{item.kind}</p>
                    <h5 className="mt-200 break-words font-monospace text-400 font-semibold">{item.name}</h5>
                    <p className="mt-300 text-400 leading-400">{item.role}</p>
                  </li>)}</ul>
                </section>
                <section aria-label="Solution configuration">
                  <h4 className="mb-400 text-300 font-bold uppercase tracking-widest text-primary">How to select and configure them</h4>
                  <p className="mb-400 text-300 text-muted-foreground">Follow the data and activity flow: which item to open, which tables or notebooks to select, and which rules to define in application code.</p>
                  <ol className="list-decimal space-y-400 pl-500 text-400 leading-400">{lesson.options[activeOption].steps.map((step) => <li key={step} className="pl-200">{step}</li>)}</ol>
                </section>
                <div><h4 className="mb-300 text-300 font-bold uppercase tracking-widest text-primary">Why these items and this configuration</h4><p className="text-400 leading-400">{lesson.options[activeOption].selection}</p></div>
                <div><h4 className="mb-300 text-300 font-bold uppercase tracking-widest text-primary">The trade-off</h4><p className="text-400 leading-400">{lesson.options[activeOption].tradeoff}</p></div>
              </div>
              <div className="rounded-xl border border-primary/30 bg-primary/10 p-600"><h4 className="mb-300 text-300 font-bold uppercase tracking-widest text-primary">Key takeaway</h4><p className="text-500 font-semibold leading-500">{lesson.options[activeOption].takeaway}</p></div>
              <p className="border-t pt-400 text-400">{story.optionConsequences[activeOption]}</p>
            </article>
            <details className="rounded-xl border p-400 text-300">
              <summary className="cursor-pointer font-semibold text-primary">Read more on Microsoft Learn</summary>
              <ul className="mt-400 space-y-400">{lesson.sources.map((source) => <li key={source.url}>
                <a className="break-all text-primary underline" href={source.url} target="_blank" rel="noreferrer">Source: official - {source.url} - supports: {source.supports}</a>
              </li>)}</ul>
            </details>
            <div><Action onClick={() => navigate('capacity')}><ChartNoAxesCombined className="icon-size-300" />Compare synthetic CU profiles</Action></div>
          </section>}
        </>}
        </>}

        </>}

        <footer className="flex flex-wrap items-center justify-between gap-400 border-t py-500 text-300 text-muted-foreground">
          <p>BLACKOUT MILANO · FABRIC ARCADE</p>
          <Action onClick={reset}><RotateCcw className="icon-size-300" />{resetArmed ? 'Confirm new session' : 'New session'}</Action>
        </footer>
      </main>
    </div>
  );
}

export default LegacyApp;
