import { act, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { getCounter, incrementCounter } from '@funglr/shared';
import ComposeBar from './ComposeBar';

describe('mfe_compose ComposeBar counter display', () => {
  it('shows the shared counter and follows increments', () => {
    const { container } = render(<ComposeBar />);
    const output = container.querySelector('output[data-counter]');
    expect(output?.textContent).toBe(String(getCounter()));
    act(() => {
      incrementCounter();
    });
    expect(output?.textContent).toBe(String(getCounter()));
    expect(getCounter()).toBeGreaterThan(0);
  });
});
