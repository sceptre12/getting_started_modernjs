import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { getSession } from '@funglr/shared';

import Page from './page';

describe('comments standalone index page (MF-5)', () => {
  it('Start demo session seeds the demo user and shows the demo comment section', async () => {
    render(<Page />);
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Comments MFE standalone',
      }),
    ).toBeTruthy();
    expect(
      screen.getByText('Start a demo session from the index page'),
    ).toBeTruthy();
    expect(getSession()).toBeNull();

    await userEvent.click(
      screen.getByRole('button', { name: 'Start demo session' }),
    );

    expect(await screen.findByLabelText('Write a reply...')).toBeTruthy();
    expect(getSession()).not.toBeNull();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Demo post' }),
    ).toBeTruthy();
  });
});
