import { DEMO_EMAIL, findUserByEmail, getSession } from '@funglr/shared';
import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import Page from './page';

describe('standalone index page', () => {
  it('links to the three compose paths', () => {
    render(<Page />);
    for (const path of ['/compose/text', '/compose/image', '/compose/audio']) {
      expect(
        screen.getByRole('link', { name: path }).getAttribute('href'),
      ).toBe(path);
    }
  });

  it('Start demo session seeds the demo user and sets the session', async () => {
    render(<Page />);
    expect(getSession()).toBeNull();
    await userEvent.click(
      screen.getByRole('button', { name: 'Start demo session' }),
    );
    await waitFor(() => expect(getSession()).not.toBeNull());
    const demo = await findUserByEmail(DEMO_EMAIL);
    expect(getSession()?.userId).toBe(demo?.id);
  });
});
