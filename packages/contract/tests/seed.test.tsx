import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  DEMO_PASSWORD,
  DEMO_USER_ID,
  StandaloneBar,
  count,
  endSession,
  get,
  getSession,
  hashPassword,
  seedDemo,
} from '../src';

describe('seedDemo and StandaloneBar', () => {
  it('seeds once, with hashed demo passwords', async () => {
    expect(await seedDemo()).toBe(true);
    expect(await seedDemo()).toBe(false);
    const ada = await get('users', DEMO_USER_ID);
    expect(ada?.passwordHash).toBe(
      await hashPassword(ada?.salt ?? '', DEMO_PASSWORD),
    );
    expect(JSON.stringify(ada)).not.toContain(DEMO_PASSWORD);
    expect(await count('users')).toBe(3);
    expect(await count('posts')).toBeGreaterThanOrEqual(3);
    expect(await count('files')).toBe(2);
  });

  it('signs in as the demo user from the bar', async () => {
    render(<StandaloneBar />);
    expect(screen.getByText('Not signed in')).toBeTruthy();
    screen.getByRole('button', { name: 'Sign in as demo user' }).click();
    await screen.findByText('Signed in as Ada Lovelace');
    expect(getSession()?.userId).toBe(DEMO_USER_ID);
    endSession();
  });
});
