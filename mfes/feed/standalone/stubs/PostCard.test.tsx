import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import PostCard from './PostCard';

vi.mock('@funglr/shared', async importOriginal => {
  const actual = await importOriginal<typeof import('@funglr/shared')>();
  return {
    ...actual,
    getSessionUserId: () => 'u1',
    isLiked: () => Promise.resolve(false),
    toggleLike: () => Promise.resolve(true),
    getPost: (id: string) =>
      Promise.resolve(
        id === 'p1' ? { id: 'p1', title: 'Hello <b>world</b>' } : undefined,
      ),
    getUser: (id: string) =>
      Promise.resolve(
        id === 'u2'
          ? { id: 'u2', firstName: 'Finn', lastName: 'Fungi' }
          : undefined,
      ),
  };
});

describe('stub PostCard', () => {
  it('shows the post title as text and no reblog line without rebloggedBy', async () => {
    const { container } = render(<PostCard postId="p1" />);
    const heading = await screen.findByRole('heading', {
      name: 'Hello <b>world</b>',
    });
    expect(heading.querySelector('b')).toBeNull();
    expect(container.textContent).not.toContain('Reblogged by');
    expect(screen.getByRole('button', { name: 'Like' })).toHaveProperty(
      'ariaPressed',
      'false',
    );
  });

  it('shows "Reblogged by <First> <Last>" when rebloggedBy is a user id', async () => {
    const { container } = render(<PostCard postId="p1" rebloggedBy="u2" />);
    expect(await screen.findByText('Reblogged by Finn Fungi')).toBeTruthy();
    const article = container.querySelector('article');
    expect(article?.getAttribute('data-rebloggedby')).toBe('u2');
    expect(article?.getAttribute('data-postid')).toBe('p1');
  });
});
