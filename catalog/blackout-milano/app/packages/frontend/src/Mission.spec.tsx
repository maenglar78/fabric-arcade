import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LegacyApp as App } from './App';
import { gameData, options, rounds, type RoundId } from './game';
import { roundStories } from './round-stories';

const best = ['B', 'C', 'A', 'C', 'B'] as const;

function enter() {
  fireEvent.click(screen.getByRole('button', { name: 'Entra nella Control Room' }));
}

function advance(seconds: number) {
  for (let index = 0; index < seconds; index++) act(() => vi.advanceTimersByTime(1000));
}

function enterRound(round: RoundId) {
  render(<App />);
  enter();
  for (let index = 0; index < rounds.indexOf(round); index++) {
    fireEvent.click(screen.getByRole('button', { name: 'Apri voto' }));
    fireEvent.click(screen.getByRole('button', { name: `Applica risposta ${best[index]}` }));
    fireEvent.click(screen.getByRole('button', { name: 'Prossimo round' }));
  }
}

describe('mission briefing and five round narratives', () => {
  afterEach(() => vi.useRealTimers());

  it('starts on a briefing with the role, location, tools and rules, without answers', () => {
    render(<App />);
    const briefing = screen.getByRole('region', { name: 'Briefing di missione' });
    for (const title of ['Chi siamo', 'Dove ci troviamo', 'La nostra missione']) {
      expect(within(briefing).getByRole('heading', { name: title })).toBeVisible();
    }
    const architecture = within(briefing).getByRole('region', { name: 'Architettura Fabric di riferimento' });
    for (const name of ['MilanoGridStream', 'MilanoGrid_EH', 'GridOperations', 'EmergencyAnalysis',
      'MilanoGrid_LH', 'PlanRecovery', 'ValidateRecoveryStep', 'AllocateEmergencyPower',
      'MilanoEmergencyRecovery', 'BlackoutCommander', 'MilanoContainment', 'ValidateActionPolicy']) {
      expect(architecture).toHaveTextContent(name);
    }
    expect(architecture).toHaveTextContent('raccolta dei segnali, analisi e coordinamento degli interventi');
    expect(architecture).toHaveTextContent('dove richiedere un’approvazione umana');
    expect(screen.queryByRole('timer')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Apri voto' })).not.toBeInTheDocument();
    expect(screen.queryByText(/100 punti|70 punti|40 punti|500\/500/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Dietro la decisione' })).toBeDisabled();
    enter();
    expect(screen.getByRole('heading', { name: roundStories.round_1.title })).toBeVisible();
    expect(screen.getByRole('timer')).toHaveTextContent('07:00');
    expect(screen.getByTestId('score')).toHaveTextContent('0 / 500');
  });

  it('explains the scenario and Fabric responsibilities without relying on unexplained asset terminology', () => {
    render(<App />);
    const briefing = screen.getByRole('region', { name: 'Briefing di missione' });
    const architecture = within(briefing).getByRole('region', { name: 'Architettura Fabric di riferimento' });
    expect(briefing).toHaveTextContent('vincerà l’opzione più votata');
    expect(briefing).toHaveTextContent('alcuni quartieri restano al buio');
    expect(architecture).toHaveTextContent('L’Eventhouse ospita il database');
    expect(architecture).toHaveTextContent('query, cioè richieste di analisi sui dati');
    expect(architecture).toHaveTextContent('componenti della rete');
    expect(architecture).toHaveTextContent('le condizioni necessarie per ogni passaggio');
    expect(architecture).toHaveTextContent('Anche ricevere una notifica è diverso dall’approvare un’azione');
    expect(briefing).not.toHaveTextContent('Il Lakehouse conserva asset, dipendenze e piani');
    expect(screen.queryByRole('button', { name: 'Apri voto' })).not.toBeInTheDocument();
  });

  it('includes original decorative Milan landmarks without external imagery', () => {
    const { container } = render(<App />);
    enter();
    expect(container.querySelector('.control-city-backdrop [data-landmark="Duomo di Milano"]')).not.toBeNull();
    expect(container.querySelector('.control-hero-city [data-landmark="Castello Sforzesco"]')).not.toBeNull();
    for (const skyline of container.querySelectorAll('.milano-skyline')) {
      expect(skyline).toHaveAttribute('aria-hidden', 'true');
      expect(skyline.querySelector('image')).toBeNull();
    }
  });

  it.each(rounds)('%s does not autoplay, supports manual steps and labels the animation as symbolic', round => {
    vi.useFakeTimers();
    enterRound(round);
    const story = roundStories[round];
    advance(7);
    const region = screen.getByRole('region', { name: `Scenario del round ${rounds.indexOf(round) + 1}` });
    expect(within(region).getByRole('heading', { name: story.frames[0].title })).toBeVisible();
    expect(region).toHaveTextContent('Animazione simbolica, non un filmato né telemetria reale');
    fireEvent.click(screen.getByRole('button', { name: 'Passaggio successivo' }));
    expect(within(region).getByRole('heading', { name: story.frames[1].title })).toBeVisible();
    for (const card of story.cards) expect(region).toHaveTextContent(card.states[1]);
    fireEvent.click(screen.getByRole('button', { name: 'Passaggio successivo' }));
    expect(within(region).getByRole('heading', { name: story.frames[2].title })).toBeVisible();
    for (const card of story.cards) expect(region).toHaveTextContent(card.states[2]);
    expect(screen.getByRole('button', { name: 'Passaggio successivo' })).toBeDisabled();
    expect(screen.getByRole('timer')).toHaveTextContent(round === 'boss' ? '01:30' : '07:00');
    fireEvent.click(screen.getByRole('button', { name: 'Ricomincia' }));
    expect(within(region).getByRole('heading', { name: story.frames[0].title })).toBeVisible();
  });

  it.each(rounds)('%s plays three stages, pauses/resumes and stops automatically at 18 seconds', round => {
    vi.useFakeTimers();
    enterRound(round);
    const story = roundStories[round];
    fireEvent.click(screen.getByRole('button', { name: 'Riproduci simulazione' }));
    advance(6);
    expect(screen.getByRole('heading', { name: story.frames[1].title })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Pausa simulazione' }));
    advance(4);
    expect(screen.getByRole('progressbar', { name: 'Avanzamento della simulazione' })).toHaveAttribute('value', '6');
    fireEvent.click(screen.getByRole('button', { name: 'Riproduci simulazione' }));
    advance(12);
    expect(screen.getByRole('progressbar', { name: 'Avanzamento della simulazione' })).toHaveAttribute('value', '18');
    expect(screen.getByRole('button', { name: 'Riproduci simulazione' })).toBeVisible();
    expect(screen.getByRole('heading', { name: story.frames[2].title })).toBeVisible();
    expect(screen.getByRole('timer')).toHaveTextContent(round === 'boss' ? '01:30' : '07:00');
    fireEvent.click(screen.getByRole('button', { name: 'Riproduci simulazione' }));
    expect(screen.getByRole('progressbar', { name: 'Avanzamento della simulazione' })).toHaveAttribute('value', '0');
  });

  it.each(rounds)('%s pauses for scene controls and stops playback when the timer or vote starts', round => {
    vi.useFakeTimers();
    enterRound(round);
    fireEvent.click(screen.getByRole('button', { name: 'Riprendi' }));
    advance(2);
    fireEvent.click(screen.getByRole('button', { name: 'Riproduci simulazione' }));
    const paused = screen.getByRole('timer').textContent;
    advance(3);
    expect(screen.getByRole('timer')).toHaveTextContent(paused!);
    fireEvent.click(screen.getByRole('button', { name: 'Riprendi' }));
    expect(screen.getByRole('button', { name: 'Riproduci simulazione' })).toBeVisible();
    advance(1);
    fireEvent.click(screen.getByRole('button', { name: 'Passaggio successivo' }));
    const afterStep = screen.getByRole('timer').textContent;
    advance(2);
    expect(screen.getByRole('timer')).toHaveTextContent(afterStep!);
    fireEvent.click(screen.getByRole('button', { name: 'Riproduci simulazione' }));
    fireEvent.click(screen.getByRole('button', { name: 'Apri voto' }));
    expect(screen.getByRole('button', { name: 'Riproduci simulazione' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Applica risposta B' })).toBeEnabled();
    expect(screen.getByTestId('score')).toHaveTextContent(`${rounds.indexOf(round) * 100} / 500`);
  });

  it('returns to the briefing without losing the choice, score or timer, and never resumes implicitly', () => {
    vi.useFakeTimers();
    render(<App />);
    enter();
    fireEvent.click(screen.getByRole('button', { name: 'Apri voto' }));
    fireEvent.click(screen.getByRole('button', { name: 'Applica risposta B' }));
    fireEvent.click(screen.getByRole('button', { name: 'Riprendi' }));
    advance(2);
    fireEvent.click(screen.getByRole('button', { name: 'Briefing di missione' }));
    advance(10);
    enter();
    expect(screen.getByTestId('score')).toHaveTextContent('100 / 500');
    expect(screen.getByRole('timer')).toHaveTextContent('06:58');
    expect(screen.getByRole('region', { name: 'Reveal' })).toHaveTextContent('RISPOSTA B');
    expect(screen.getByRole('button', { name: 'Riprendi' })).toBeVisible();
  });

  it('uses the revised incident, labels and consequences consistently without changing option identities or scores', () => {
    render(<App />);
    enter();
    for (const [index, round] of rounds.entries()) {
      const story = roundStories[round];
      expect(screen.getByRole('heading', { level: 1, name: story.title })).toBeVisible();
      expect(screen.getByText(story.incident)).toBeVisible();
      expect(screen.getAllByRole('region', { name: /^Scenario del round / })).toHaveLength(1);
      expect(screen.getByRole('region', { name: `Scenario del round ${index + 1}` })).toHaveTextContent(story.heading);
      expect(screen.getByRole('heading', { name: story.question })).toBeVisible();
      expect(screen.getByRole('heading', { name: story.frames[0].title })).toBeVisible();
      expect(screen.getByRole('progressbar', { name: 'Avanzamento della simulazione' })).toHaveAttribute('value', '0');
      expect(screen.getByRole('button', { name: 'Riproduci simulazione' })).toBeVisible();
      for (const option of options) {
        const button = screen.getByRole('button', { name: `Applica risposta ${option}` });
        expect(button).toHaveTextContent(story.optionLabels[option]);
        expect(button).toHaveAccessibleDescription(`${story.optionLabels[option]} ${story.optionHints[option]}`);
        expect(button).not.toHaveTextContent(/punti/);
      }
      fireEvent.click(screen.getByRole('button', { name: 'Passaggio successivo' }));
      fireEvent.click(screen.getByRole('button', { name: 'Apri voto' }));
      fireEvent.click(screen.getByRole('button', { name: `Applica risposta ${best[index]}` }));
      expect(screen.getByRole('region', { name: 'Reveal' })).toHaveTextContent(story.optionConsequences[best[index]]);
      if (index < 4) fireEvent.click(screen.getByRole('button', { name: 'Prossimo round' }));
    }
    expect(screen.getByTestId('score')).toHaveTextContent('500 / 500');
    expect(screen.getByRole('timer')).toHaveTextContent('01:30');
  });

  it('covers exactly five distinct stories with three frames, three observations and fifteen hints', () => {
    expect(Object.keys(roundStories).sort()).toEqual([...rounds].sort());
    expect(new Set(rounds.map(round => roundStories[round].visual)).size).toBe(5);
    expect(new Set(rounds.map(round => roundStories[round].heading)).size).toBe(5);
    for (const round of rounds) {
      const story = roundStories[round];
      expect(story.frames).toHaveLength(3);
      expect(new Set(story.frames.map(frame => frame.title)).size).toBe(3);
      expect(story.observations).toHaveLength(3);
      expect(story.cards).toHaveLength(round === 'round_1' ? 0 : 3);
      for (const card of story.cards) expect(card.states).toHaveLength(3);
      expect(Object.keys(story.optionLabels).sort()).toEqual(options);
      expect(Object.keys(story.optionConsequences).sort()).toEqual(options);
      for (const option of options) {
        expect(story.optionLabels[option]).not.toMatch(/punti|100\/500|risposta corretta/i);
        expect(story.optionHints[option]).not.toMatch(/punti|100\/500|risposta corretta/i);
        expect(story.optionConsequences[option]).not.toBe(gameData.content[round].options[option].motivo);
      }
    }
    expect(roundStories.round_4.decision).toContain('non sono CU Fabric');
    expect(roundStories.boss.closing).toContain('Una notifica non equivale a un’approvazione');
  });

  it('explains technical choices and preserves the distinction between energy, compute and authorization', () => {
    expect(roundStories.round_1.problem).toContain('orari, chiamati timestamp');
    expect(roundStories.round_1.optionHints.A).toContain('trasforma i messaggi all’arrivo');
    expect(roundStories.round_1.optionHints.B).toContain('conserva i messaggi originali');
    expect(roundStories.round_1.optionHints.C).toContain('intervalli di 10 secondi');
    expect(roundStories.round_2.optionHints.A).toContain('non garantisce');
    expect(roundStories.round_2.optionHints.B).toContain('assegnare fiducia');
    expect(roundStories.round_2.optionHints.C).toContain('origini indipendenti');
    expect(roundStories.round_3.optionHints.A).toContain('uno alla volta');
    expect(roundStories.round_3.optionHints.B).toContain('fino a tre');
    expect(roundStories.round_3.optionHints.C).toContain('componenti da cui quei servizi dipendono');
    expect(roundStories.round_4.decision).toContain('funzione obiettivo, cioè il criterio');
    expect(roundStories.round_4.decision).toContain('non sono CU Fabric');
    expect(roundStories.boss.situation).toContain('distinto dalle metriche CU');
    expect(roundStories.boss.optionHints.B).toContain('cioè in attesa di approvazione');
    expect(roundStories.boss.optionHints.C).toContain('prima dell’avvio della pipeline');
  });
});
