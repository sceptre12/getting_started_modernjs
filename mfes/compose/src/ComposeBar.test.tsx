import { render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import ComposeBar from './ComposeBar';

const navigate = vi.hoisted(() => vi.fn());

vi.mock('@modern-js/runtime/router', () => ({
  useNavigate: () => navigate,
  useLocation: () => ({ pathname: '/' }),
}));

describe('ComposeBar', () => {
  beforeEach(() => {
    navigate.mockReset();
  });

  it('renders Text, Image and Audio buttons in a region named Compose', () => {
    render(<ComposeBar />);
    const region = screen.getByRole('region', { name: 'Compose' });
    expect(within(region).getAllByRole('button')).toHaveLength(3);
    for (const name of ['Text', 'Image', 'Audio']) {
      expect(within(region).getByRole('button', { name })).toBeTruthy();
    }
  });

  it.each([
    ['Text', '/compose/text'],
    ['Image', '/compose/image'],
    ['Audio', '/compose/audio'],
  ])('%s navigates to %s', async (name, path) => {
    render(<ComposeBar />);
    await userEvent.click(screen.getByRole('button', { name }));
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith(path);
  });
});
