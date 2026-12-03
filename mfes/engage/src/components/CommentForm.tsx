import { addComment } from '@funglr/shared';
import { useId, useState, type FormEvent } from 'react';

type CommentFormProps = { postId: string; userId: string | null };

/** The reply field (23): "Submit" never sends an empty reply. */
export function CommentForm({ postId, userId }: CommentFormProps) {
  const fieldId = useId();
  const [text, setText] = useState('');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const body = text.trim();
    if (body === '' || userId === null) {
      return;
    }
    setText('');
    try {
      await addComment(postId, userId, body);
    } catch {
      // A failed write gives the typed text back, unless the field was refilled meanwhile.
      setText(current => (current === '' ? body : current));
    }
  };

  return (
    <form onSubmit={submit}>
      <label htmlFor={fieldId}>Write a reply...</label>
      <input
        id={fieldId}
        type="text"
        value={text}
        onChange={event => setText(event.target.value)}
      />
      <button type="submit">Submit</button>
    </form>
  );
}
