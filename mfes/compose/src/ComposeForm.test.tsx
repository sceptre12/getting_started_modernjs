import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { MemoryRouter, Route, Routes } from '@modern-js/runtime/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createPost, getSessionUserId } from '@funglr/shared';
import ComposeText from './exposed/ComposeText';
import ComposeImage from './exposed/ComposeImage';
import ComposeAudio from './exposed/ComposeAudio';

vi.mock('@funglr/shared', async importOriginal => ({
  ...(await importOriginal<typeof import('@funglr/shared')>()),
  createPost: vi.fn(async () => ({})),
  getSessionUserId: vi.fn(() => 'u1'),
}));

function mount(element: JSX.Element) {
  return render(
    <MemoryRouter initialEntries={['/compose']}>
      <Routes>
        <Route path="/compose" element={element} />
        <Route path="/dashboard" element={<p>dashboard page</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

function submitButton() {
  return screen.getByRole<HTMLButtonElement>('button', { name: 'Submit' });
}

function type(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('ComposeForm text', () => {
  it('keeps Submit disabled until Title, Subject and Body are filled', () => {
    mount(<ComposeText />);
    const submit = submitButton();
    expect(submit.disabled).toBe(true);
    type('Title', 'T');
    type('Subject', 'S');
    expect(submit.disabled).toBe(true);
    type('Body', 'B');
    expect(submit.disabled).toBe(false);
  });

  it('saves through createPost and goes to the dashboard', async () => {
    mount(<ComposeText />);
    type('Title', 'T');
    type('Subject', 'S');
    type('Body', 'B');
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await screen.findByText('dashboard page');
    expect(createPost).toHaveBeenCalledTimes(1);
    expect(createPost).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'text',
        authorId: 'u1',
        title: 'T',
        subject: 'S',
        body: 'B',
      }),
    );
  });

  it('trims Title and Subject before saving', async () => {
    mount(<ComposeText />);
    type('Title', '  T  ');
    type('Subject', ' S ');
    type('Body', 'B');
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await screen.findByText('dashboard page');
    expect(createPost).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'T', subject: 'S' }),
    );
  });

  it('shows an alert when createPost rejects, and clears it on the next submit', async () => {
    vi.mocked(createPost).mockRejectedValueOnce(new Error('boom'));
    mount(<ComposeText />);
    type('Title', 'T');
    type('Subject', 'S');
    type('Body', 'B');
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe('The post could not be saved');
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await screen.findByText('dashboard page');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('refuses to post without a session user', async () => {
    vi.mocked(getSessionUserId).mockReturnValueOnce(null as never);
    mount(<ComposeText />);
    type('Title', 'T');
    type('Subject', 'S');
    type('Body', 'B');
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe('You must be logged in to post');
    expect(createPost).not.toHaveBeenCalled();
  });

  it('Cancel saves nothing', () => {
    mount(<ComposeText />);
    type('Title', 'T');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByText('dashboard page')).not.toBeNull();
    expect(createPost).not.toHaveBeenCalled();
  });
});

describe('ComposeForm image', () => {
  it('refuses an oversize file with an alert and keeps Submit disabled', async () => {
    mount(<ComposeImage />);
    type('Title', 'T');
    type('Subject', 'S');
    const big = new File([new Uint8Array(1048577)], 'big.png', {
      type: 'image/png',
    });
    fireEvent.change(screen.getByLabelText('Image file'), {
      target: { files: [big] },
    });
    await waitFor(() => expect(screen.getByRole('alert')).not.toBeNull());
    expect(submitButton().disabled).toBe(true);
  });

  it('accepts a png and enables Submit', () => {
    mount(<ComposeImage />);
    type('Title', 'T');
    type('Subject', 'S');
    const ok = new File(['x'], 'a.png', { type: 'image/png' });
    fireEvent.change(screen.getByLabelText('Image file'), {
      target: { files: [ok] },
    });
    expect(submitButton().disabled).toBe(false);
  });
});

describe('ComposeForm image and audio payloads', () => {
  it('sends the image file metadata and an empty body', async () => {
    mount(<ComposeImage />);
    type('Title', 'T');
    type('Subject', 'S');
    const ok = new File(['x'], 'a.png', { type: 'image/png' });
    fireEvent.change(screen.getByLabelText('Image file'), {
      target: { files: [ok] },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await screen.findByText('dashboard page');
    expect(createPost).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'image',
        authorId: 'u1',
        title: 'T',
        subject: 'S',
        body: '',
        file: { name: 'a.png', mime: 'image/png', size: 1, blob: ok },
      }),
    );
  });
});

describe('ComposeForm audio', () => {
  it('has an optional Body: Submit enables without it and the body is sent when given', async () => {
    mount(<ComposeAudio />);
    type('Title', 'T');
    type('Subject', 'S');
    const clip = new File(['x'], 'c.mp3', { type: 'audio/mpeg' });
    fireEvent.change(screen.getByLabelText('Audio file'), {
      target: { files: [clip] },
    });
    expect(submitButton().disabled).toBe(false);
    type('Body', 'notes');
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await screen.findByText('dashboard page');
    expect(createPost).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'audio',
        body: 'notes',
        file: { name: 'c.mp3', mime: 'audio/mpeg', size: 1, blob: clip },
      }),
    );
  });
});
