import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import ComposeBar from './ComposeBar';

describe('compose ComposeBar stub', () => {
  it('renders the ComposeBar stub', () => {
    render(<ComposeBar />);
    expect(screen.getByLabelText('ComposeBar stub')).toBeTruthy();
  });
});
