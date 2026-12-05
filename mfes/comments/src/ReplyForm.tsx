import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { addComment } from '@funglr/shared';

export interface ReplyFormProps {
  postId: string;
  viewerId: string;
}

// The reply box (a11y-names: label `Write a reply...`, button `Submit`).
// An empty or blank reply is blocked and never reaches the repository.
export default function ReplyForm({ postId, viewerId }: ReplyFormProps) {
  const [body, setBody] = useState('');
  const [failed, setFailed] = useState(false);
  const submitting = useRef(false);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting.current) {
      return;
    }
    const text = body.trim();
    if (text === '') {
      return;
    }
    submitting.current = true;
    setFailed(false);
    setBody('');
    addComment(postId, viewerId, text).then(
      () => {
        submitting.current = false;
      },
      () => {
        submitting.current = false;
        // Put the text back only if the box is still empty.
        setBody(current => (current === '' ? text : current));
        setFailed(true);
      },
    );
  };

  return (
    <form aria-label="Reply" onSubmit={onSubmit}>
      <label>
        Write a reply...
        <input
          type="text"
          value={body}
          onChange={event => setBody(event.target.value)}
        />
      </label>
      <button type="submit">Submit</button>
      {failed ? <p role="alert">That action could not be completed</p> : null}
    </form>
  );
}
