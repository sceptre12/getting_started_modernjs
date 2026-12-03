import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from '@modern-js/runtime/router';
import { afterEach, describe, expect, it } from 'vitest';
import ComposeBar from './ComposeBar';

afterEach(cleanup);

describe('ComposeBar', () => {
  it.each([
    ['Text', '/compose/text'],
    ['Image', '/compose/image'],
    ['Audio', '/compose/audio'],
  ])('button %s opens %s', (name, path) => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route path="/dashboard" element={<ComposeBar />} />
          <Route path={path} element={<p>at {path}</p>} />
        </Routes>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole('button', { name }));
    expect(screen.getByText(`at ${path}`)).not.toBeNull();
  });
});
