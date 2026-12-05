import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { addComment } from '@funglr/shared';

import ReplyForm from './ReplyForm';

vi.mock('@funglr/shared', () => ({ addComment: vi.fn() }));

const mockedAdd = vi.mocked(addComment);

describe('ReplyForm', () => {
  it('posts once when submitted twice while the first is in flight', async () => {
    let resolveAdd: () => void = () => undefined;
    mockedAdd.mockReset();
    mockedAdd.mockReturnValue(
      new Promise(resolve => {
        resolveAdd = () =>
          resolve({} as Awaited<ReturnType<typeof addComment>>);
      }),
    );
    render(<ReplyForm postId="p1" viewerId="u1" />);

    const box = screen.getByLabelText<HTMLInputElement>('Write a reply...');
    await userEvent.type(box, 'hello');
    const submit = screen.getByRole('button', { name: 'Submit' });
    await userEvent.click(submit);
    expect(box.value).toBe('');
    await userEvent.type(box, 'again');
    await userEvent.click(submit);

    expect(mockedAdd).toHaveBeenCalledTimes(1);
    expect(mockedAdd).toHaveBeenCalledWith('p1', 'u1', 'hello');
    resolveAdd();
    await waitFor(() => expect(submit).toBeTruthy());
    expect(box.value).toBe('again');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('restores the text and shows the alert when the add fails', async () => {
    mockedAdd.mockReset();
    mockedAdd.mockRejectedValue(new Error('nope'));
    render(<ReplyForm postId="p1" viewerId="u1" />);

    const box = screen.getByLabelText<HTMLInputElement>('Write a reply...');
    await userEvent.type(box, 'hello');
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));

    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByText('That action could not be completed')).toBeTruthy();
    expect(box.value).toBe('hello');
  });
});
