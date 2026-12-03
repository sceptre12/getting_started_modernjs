import { act, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { getCounter, incrementCounter, useCounter } from './index';

function Reader() {
  return <output>{useCounter()}</output>;
}

describe('@funglr/shared counter', () => {
  it('increments and notifies a subscribed component', () => {
    const before = getCounter();
    const { container } = render(<Reader />);
    expect(container.textContent).toBe(String(before));
    act(() => {
      incrementCounter();
    });
    expect(getCounter()).toBe(before + 1);
    expect(container.textContent).toBe(String(before + 1));
  });
});
