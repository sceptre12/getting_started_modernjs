import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import App from './App';

describe('feed MFE stub', () => {
  it('renders the App stub', () => {
    render(<App />);
    expect(
      screen.getByRole('heading', { name: 'Feed MFE (stub)' }),
    ).toBeTruthy();
  });
});
