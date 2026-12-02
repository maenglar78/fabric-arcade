import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { gameData, options, rounds, type RoundId } from './game';
import { roundStories } from './round-stories';

const best = ['B', 'C', 'A', 'C', 'B'] as const;

function enter() {
  fireEvent.click(screen.getByRole('button', { name: 'Enter the Control Room' }));
}

function advance(seconds: number) {
  for (let index = 0; index < seconds; index++) act(() => vi.advanceTimersByTime(1000));
}

function enterRound(round: RoundId) {
  render(<App />);
  enter();
  for (let index = 0; index < rounds.indexOf(round); index++) {
    fireEvent.click(screen.getByRole('button', { name: 'Make a decision' }));
    fireEvent.click(screen.getByRole('button', { name: `Choose option ${best[index]}` }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Next round' })[0]);
  }
}

describe('mission briefing and five round narratives', () => {
  afterEach(() => vi.useRealTimers());

  it('starts on a briefing with the role, location, tools and rules, without answers', () => {
    render(<App />);
    const briefing = screen.getByRole('region', { name: 'Mission briefing' });
    expect(briefing).toHaveTextContent('This is a single-player mission.');
    expect(briefing).toHaveTextContent('Gameplay does not require executing any workload.');
    expect(briefing).toHaveTextContent('All scenario data and metrics are synthetic');
    for (const title of ['Your role', 'Your location', 'Your mission']) {
      expect(within(briefing).getByRole('heading', { name: title })).toBeVisible();
    }
    const architecture = within(briefing).getByRole('region', { name: 'Reference Fabric architecture' });
    for (const name of ['MilanoGridStream', 'MilanoGrid_EH', 'GridOperations', 'EmergencyAnalysis',
      'MilanoGrid_LH', 'PlanRecovery', 'ValidateRecoveryStep', 'AllocateEmergencyPower',
      'MilanoEmergencyRecovery', 'BlackoutCommander', 'MilanoContainment', 'ValidateActionPolicy']) {
      expect(architecture).toHaveTextContent(name);
    }
    expect(architecture).toHaveTextContent('signal collection, analysis and intervention coordination');
    expect(architecture).toHaveTextContent('where to require human approval');
    expect(screen.queryByRole('timer')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Make a decision' })).not.toBeInTheDocument();
    expect(screen.queryByText(/100 points|70 points|40 points|500\/500/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Behind the decision' })).toBeDisabled();
    enter();
    expect(screen.getByRole('heading', { name: roundStories.round_1.title })).toBeVisible();
    expect(screen.getByRole('timer')).toHaveTextContent('07:00');
    expect(screen.getByTestId('score')).toHaveTextContent('0 / 500');
  });

  it('explains the scenario and Fabric responsibilities without relying on unexplained asset terminology', () => {
    render(<App />);
    const briefing = screen.getByRole('region', { name: 'Mission briefing' });
    const architecture = within(briefing).getByRole('region', { name: 'Reference Fabric architecture' });
    expect(briefing).toHaveTextContent('You choose each strategy yourself');
    expect(briefing).not.toHaveTextContent(/majority|vote|presenter|workshop|Vevox|\bWPC\b|Evidence-Led|backup/i);
    expect(briefing).toHaveTextContent('some districts are dark');
    expect(architecture).toHaveTextContent('The Eventhouse hosts the KQL database');
    expect(architecture).toHaveTextContent('queries: requests to analyze data');
    expect(architecture).toHaveTextContent('grid components');
    expect(architecture).toHaveTextContent('required conditions for each step');
    expect(architecture).toHaveTextContent('Receiving a notification is not approving an action');
    expect(briefing).not.toHaveTextContent('Il Lakehouse conserva asset, dipendenze e piani');
    expect(screen.queryByRole('button', { name: 'Make a decision' })).not.toBeInTheDocument();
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

  it.each(rounds)('%s autoplays the three narrative stages without playback controls', round => {
    vi.useFakeTimers();
    enterRound(round);
    const story = roundStories[round];
    expect(document.body).not.toHaveTextContent(/majority|vote|presenter|workshop|Vevox|\bWPC\b|Evidence-Led|backup/i);
    const region = screen.getByRole('region', { name: `Round scenario ${rounds.indexOf(round) + 1}` });
    expect(within(region).getByRole('heading', { name: story.frames[0].title })).toBeVisible();
    expect(region).not.toHaveTextContent('Animazione simbolica, non un filmato né telemetria reale');
    expect(screen.queryByRole('button', { name: 'Riproduci simulazione' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Passaggio successivo' })).not.toBeInTheDocument();
    advance(6);
    expect(within(region).getByRole('heading', { name: story.frames[1].title })).toBeVisible();
    for (const card of story.cards) expect(region).toHaveTextContent(card.states[1]);
    advance(6);
    expect(within(region).getByRole('heading', { name: story.frames[2].title })).toBeVisible();
    for (const card of story.cards) expect(region).toHaveTextContent(card.states[2]);
    expect(screen.getByRole('timer')).toHaveTextContent(round === 'boss' ? '01:30' : '07:00');
  });

  it.each(rounds)('%s loops automatically every 18 seconds', round => {
    vi.useFakeTimers();
    enterRound(round);
    const story = roundStories[round];
    advance(18);
    expect(screen.getByRole('progressbar', { name: 'Simulation progress' })).toHaveAttribute('value', '0');
    expect(screen.getByRole('heading', { name: story.frames[0].title })).toBeVisible();
    expect(screen.getByRole('timer')).toHaveTextContent(round === 'boss' ? '01:30' : '07:00');
  });

  it.each(rounds)('%s keeps the round timer paused during autoplay and stops playback when the vote starts', round => {
    vi.useFakeTimers();
    enterRound(round);
    const paused = screen.getByRole('timer').textContent;
    advance(3);
    expect(screen.getByRole('timer')).toHaveTextContent(paused!);
    fireEvent.click(screen.getByRole('button', { name: 'Make a decision' }));
    expect(screen.getByRole('button', { name: 'Choose option B' })).toBeEnabled();
    expect(screen.getByTestId('score')).toHaveTextContent(`${rounds.indexOf(round) * 100} / 500`);
  });

  it('returns to the briefing without losing the choice, score or timer, and never resumes implicitly', () => {
    vi.useFakeTimers();
    render(<App />);
    enter();
    fireEvent.click(screen.getByRole('button', { name: 'Make a decision' }));
    fireEvent.click(screen.getByRole('button', { name: 'Choose option B' }));
    fireEvent.click(screen.getByRole('button', { name: 'Resume' }));
    advance(2);
    fireEvent.click(screen.getByRole('button', { name: 'Mission briefing' }));
    advance(10);
    enter();
    expect(screen.getByTestId('score')).toHaveTextContent('100 / 500');
    expect(screen.getByRole('timer')).toHaveTextContent('06:58');
    expect(screen.getByRole('region', { name: 'Reveal' })).toHaveTextContent('OPTION B');
    expect(screen.getByRole('button', { name: 'Resume' })).toBeVisible();
  });

  it('uses the revised incident, labels and consequences consistently without changing option identities or scores', () => {
    render(<App />);
    enter();
    for (const [index, round] of rounds.entries()) {
      const story = roundStories[round];
      expect(screen.getByRole('heading', { level: 1, name: story.title })).toBeVisible();
      expect(screen.getByText(story.incident)).toBeVisible();
      expect(screen.getAllByRole('region', { name: /^Round scenario / })).toHaveLength(1);
      expect(screen.getByRole('region', { name: `Round scenario ${index + 1}` })).toHaveTextContent(story.heading);
      expect(screen.getByRole('heading', { name: story.question })).toBeVisible();
      expect(screen.getByRole('heading', { name: story.frames[0].title })).toBeVisible();
      expect(screen.getByRole('progressbar', { name: 'Simulation progress' })).toHaveAttribute('value', '0');
      expect(screen.queryByRole('button', { name: 'Riproduci simulazione' })).not.toBeInTheDocument();
      for (const option of options) {
        const button = screen.getByRole('button', { name: `Choose option ${option}` });
        expect(button).toHaveTextContent(story.optionLabels[option]);
        expect(button).toHaveAccessibleDescription(`${story.optionLabels[option]} ${story.optionHints[option]}`);
        expect(button).not.toHaveTextContent(/points/);
      }
      fireEvent.click(screen.getByRole('button', { name: 'Make a decision' }));
      fireEvent.click(screen.getByRole('button', { name: `Choose option ${best[index]}` }));
      expect(screen.getByRole('region', { name: 'Reveal' })).toHaveTextContent(story.optionConsequences[best[index]]);
      if (index < 4) fireEvent.click(screen.getAllByRole('button', { name: 'Next round' })[0]);
    }
    expect(screen.getByTestId('score')).toHaveTextContent('500 / 500');
    expect(screen.getByRole('timer')).toHaveTextContent('01:30');
    fireEvent.click(screen.getAllByRole('button', { name: 'Show final result' })[0]);
    expect(screen.getByRole('heading', { level: 1, name: 'Guardian of the Grid' })).toBeVisible();
    expect(screen.getByTestId('final-score')).toHaveTextContent('500 / 500');
    expect(screen.getByRole('region', { name: 'Mission completed' })).toHaveTextContent(
      'Milano is stabilized, essential services remain operational and the complete incident sequence is available for analysis.',
    );
    expect(screen.getByRole('region', { name: 'Mission completed' }).querySelectorAll('[aria-current="step"]')).toHaveLength(1);
    expect(screen.getByText('200–249')).toBeVisible();
    expect(screen.getByText('450–500')).toBeVisible();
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
        expect(story.optionLabels[option]).not.toMatch(/points|100\/500|risposta corretta/i);
        expect(story.optionHints[option]).not.toMatch(/points|100\/500|risposta corretta/i);
        expect(story.optionConsequences[option]).not.toBe(gameData.content[round].options[option].motivo);
      }
    }
    expect(roundStories.round_4.decision).toContain('outcome that should guide');
    expect(roundStories.boss.closing).toBe('');
  });

  it('explains technical choices and preserves the distinction between energy, compute and authorization', () => {
    expect(roundStories.round_1.problem).toContain('orderly, timely reads');
    expect(roundStories.round_1.problem).toContain('revisit the received data');
    expect(roundStories.round_1.question).toBe(
      'How will you organize ingestion, retention and operational reads?',
    );
    expect(roundStories.round_1.optionHints.A).toContain('transforms incoming messages');
    expect(roundStories.round_1.optionHints.B).toContain('retains original messages');
    expect(roundStories.round_1.optionHints.C).toContain('10-second intervals');
    expect(roundStories.round_2.optionHints.A).toContain('matching readings');
    expect(roundStories.round_2.optionHints.B).toContain('reported correctly');
    expect(roundStories.round_2.optionHints.C).toContain('separate origins');
    expect(roundStories.round_3.optionHints.A).toContain('before proceeding');
    expect(roundStories.round_3.optionHints.B).toContain('up to three');
    expect(roundStories.round_3.optionHints.C).toContain('all their dependencies');
    expect(roundStories.round_4.decision).toContain('the outcome that should guide');
    expect(roundStories.boss.situation).toContain('90 seconds');
    expect(roundStories.boss.optionHints.B).toContain('pending');
    expect(roundStories.boss.optionHints.C).toContain('reserve and demand limit');
  });
});
