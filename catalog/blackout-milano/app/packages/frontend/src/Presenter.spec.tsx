import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LegacyApp as App } from './App';
import { options, rounds } from './game';
import { lessons } from './teaching';
import { roundStories } from './round-stories';
import manifest from './generated/architectures.json';

vi.mock('./CapacityLab', () => ({
  CapacityLab: () => <section aria-label="Capacity Lab">Dati sintetici, non misurati</section>,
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

    fireEvent.click(screen.getByRole('button', { name: 'Entra nella Control Room' }));
    expectPageStart();
    fireEvent.click(screen.getByRole('button', { name: 'Apri voto' }));
    fireEvent.click(screen.getByRole('button', { name: 'Applica risposta B' }));
    expect(scrollTo).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Spiega in Fabric' }));
    expectPageStart();
    fireEvent.click(screen.getByRole('button', { name: 'Risposta A · 70 punti' }));
    expect(scrollTo).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Confronta i profili CU simulati' }));
    expect(await screen.findByRole('region', { name: 'Capacity Lab' })).toBeVisible();
    expectPageStart();
    fireEvent.click(screen.getByRole('button', { name: 'Torna alla Control Room' }));
    expectPageStart();

    fireEvent.click(screen.getByRole('button', { name: 'Prossimo round' }));
    expectPageStart();
    vi.useFakeTimers();
    fireEvent.click(screen.getByRole('button', { name: 'Riprendi' }));
    act(() => vi.advanceTimersByTime(1000));
    expect(scrollTo).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Briefing di missione' }));
    expectPageStart();
    fireEvent.click(screen.getByRole('button', { name: 'Entra nella Control Room' }));
    expectPageStart();
    fireEvent.click(screen.getByRole('button', { name: 'Nuova sessione' }));
    fireEvent.click(screen.getByRole('button', { name: 'Conferma nuova sessione' }));
    expectPageStart();
  });

  it('hides answers until voting and retains score across all three views', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Entra nella Control Room' }));
    expect(screen.getByRole('button', { name: /Dietro la decisione/ })).toBeDisabled();
    expect(screen.queryByText('100 punti')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Apri voto' }));
    fireEvent.click(screen.getByRole('button', { name: 'Applica risposta B' }));
    expect(screen.getByTestId('score')).toHaveTextContent('100 / 500');
    fireEvent.click(screen.getByRole('button', { name: 'Spiega in Fabric' }));
    expect(screen.getByRole('region', { name: 'Spiegazione tecnica' })).toBeVisible();
    const dialog = screen.getByRole('dialog', { hidden: true });
    const close = vi.fn();
    Object.defineProperty(dialog, 'close', { value: close });
    fireEvent.keyDown(dialog, { key: 'Enter' });
    expect(close).not.toHaveBeenCalled();
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(close).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: 'Risposta A · 70 punti' }));
    expect(screen.getByRole('heading', { name: 'Quali item utilizziamo' })).toBeVisible();
    expect(screen.getByText(lessons.round_1.options.A.selection)).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Confronta i profili CU simulati' }));
    expect(await screen.findByRole('region', { name: 'Capacity Lab' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Torna alla Control Room' }));
    expect(screen.getByTestId('score')).toHaveTextContent('100 / 500');
    expect(screen.getByRole('button', { name: 'Riprendi' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Prossimo round' }));
    expect(screen.getByRole('heading', { name: roundStories.round_2.title })).toBeVisible();
    expect(screen.getByRole('button', { name: /Dietro la decisione/ })).toBeDisabled();
  });

  it.each(rounds)('%s shows all three concrete solutions without presenter notes', (round) => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Entra nella Control Room' }));
    const best = ['B', 'C', 'A', 'C', 'B'] as const;
    for (let index = 0; index <= rounds.indexOf(round); index++) {
      fireEvent.click(screen.getByRole('button', { name: 'Apri voto' }));
      fireEvent.click(screen.getByRole('button', { name: `Applica risposta ${best[index]}` }));
      if (index < rounds.indexOf(round)) fireEvent.click(screen.getByRole('button', { name: 'Prossimo round' }));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Spiega in Fabric' }));
    expect(screen.getByText(lessons[round].principle)).toBeVisible();
    for (const option of options) {
      fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Risposta ${option} ·`) }));
      const lesson = lessons[round].options[option];
      const story = roundStories[round];
      expect(screen.getByRole('heading', { name: `${option} — ${story.optionLabels[option]}` })).toBeVisible();
      expect(screen.getByText(story.optionConsequences[option])).toBeVisible();
      const diagram = manifest[`${round}_${option}`];
      expect(screen.getByRole('img', { name: `${diagram.title}. ${diagram.description}` })).toHaveAttribute('src', diagram.src);
      expect(screen.getByRole('button', { name: 'Ingrandisci immagine' })).toBeVisible();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      const items = within(screen.getByRole('region', { name: 'Item Fabric della soluzione' }));
      expect(items.getAllByRole('listitem')).toHaveLength(lesson.items.length);
      for (const item of lesson.items) {
        expect(items.getByRole('heading', { name: item.name })).toBeVisible();
        expect(items.getByText(item.role)).toBeVisible();
      }
      const configuration = screen.getByRole('region', { name: 'Configurazione della soluzione' });
      expect(within(configuration).getAllByRole('listitem')).toHaveLength(4);
      for (const step of lesson.steps) expect(configuration).toHaveTextContent(step);
      expect(screen.getByText(lesson.selection)).toBeVisible();
      expect(screen.queryByText(/notebook di backup|sessione indipendente|esempio già pronto|progetto Dev|non bloccante|il relatore applica|il ritorno non riavvia/i)).not.toBeInTheDocument();
    }
  });

  it('requires confirmation to reset and expires the confirmation', () => {
    vi.useFakeTimers();
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Entra nella Control Room' }));
    fireEvent.click(screen.getByRole('button', { name: 'Apri voto' }));
    fireEvent.click(screen.getByRole('button', { name: 'Applica risposta B' }));
    fireEvent.click(screen.getByRole('button', { name: 'Nuova sessione' }));
    expect(screen.getByTestId('score')).toHaveTextContent('100');
    act(() => vi.advanceTimersByTime(4001));
    expect(screen.getByRole('button', { name: 'Nuova sessione' })).toBeVisible();
    expect(screen.getByTestId('score')).toHaveTextContent('100');
    fireEvent.click(screen.getByRole('button', { name: 'Nuova sessione' }));
    fireEvent.click(screen.getByRole('button', { name: 'Conferma nuova sessione' }));
    expect(screen.getByRole('region', { name: 'Briefing di missione' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Entra nella Control Room' }));
    expect(screen.getByTestId('score')).toHaveTextContent('0 / 500');
  });
});
