import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LegacyApp as App } from './App';
import { options, rounds } from './game';
import { lessons } from './teaching';
import { roundStories } from './round-stories';
import manifest from './generated/architectures.json';

vi.mock('./CapacityLab', () => ({
  CapacityLab: () => <section aria-label="Capacity Lab">Synthetic data, not measured</section>,
}));

describe('presenter interactions', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('starts each page and round at the top without scrolling on answer changes or timer ticks', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo');
    render(<App />);
    scrollTo.mockClear();

    function expectPageStart() {
      expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 0, left: 0, behavior: 'instant' });
      scrollTo.mockClear();
    }

    fireEvent.click(screen.getByRole('button', { name: 'Enter the Control Room' }));
    expectPageStart();
    fireEvent.click(screen.getByRole('button', { name: 'Make a decision' }));
    fireEvent.click(screen.getByRole('button', { name: 'Choose option B' }));
    expect(scrollTo).not.toHaveBeenCalled();

    fireEvent.click(screen.getAllByRole('button', { name: 'Explore in Fabric' })[0]);
    expectPageStart();
    fireEvent.click(screen.getByRole('button', { name: 'Option A · 70 points' }));
    expect(scrollTo).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Compare synthetic CU profiles' }));
    expect(await screen.findByRole('region', { name: 'Capacity Lab' })).toBeVisible();
    expectPageStart();
    fireEvent.click(screen.getByRole('button', { name: 'Back to the Control Room' }));
    expectPageStart();

    fireEvent.click(screen.getAllByRole('button', { name: 'Next round' })[0]);
    expectPageStart();
    vi.useFakeTimers();
    fireEvent.click(screen.getByRole('button', { name: 'Resume' }));
    act(() => vi.advanceTimersByTime(1000));
    expect(scrollTo).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Mission briefing' }));
    expectPageStart();
    fireEvent.click(screen.getByRole('button', { name: 'Enter the Control Room' }));
    expectPageStart();
    fireEvent.click(screen.getByRole('button', { name: 'New session' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm new session' }));
    expectPageStart();
  });

  it('hides answers until voting and retains score across all three views', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Enter the Control Room' }));
    expect(screen.getByRole('button', { name: /Behind the decision/ })).toBeDisabled();
    expect(screen.queryByText('100 points')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Make a decision' }));
    fireEvent.click(screen.getByRole('button', { name: 'Choose option B' }));
    expect(screen.getByTestId('score')).toHaveTextContent('100 / 500');
    fireEvent.click(screen.getAllByRole('button', { name: 'Explore in Fabric' })[0]);
    expect(screen.getByRole('region', { name: 'Technical explanation' })).toBeVisible();
    const dialog = screen.getByRole('dialog', { hidden: true });
    const close = vi.fn();
    Object.defineProperty(dialog, 'close', { value: close });
    fireEvent.keyDown(dialog, { key: 'Enter' });
    expect(close).not.toHaveBeenCalled();
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(close).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: 'Option A · 70 points' }));
    expect(screen.getByRole('heading', { name: 'Which items we use' })).toBeVisible();
    expect(screen.getByText(lessons.round_1.options.A.selection)).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Compare synthetic CU profiles' }));
    expect(await screen.findByRole('region', { name: 'Capacity Lab' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Back to the Control Room' }));
    expect(screen.getByTestId('score')).toHaveTextContent('100 / 500');
    expect(screen.getByRole('button', { name: 'Resume' })).toBeVisible();
    fireEvent.click(screen.getAllByRole('button', { name: 'Next round' })[0]);
    expect(screen.getByRole('heading', { name: roundStories.round_2.title })).toBeVisible();
    expect(screen.getByRole('button', { name: /Behind the decision/ })).toBeDisabled();
  });

  it.each(rounds)('%s shows all three concrete solutions without presenter notes', (round) => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Enter the Control Room' }));
    const best = ['B', 'C', 'A', 'C', 'B'] as const;
    for (let index = 0; index <= rounds.indexOf(round); index++) {
      fireEvent.click(screen.getByRole('button', { name: 'Make a decision' }));
      fireEvent.click(screen.getByRole('button', { name: `Choose option ${best[index]}` }));
      if (index < rounds.indexOf(round)) fireEvent.click(screen.getAllByRole('button', { name: 'Next round' })[0]);
    }
    fireEvent.click(screen.getAllByRole('button', { name: 'Explore in Fabric' })[0]);
    expect(screen.getByText(lessons[round].principle)).toBeVisible();
    for (const option of options) {
      fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Option ${option} ·`) }));
      const lesson = lessons[round].options[option];
      const story = roundStories[round];
      expect(screen.getByRole('heading', { name: `${option} — ${story.optionLabels[option]}` })).toBeVisible();
      expect(screen.getByText(story.optionConsequences[option])).toBeVisible();
      const diagram = manifest[`${round}_${option}`];
      expect(screen.getByRole('img', { name: `${diagram.title}. ${diagram.description}` })).toHaveAttribute('src', diagram.src);
      expect(screen.getByRole('button', { name: 'Enlarge image' })).toBeVisible();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      const items = within(screen.getByRole('region', { name: 'Fabric solution items' }));
      expect(items.getAllByRole('listitem')).toHaveLength(lesson.items.length);
      for (const item of lesson.items) {
        expect(items.getByRole('heading', { name: item.name })).toBeVisible();
        expect(items.getByText(item.role)).toBeVisible();
      }
      const configuration = screen.getByRole('region', { name: 'Solution configuration' });
      expect(within(configuration).getAllByRole('listitem')).toHaveLength(4);
      for (const step of lesson.steps) expect(configuration).toHaveTextContent(step);
      expect(screen.getByText(lesson.selection)).toBeVisible();
      expect(screen.queryByText(/notebook di backup|sessione indipendente|esempio già pronto|progetto Dev|non bloccante|il relatore applica|il ritorno non riavvia/i)).not.toBeInTheDocument();
    }
  });

  it('requires confirmation to reset and expires the confirmation', () => {
    vi.useFakeTimers();
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Enter the Control Room' }));
    fireEvent.click(screen.getByRole('button', { name: 'Make a decision' }));
    fireEvent.click(screen.getByRole('button', { name: 'Choose option B' }));
    fireEvent.click(screen.getByRole('button', { name: 'New session' }));
    expect(screen.getByTestId('score')).toHaveTextContent('100');
    act(() => vi.advanceTimersByTime(4001));
    expect(screen.getByRole('button', { name: 'New session' })).toBeVisible();
    expect(screen.getByTestId('score')).toHaveTextContent('100');
    fireEvent.click(screen.getByRole('button', { name: 'New session' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm new session' }));
    expect(screen.getByRole('region', { name: 'Mission briefing' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Enter the Control Room' }));
    expect(screen.getByTestId('score')).toHaveTextContent('0 / 500');
  });
});
