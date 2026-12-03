import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from '@modern-js/runtime/router';
import ComposeBar from '../src/exposed/ComposeBar';

afterEach(cleanup);

function Where() {
  return <p data-testid="where">{useLocation().pathname}</p>;
}

function setup() {
  render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <ComposeBar />
      <Where />
    </MemoryRouter>,
  );
}

describe('15 compose bar', () => {
  it('shows exactly the buttons Text, Image, Audio', () => {
    setup();
    const names = screen.getAllByRole('button').map(b => b.textContent);
    expect(names).toEqual(['Text', 'Image', 'Audio']);
  });

  it.each([
    ['Text', '/compose/text'],
    ['Image', '/compose/image'],
    ['Audio', '/compose/audio'],
  ])('%s opens %s', (name, path) => {
    setup();
    fireEvent.click(screen.getByRole('button', { name }));
    expect(screen.getByTestId('where').textContent).toBe(path);
  });
});
