import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MissionFinal } from './MissionFinal';

describe('English mission finales', () => {
  it.each([
    [200, 'Digital Firefighter', 'The blackout is stopped through recovery and manual interventions. The city is safe, but the post-mortem will be long.'],
    [250, 'Emergency Operator', 'The crisis is resolved, but technical debt, high costs and some degraded services remain.'],
    [350, 'Resilience Architect', 'The city is saved with a controlled compromise on capacity, cost or recovery time.'],
    [450, 'Guardian of the Grid', 'Milano is stabilized, essential services remain operational and the complete incident sequence is available for analysis.'],
  ] as const)('shows the complete English outcome at %s points', (score, rankName, description) => {
    render(<MissionFinal score={score} rankName={rankName} onReviewTeaching={vi.fn()} onReviewCapacity={vi.fn()} />);
    const finale = screen.getByRole('region', { name: 'Mission completed' });
    expect(screen.getByRole('heading', { level: 1, name: rankName })).toBeVisible();
    expect(finale).toHaveTextContent(description);
    expect(finale.querySelector('[aria-current="step"]')).toHaveTextContent(description);
    expect(screen.getByTestId('final-score')).toHaveTextContent(`${score} / 500`);
    expect(finale).not.toHaveTextContent(/viene|città|servizi|Missione|pubblico|workshop|Vevox|\bWPC\b|Evidence-Led|backup/i);
  });
});
