import { afterEach, describe, expect, it } from 'vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { MemoryRouter, Route, Routes } from '@modern-js/runtime/router';
import {
  endSession,
  put,
  startSession,
  type Post,
  type TimelineItem,
  type User,
} from '@funglr/contract';
import PostCard from '../src/exposed/PostCard';
import PostList from '../src/exposed/PostList';
import PostPage from '../src/exposed/PostPage';
import { deletePost, toggleLike } from '../src/lib/post-actions';

afterEach(() => {
  cleanup();
  endSession();
});

function user(id: string, firstName: string, lastName: string): User {
  return {
    id,
    firstName,
    lastName,
    email: `${id}@t.funglr`,
    salt: 's',
    passwordHash: 'h',
    createdAt: 1,
  };
}

const author = user('pc-author', 'Ada', 'Lovelace');
const other = user('pc-other', 'Ben', 'Okafor');

function makePost(id: string): Post {
  return {
    id,
    authorId: author.id,
    kind: 'text',
    title: `Title ${id}`,
    subject: `Subject ${id}`,
    body: `Body ${id}`,
    createdAt: 5,
  };
}

async function seed(id: string) {
  await put('users', author);
  await put('users', other);
  const post = makePost(id);
  await put('posts', post);
  return post;
}

function renderCard(item: TimelineItem, expanded = false) {
  return render(
    <MemoryRouter>
      <PostCard item={item} expanded={expanded} />
    </MemoryRouter>,
  );
}

describe('21 post card content', () => {
  it('shows title (heading linking to /post/:id), subject, source, body and notes', async () => {
    const post = await seed('pc-1');
    startSession(other.id);
    renderCard({ post, at: post.createdAt });
    const article = await screen.findByRole('article');
    const heading = within(article).getByRole('heading', {
      name: 'Title pc-1',
    });
    expect(within(heading).getByRole('link').getAttribute('href')).toBe(
      '/post/pc-1',
    );
    expect(within(article).getByText('Source Ada Lovelace')).toBeTruthy();
    expect(within(article).getByText('Subject pc-1')).toBeTruthy();
    expect(within(article).getByText('Body pc-1')).toBeTruthy();
    expect(within(article).getByText('0 notes')).toBeTruthy();
  });

  it('shows an audio element with controls and an img for image posts', async () => {
    startSession(other.id);
    await put('users', author);
    window.URL.createObjectURL = () => 'blob:test';
    window.URL.revokeObjectURL = () => undefined;
    const audio: Post = {
      ...makePost('pc-audio'),
      kind: 'audio',
      fileId: 'f-a',
    };
    const image: Post = {
      ...makePost('pc-image'),
      kind: 'image',
      fileId: 'f-i',
    };
    for (const [p, mime] of [
      [audio, 'audio/wav'],
      [image, 'image/png'],
    ] as const) {
      await put('posts', p);
      await put('files', {
        id: p.fileId as string,
        postId: p.id,
        name: 'f',
        mime,
        size: 1,
        data: new ArrayBuffer(1),
      });
    }
    const { container } = render(
      <MemoryRouter>
        <PostList
          items={[
            { post: audio, at: 1 },
            { post: image, at: 2 },
          ]}
        />
      </MemoryRouter>,
    );
    await waitFor(() =>
      expect(container.querySelector('audio[controls]')).not.toBeNull(),
    );
    await waitFor(() => expect(container.querySelector('img')).not.toBeNull());
  });
});

describe('27 like and 28 reblog buttons', () => {
  it('are toggle buttons with aria-pressed that follow the stored state', async () => {
    const post = await seed('pc-2');
    startSession(other.id);
    renderCard({ post, at: 1 });
    const like = await screen.findByRole('button', { name: 'Like' });
    const reblog = screen.getByRole('button', { name: 'Reblog' });
    expect(like.getAttribute('aria-pressed')).toBe('false');
    expect(reblog.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(like);
    await waitFor(() => expect(like.getAttribute('aria-pressed')).toBe('true'));
    fireEvent.click(reblog);
    await waitFor(() =>
      expect(reblog.getAttribute('aria-pressed')).toBe('true'),
    );
    fireEvent.click(like);
    await waitFor(() =>
      expect(like.getAttribute('aria-pressed')).toBe('false'),
    );
  });

  it('offers no Reblog and a Delete post button on the author own post', async () => {
    const post = await seed('pc-3');
    startSession(author.id);
    renderCard({ post, at: 1 });
    await screen.findByRole('button', { name: 'Like' });
    expect(screen.queryByRole('button', { name: 'Reblog' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Delete post' })).toBeTruthy();
  });

  it('shows no Delete post to other users', async () => {
    const post = await seed('pc-4');
    startSession(other.id);
    renderCard({ post, at: 1 });
    await screen.findByRole('button', { name: 'Like' });
    expect(screen.queryByRole('button', { name: 'Delete post' })).toBeNull();
  });
});

describe('29 notes update at once', () => {
  it('counts likes and reblogs and updates without a reload', async () => {
    const post = await seed('pc-5');
    startSession(other.id);
    renderCard({ post, at: 1 });
    await screen.findByText('0 notes');
    fireEvent.click(screen.getByRole('button', { name: 'Like' }));
    await screen.findByText('1 notes');
    fireEvent.click(screen.getByRole('button', { name: 'Reblog' }));
    await screen.findByText('2 notes');
    await toggleLike(post.id, 'third-user');
    await screen.findByText('3 notes');
    fireEvent.click(screen.getByRole('button', { name: 'Like' }));
    await screen.findByText('2 notes');
  });
});

describe('28 reblog marking', () => {
  it('shows "Reblogged by <name>" and keeps the original author credit', async () => {
    const post = await seed('pc-6');
    startSession(author.id);
    renderCard({ post, rebloggedBy: other, at: 9 });
    await screen.findByText('Reblogged by Ben Okafor');
    expect(screen.getByText('Source Ada Lovelace')).toBeTruthy();
  });
});

describe('PostList', () => {
  it('renders one card per item, the same post twice as post and reblog', async () => {
    const post = await seed('pc-7');
    startSession(author.id);
    render(
      <MemoryRouter>
        <PostList
          items={[
            { post, rebloggedBy: other, at: 3 },
            { post, at: 2 },
          ]}
        />
      </MemoryRouter>,
    );
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(2));
  });

  it('shows the empty text when there are no items', () => {
    render(
      <MemoryRouter>
        <PostList items={[]} emptyText="nothing here" />
      </MemoryRouter>,
    );
    expect(screen.getByText('nothing here')).toBeTruthy();
  });
});

describe('22 delete from the card and 34 post page', () => {
  function renderPage(id: string) {
    return render(
      <MemoryRouter initialEntries={[`/post/${id}`]}>
        <Routes>
          <Route path="/post/:postId" element={<PostPage />} />
        </Routes>
      </MemoryRouter>,
    );
  }

  it('shows the post, then "Post not found" once the author deletes it', async () => {
    await seed('pc-8');
    startSession(author.id);
    renderPage('pc-8');
    await screen.findByRole('heading', { name: 'Title pc-8' });
    fireEvent.click(screen.getByRole('button', { name: 'Delete post' }));
    await screen.findByText('Post not found');
  });

  it('shows "Post not found" for an unknown id', async () => {
    startSession(author.id);
    renderPage('no-such-post');
    await screen.findByText('Post not found');
  });

  it('asks for sign in when there is no session', async () => {
    await seed('pc-9');
    endSession();
    renderPage('pc-9');
    await screen.findByText('Sign in required');
    await deletePost('pc-9', author.id);
  });
});
