import { useNavigate } from '@modern-js/runtime/router';
import { createPost, useSession, validateFile } from '@funglr/shared';
import type { PostKind } from '@funglr/shared';
import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';

import { DASHBOARD_PATH } from './paths';

// AN-4 messages.
export const TOO_LARGE_MESSAGE = 'File is larger than 1 MB';
export const BAD_TYPE_MESSAGE = 'File type is not accepted';
export const NO_SESSION_MESSAGE = 'Start a demo session from the index page';
export const SAVE_FAILED_MESSAGE = 'The post could not be saved';

const FORM_NAMES: Record<PostKind, string> = {
  text: 'New text post',
  image: 'New image post',
  audio: 'New audio post',
};

function fileMessage(file: File, kind: 'image' | 'audio'): string | null {
  const checked = validateFile(file, kind);
  if (checked.ok) {
    return null;
  }
  return checked.reason === 'too-large' ? TOO_LARGE_MESSAGE : BAD_TYPE_MESSAGE;
}

export default function PostForm({ kind }: { kind: PostKind }) {
  const navigate = useNavigate();
  const session = useSession();
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!session) {
    return <p>{NO_SESSION_MESSAGE}</p>;
  }

  const fileKind = kind === 'text' ? null : kind;
  // DM-7: text needs a body, image and audio need a valid file.
  const complete =
    title.trim() !== '' &&
    subject.trim() !== '' &&
    (kind === 'text' ? body.trim() !== '' : file !== null && !fileError);

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0] ?? null;
    if (!picked || !fileKind) {
      setFile(null);
      setFileError(null);
      return;
    }
    setFile(picked);
    setFileError(fileMessage(picked, fileKind));
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!complete || busy) {
      return;
    }
    setBusy(true);
    setSaveError(null);
    try {
      await createPost({
        authorId: session.userId,
        kind,
        title,
        subject,
        body: body.trim() === '' ? undefined : body,
        file: file ?? undefined,
      });
    } catch {
      setSaveError(SAVE_FAILED_MESSAGE);
      setBusy(false);
      return;
    }
    navigate(DASHBOARD_PATH);
  };

  const fileLabel = kind === 'image' ? 'Image file' : 'Audio file';

  return (
    <form aria-label={FORM_NAMES[kind]} onSubmit={onSubmit} noValidate>
      <div>
        <label htmlFor={`${kind}-title`}>Title</label>
        <input
          id={`${kind}-title`}
          type="text"
          required
          value={title}
          onChange={event => setTitle(event.target.value)}
        />
      </div>
      <div>
        <label htmlFor={`${kind}-subject`}>Subject</label>
        <input
          id={`${kind}-subject`}
          type="text"
          required
          value={subject}
          onChange={event => setSubject(event.target.value)}
        />
      </div>
      {fileKind ? (
        <div>
          <label htmlFor={`${kind}-file`}>{fileLabel}</label>
          <input
            id={`${kind}-file`}
            type="file"
            required
            onChange={onFileChange}
          />
          {fileError ? <p role="alert">{fileError}</p> : null}
        </div>
      ) : null}
      <div>
        <label htmlFor={`${kind}-body`}>Body</label>
        <textarea
          id={`${kind}-body`}
          required={kind === 'text'}
          value={body}
          onChange={event => setBody(event.target.value)}
        />
      </div>
      {saveError ? <p role="alert">{saveError}</p> : null}
      <button type="submit" disabled={!complete || busy}>
        Submit
      </button>
      <button type="button" onClick={() => navigate(DASHBOARD_PATH)}>
        Cancel
      </button>
    </form>
  );
}
