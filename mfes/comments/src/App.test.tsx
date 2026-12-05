import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { listPosts } from '@funglr/shared';

import App from './App';
import { makeUser, signIn } from './testData';

describe('comments App (standalone demo section)', () => {
  it('asks for a demo session when there is none', () => {
    render(<App />);
    expect(
      screen.getByText('Start a demo session from the index page'),
    ).toBeTruthy();
  });

  it('creates one demo post and shows its comment section', async () => {
    const user = await makeUser('Ada');
    signIn(user);
    render(<App />);

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Demo post' }),
    ).toBeTruthy();
    expect(await screen.findByLabelText('Write a reply...')).toBeTruthy();
    expect(await listPosts()).toHaveLength(1);
  });
});
