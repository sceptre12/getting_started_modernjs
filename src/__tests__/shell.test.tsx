import { render, screen } from '@testing-library/react';
import { MemoryRouter } from '@modern-js/runtime/router';
import { describe, expect, it } from 'vitest';
import Layout from '../routes/layout';

describe('shell skeleton', () => {
  it('renders the layout header', () => {
    render(
      <MemoryRouter>
        <Layout />
      </MemoryRouter>,
    );
    expect(screen.getByText('Funglr shell')).toBeTruthy();
  });
});
