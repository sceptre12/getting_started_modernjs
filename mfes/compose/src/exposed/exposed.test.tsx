import { render as rtlRender } from '@testing-library/react';
import { MemoryRouter } from '@modern-js/runtime/router';
import type { ReactElement } from 'react';
import { describe, expect, it } from 'vitest';
import ComposeText from './ComposeText';
import ComposeImage from './ComposeImage';
import ComposeAudio from './ComposeAudio';
import ComposeBar from './ComposeBar';

const render = (ui: ReactElement) =>
  rtlRender(<MemoryRouter>{ui}</MemoryRouter>);

describe('mfe_compose exposed modules', () => {
  it('renders mfe_compose/ComposeText', () => {
    const { container } = render(<ComposeText />);
    expect(
      container.querySelector('[data-remote="mfe_compose/ComposeText"]'),
    ).not.toBeNull();
  });

  it('renders mfe_compose/ComposeImage', () => {
    const { container } = render(<ComposeImage />);
    expect(
      container.querySelector('[data-remote="mfe_compose/ComposeImage"]'),
    ).not.toBeNull();
  });

  it('renders mfe_compose/ComposeAudio', () => {
    const { container } = render(<ComposeAudio />);
    expect(
      container.querySelector('[data-remote="mfe_compose/ComposeAudio"]'),
    ).not.toBeNull();
  });

  it('renders mfe_compose/ComposeBar', () => {
    const { container } = render(<ComposeBar />);
    expect(
      container.querySelector('[data-remote="mfe_compose/ComposeBar"]'),
    ).not.toBeNull();
  });
});
