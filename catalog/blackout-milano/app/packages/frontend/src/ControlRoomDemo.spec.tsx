import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ControlRoomDemo } from './ControlRoomDemo';
import rounds from './control-room-rounds.json';

const evidence = Object.fromEntries(rounds.map(round => [round.id, {
  label: `Item ${round.id}`,
  url: `https://app.fabric.microsoft.com/groups/test/items/${round.id}`,
  status: 'verified',
  note: 'Snapshot sintetico verificato.',
}]));

function enter() {
  const view = render(<ControlRoomDemo onLegacy={vi.fn()} evidence={evidence} />);
  fireEvent.click(screen.getByRole('button', { name: 'Entra nella Control Room' }));
  return view;
}

describe('evidence-led Control Room', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('starts with the approved timebox, snapshot boundary and a separate legacy edition', () => {
    const onLegacy = vi.fn();
    render(<ControlRoomDemo onLegacy={onLegacy} evidence={evidence} />);
    expect(screen.getByText(/15 di introduzione, 30 di demo, 5 di riepilogo/)).toBeVisible();
    expect(screen.getByText(/Non è telemetria live/)).toBeVisible();
    expect(screen.queryByText('100 punti')).not.toBeInTheDocument();
    fireEvent.click(screen.getByText('Edizione precedente e Golden 500'));
    fireEvent.click(screen.getByRole('button', { name: 'Apri edizione precedente' }));
    expect(onLegacy).toHaveBeenCalledOnce();
  });

  it('offers neutral evidence before voting, with no correct-answer points or explanation', () => {
    enter();
    const link = screen.getByRole('link', { name: /Apri Item round_1 in Fabric/ });
    expect(link).toHaveAttribute('href', evidence.round_1.url);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByRole('region', { name: 'Evidenze prima del voto' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Applica risposta B' })).toBeDisabled();
    expect(screen.queryByRole('region', { name: 'Reveal' })).not.toBeInTheDocument();
    for (const option of rounds[0].options) {
      expect(screen.getByText(option.label)).toBeVisible();
      expect(screen.queryByText(option.explanation)).not.toBeInTheDocument();
    }
    expect(screen.queryByText('100 punti')).not.toBeInTheDocument();
  });

  it.each(['unavailable', 'missing', 'invalid-url'])('surfaces %s evidence and prevents an unsupported vote', (failure) => {
    const unavailable: typeof evidence = { ...evidence, round_1: { ...evidence.round_1, status: 'unavailable', note: 'Preparazione non completata.' } };
    if (failure === 'missing') delete unavailable.round_1;
    if (failure === 'invalid-url') unavailable.round_1 = { ...evidence.round_1, url: 'https://example.com/not-fabric' };
    render(<ControlRoomDemo onLegacy={vi.fn()} evidence={unavailable} />);
    fireEvent.click(screen.getByRole('button', { name: 'Entra nella Control Room' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Evidenza Fabric non pronta');
    expect(screen.getByRole('button', { name: 'Apri voto' })).toBeDisabled();
    expect(screen.queryByRole('link', { name: /Apri .* in Fabric/ })).not.toBeInTheDocument();
  });

  it('counts down exactly one minute, supports pause and applies the majority once after expiry', () => {
    vi.useFakeTimers();
    enter();
    fireEvent.click(screen.getByRole('button', { name: 'Apri voto' }));
    expect(screen.getByRole('timer')).toHaveTextContent('01:00');
    act(() => vi.advanceTimersByTime(10_000));
    expect(screen.getByRole('timer')).toHaveTextContent('00:50');
    fireEvent.click(screen.getByRole('button', { name: 'Pausa timer' }));
    act(() => vi.advanceTimersByTime(15_000));
    expect(screen.getByRole('timer')).toHaveTextContent('00:50');
    fireEvent.click(screen.getByRole('button', { name: 'Riprendi timer' }));
    act(() => vi.advanceTimersByTime(50_000));
    expect(screen.getByRole('timer')).toHaveTextContent('00:00');
    expect(screen.getByRole('status')).toHaveTextContent('applica la maggioranza');
    fireEvent.click(screen.getByRole('button', { name: 'Applica risposta B' }));
    fireEvent.click(screen.getByRole('button', { name: 'Applica risposta B' }));
    expect(screen.getByTestId('control-room-score')).toHaveTextContent('100 / 500');
    expect(screen.getByRole('region', { name: 'Reveal' })).toHaveTextContent(rounds[0].options[1].explanation);
    expect(screen.getByRole('region', { name: 'Confronto delle conseguenze' })).toBeVisible();
    expect(screen.getByText('Requisiti · perché la risposta ha più o meno punti')).toBeVisible();
    expect(screen.getAllByText(/CU\(s\)/).length).toBeGreaterThan(0);
  });

  it('starts explanations and new rounds at the top without scrolling on alternative changes', () => {
    enter();
    const scroll = vi.spyOn(window, 'scrollTo');
    scroll.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Apri voto' }));
    fireEvent.click(screen.getByRole('button', { name: 'Applica risposta B' }));
    expect(scroll).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Spiega in Fabric' }));
    expect(scroll).toHaveBeenCalledExactlyOnceWith({ top: 0, left: 0, behavior: 'instant' });
    scroll.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Risposta A · 70 punti' }));
    expect(scroll).not.toHaveBeenCalled();
    expect(screen.getByRole('region', { name: 'Spiegazione tecnica' })).toHaveTextContent(rounds[0].options[0].explanation);
    expect(screen.getByTestId('control-room-score')).toHaveTextContent('100 / 500');
    fireEvent.click(screen.getByRole('button', { name: 'Torna alla Control Room' }));
    expect(scroll).toHaveBeenCalledOnce();
    scroll.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Prossimo round' }));
    expect(scroll).toHaveBeenCalledOnce();
    expect(screen.getByRole('timer')).toHaveTextContent('01:00');
    expect(screen.getByRole('button', { name: 'Applica risposta A' })).toBeDisabled();
  });

  it('completes five evidence-led rounds and exposes all fifteen explanations only after voting', () => {
    enter();
    const best = ['B', 'C', 'A', 'C', 'B'];
    for (const [index, round] of rounds.entries()) {
      expect(screen.getByRole('heading', { name: round.title })).toBeVisible();
      expect(screen.getByRole('timer')).toHaveTextContent('01:00');
      expect(screen.getByRole('link', { name: `Apri Item ${round.id} in Fabric (nuova scheda)` })).toHaveAttribute('href', evidence[round.id].url);
      fireEvent.click(screen.getByRole('button', { name: 'Apri voto' }));
      fireEvent.click(screen.getByRole('button', { name: `Applica risposta ${best[index]}` }));
      expect(screen.getByTestId('control-room-score')).toHaveTextContent(`${(index + 1) * 100} / 500`);
      fireEvent.click(screen.getByRole('button', { name: 'Spiega in Fabric' }));
      for (const option of round.options) {
        fireEvent.click(screen.getByRole('button', { name: `Risposta ${option.id} · ${option.points} punti` }));
        const explanation = screen.getByRole('region', { name: 'Spiegazione tecnica' });
        expect(within(explanation).getByText(option.explanation)).toBeVisible();
        expect(within(explanation).getByText(round.boundary)).toBeVisible();
      }
      fireEvent.click(screen.getByRole('button', { name: 'Torna alla Control Room' }));
      fireEvent.click(screen.getByRole('button', { name: index === 4 ? 'Riepilogo missione' : 'Prossimo round' }));
    }
    expect(screen.getByRole('heading', { name: 'Missione completata' })).toBeVisible();
    expect(screen.getByTestId('control-room-score')).toHaveTextContent('500 / 500');
    expect(screen.queryByRole('button', { name: 'Prossimo round' })).not.toBeInTheDocument();
  });

  it('requires reset confirmation and clears all local decisions and timers', () => {
    vi.useFakeTimers();
    enter();
    fireEvent.click(screen.getByRole('button', { name: 'Apri voto' }));
    fireEvent.click(screen.getByRole('button', { name: 'Applica risposta A' }));
    expect(screen.getByTestId('control-room-score')).toHaveTextContent('70 / 500');
    fireEvent.click(screen.getByRole('button', { name: 'Nuova sessione' }));
    act(() => vi.advanceTimersByTime(4000));
    expect(screen.queryByRole('button', { name: 'Conferma nuova sessione' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Nuova sessione' }));
    fireEvent.click(screen.getByRole('button', { name: 'Conferma nuova sessione' }));
    fireEvent.click(screen.getByRole('button', { name: 'Entra nella Control Room' }));
    expect(screen.getByTestId('control-room-score')).toHaveTextContent('0 / 500');
    expect(screen.getByRole('timer')).toHaveTextContent('01:00');
    expect(screen.getByRole('heading', { name: rounds[0].title })).toBeVisible();
  });

  it('defines five explicit contracts, fifteen answers, a unique 100-point answer and no emotional service hierarchy', () => {
    expect(rounds.map(round => round.id)).toEqual(['round_1', 'round_2', 'round_3', 'round_4', 'boss']);
    for (const round of rounds) {
      expect(round.options.map(option => option.id)).toEqual(['A', 'B', 'C']);
      expect(round.options.filter(option => option.points === 100)).toHaveLength(1);
      expect(round.requirements).toHaveLength(3);
      expect(round.observe).toHaveLength(3);
      expect(round.sources.length).toBeGreaterThan(0);
    }
    expect(JSON.stringify(rounds.slice(2, 4))).not.toMatch(/ospedal|servizi essenziali|cittadini serviti/i);
    expect(rounds[3].requirements.join(' ')).toContain('Import');
    expect(rounds[3].options[2].explanation).toContain('non lo garantisce');
  });
});
