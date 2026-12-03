import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Dashboard from './Dashboard';

describe('mfe_feed exposed modules', () => {
  it('renders mfe_feed/Dashboard', () => {
    const { container } = render(<Dashboard />);
    expect(
      container.querySelector('[data-remote="mfe_feed/Dashboard"]'),
    ).not.toBeNull();
  });
});
