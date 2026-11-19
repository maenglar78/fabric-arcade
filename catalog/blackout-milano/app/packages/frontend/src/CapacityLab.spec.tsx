import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CapacityLab } from './CapacityLab';
import { lessons } from './teaching';
import { options, rounds } from './game';
import { storageLessons } from './capacity-model';

vi.mock('@microsoft/fabric-visuals', () => ({
  useCssTheme: () => ({}),
  VegaVisual: () => <div data-testid="cu-chart" />,
}));

describe('audience capacity explanation', () => {
  it('explains compute and storage with worked examples without changing the model', () => {
    render(<CapacityLab roundId="round_1" optionId="B" />);
    const lab = screen.getByRole('region', { name: 'Capacity Lab' });
    expect(lab).toHaveTextContent('non sono la percentuale di utilizzo di una CPU');
    expect(lab).toHaveTextContent('16 CU medie corrispondono al 50%');
    expect(lab).toHaveTextContent('8 CU medie per 10 secondi producono 80 CU(s)');
    expect(lab).toHaveTextContent('25 GB al giorno conservati per sette giorni');
    expect(lab).toHaveTextContent('175 GB');
    expect(lab).toHaveTextContent('La retention è il periodo');
    expect(lab).toHaveTextContent('non una misura dello spazio occupato né una fattura');
    expect(screen.getAllByRole('table')).toHaveLength(1);
    expect(screen.getAllByTestId('cu-chart')).toHaveLength(3);
  });

  it('keeps simulated values explicit and puts the requirement before consumption', () => {
    render(<CapacityLab roundId="round_1" optionId="B" />);
    expect(screen.getByRole('heading', { name: lessons.round_1.principle })).toBeVisible();
    expect(screen.getByText('CAPACITY LAB · COMPUTE E STORAGE SIMULATI')).toBeVisible();
    expect(screen.getByText(/non consumi misurati né stime di costo/)).toBeVisible();
    expect(screen.getAllByTestId('cu-chart')).toHaveLength(3);
    const table = within(screen.getByRole('table', { name: 'Riepilogo compute · profili simulati' }));
    expect(table.getByRole('row', { name: 'A 18,49 23,96 10 710' })).toBeVisible();
    expect(table.getByRole('row', { name: 'B 29,43 34,38 12 1130' })).toBeVisible();
    expect(table.getByRole('row', { name: 'C 13,02 17,71 7 500' })).toBeVisible();
    expect(screen.getAllByRole('table')).toHaveLength(1);
    expect(screen.queryByRole('table', { name: /Proiezione storage/ })).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Metriche della risposta B' })).toHaveTextContent('F32 · 32 CU');
    expect(screen.getByText(/non si sommano/)).toBeVisible();
  });

  it.each(rounds)('%s explains selected storage without inventing measured GB', round => {
    const { rerender } = render(<CapacityLab roundId={round} optionId="A" />);
    for (const option of options) {
      rerender(<CapacityLab roundId={round} optionId={option} />);
      expect(screen.getByRole('region', { name: `Storage della risposta ${option}` })).toHaveTextContent(storageLessons[round][option].keep);
      expect(screen.getByText(storageLessons[round][option].tradeoff)).toBeVisible();
      const storage = within(screen.getByRole('region', { name: `Storage della risposta ${option}` }));
      expect(storage.queryByRole('table')).not.toBeInTheDocument();
      if (round === 'round_1') {
        expect(storage.getByRole('heading', { name: 'Volume logico conservato · 30 giorni' })).toBeVisible();
        expect(screen.getByRole('region', { name: `Storage della risposta ${option}` })).not.toHaveTextContent(/storage scende|più storage|volume maggiore|consuma meno|riduzione|GB a regime/i);
      }
      if (round !== 'round_1') {
        expect(screen.getAllByTestId('cu-chart')).toHaveLength(2);
        expect(screen.getByText(/Non assegniamo GB arbitrari/)).toBeVisible();
        expect(screen.queryByRole('table', { name: /Proiezione storage/ })).not.toBeInTheDocument();
      }
    }
  });
});
