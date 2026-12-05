import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from '@modern-js/runtime/router';
import { describe, expect, it, vi } from 'vitest';

import App from './App';
import { makeTextPost, makeUser, signIn } from './testData';

// The comments remote is mocked at the boundary module.
vi.mock('./CommentsRemote', async () => {
  const { createElement } = await import('react');
  return {
    default: (props: { postId: string; expanded?: boolean }) =>
      createElement('div', {
        'data-testid': 'comments-remote',
        'data-expanded': String(Boolean(props.expanded)),
      }),
  };
});

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/post/:postId" element={<App />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('post App', () => {
  it('serves /post/:postId with one expanded card', async () => {
    const author = await makeUser('Ada');
    const post = await makeTextPost(author);
    signIn(author);
    renderAt(`/post/${post.id}`);
    expect(await screen.findAllByRole('article')).toHaveLength(1);
    expect(
      screen.getByRole('heading', { level: 2, name: 'Hello title' }),
    ).toBeTruthy();
    expect(
      screen.getByTestId('comments-remote').getAttribute('data-expanded'),
    ).toBe('true');
    expect(
      screen.queryByRole('button', { name: 'More comments' }),
    ).toBeNull();
  });

  it('shows Post not found in place for an unknown id, without echoing it', async () => {
    const author = await makeUser('Ada');
    signIn(author);
    const { container } = renderAt(`/post/${encodeURIComponent('<b>nope</b>')}`);
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe('Post not found');
    expect(container.innerHTML).not.toContain('nope');
    expect(screen.queryByRole('article')).toBeNull();
  });

  it('asks for a demo session when none is set', async () => {
    renderAt('/post/p1');
    expect(
      await screen.findByText('Start a demo session from the index page'),
    ).toBeTruthy();
  });
});
