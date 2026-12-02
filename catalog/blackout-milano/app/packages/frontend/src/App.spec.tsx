//-----------------------------------------------------------------------
// <copyright company="Microsoft Corporation">
//        Copyright (c) Microsoft Corporation.  All rights reserved.
//        Licensed under the MIT license. See LICENSE file in the project root for full license information.
// </copyright>
//-----------------------------------------------------------------------

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

// The welcome view polls a dev-only activity endpoint via `useSourceActivity`.
// In this smoke test there is no dev server, so stub the hook to return no feed:
// the view renders its illustrative state synchronously and nothing settles after
// the test (which would otherwise log a React `act(...)` warning).
vi.mock('./Welcome.activity', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./Welcome.activity')>();
  return { ...actual, useSourceActivity: () => null };
});

import App from '@/App';

describe('App', () => {
  it('renders without throwing', () => {
    expect(() => render(<App />)).not.toThrow();
  });

  it('mounts content into the document', () => {
    render(<App />);
    expect(document.body).not.toBeEmptyDOMElement();
  });

  it('ships only the single-player game and resolves every decision without workload requests', () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('No workload execution allowed'));
    try {
      render(<App />);
      expect(document.body).not.toHaveTextContent(/Evidence-Led|backup|workshop|presenter|Vevox|\bWPC\b/i);
      fireEvent.click(screen.getByRole('button', { name: 'Enter the Control Room' }));
      for (const [index, option] of ['B', 'C', 'A', 'C', 'B'].entries()) {
        fireEvent.click(screen.getByRole('button', { name: 'Make a decision' }));
        fireEvent.click(screen.getByRole('button', { name: `Choose option ${option}` }));
        expect(screen.getByTestId('score')).toHaveTextContent(`${(index + 1) * 100} / 500`);
        expect(document.body).not.toHaveTextContent(/majority|vote|Evidence-Led|backup|workshop|presenter|Vevox|\bWPC\b/i);
        if (index < 4) fireEvent.click(screen.getAllByRole('button', { name: 'Next round' })[0]);
      }
      fireEvent.click(screen.getAllByRole('button', { name: 'Show final result' })[0]);
      expect(screen.getByRole('heading', { level: 1, name: 'Guardian of the Grid' })).toBeVisible();
      expect(screen.getByTestId('final-score')).toHaveTextContent('500 / 500');
      expect(fetch).not.toHaveBeenCalled();
    } finally {
      fetch.mockRestore();
    }
  });
});
