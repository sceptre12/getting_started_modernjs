import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate } from '@modern-js/runtime/router';
import {
  FileValidationError,
  createPost,
  getSessionUserId,
  type PostKind,
} from '@funglr/shared';
import { fileProblem, isComplete } from './validation';

const FILE_LABEL: Record<PostKind, string> = {
  text: '',
  image: 'Image file',
  audio: 'Audio file',
};
const FILE_ACCEPT: Record<PostKind, string> = {
  text: '',
  image: 'image/png,image/jpeg,image/gif',
  audio: 'audio/mpeg,audio/wav,audio/ogg',
};

export function ComposeForm({ kind }: { kind: PostKind }) {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onFile = (event: ChangeEvent<HTMLInputElement>) => {
    setSubmitError(null);
    const picked = event.target.files?.[0] ?? null;
    const problem = picked ? fileProblem(kind, picked) : null;
    setFileError(problem);
    setFile(problem ? null : picked);
  };

  const valid = isComplete(kind, { title, subject, body, file });

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const authorId = getSessionUserId();
    if (!valid || busy) {
      return;
    }
    setSubmitError(null);
    if (!authorId) {
      setSubmitError('You must be logged in to post');
      return;
    }
    setBusy(true);
    try {
      await createPost({
        kind,
        authorId,
        title: title.trim(),
        subject: subject.trim(),
        body: kind === 'image' ? '' : body,
        ...(file
          ? {
              file: {
                name: file.name,
                mime: file.type,
                size: file.size,
                blob: file,
              },
            }
          : {}),
      });
      navigate('/dashboard');
    } catch (error) {
      setBusy(false);
      setSubmitError(
        error instanceof FileValidationError
          ? error.message
          : 'The post could not be saved',
      );
    }
  };

  const alertText = fileError ?? submitError;

  return (
    <form onSubmit={onSubmit} noValidate>
      <div>
        <label htmlFor={`compose-${kind}-title`}>Title</label>
        <input
          id={`compose-${kind}-title`}
          value={title}
          onChange={e => setTitle(e.target.value)}
        />
      </div>
      <div>
        <label htmlFor={`compose-${kind}-subject`}>Subject</label>
        <input
          id={`compose-${kind}-subject`}
          value={subject}
          onChange={e => setSubject(e.target.value)}
        />
      </div>
      {kind !== 'image' ? (
        <div>
          <label htmlFor={`compose-${kind}-body`}>Body</label>
          <textarea
            id={`compose-${kind}-body`}
            value={body}
            onChange={e => setBody(e.target.value)}
          />
        </div>
      ) : null}
      {kind !== 'text' ? (
        <div>
          <label htmlFor={`compose-${kind}-file`}>{FILE_LABEL[kind]}</label>
          <input
            id={`compose-${kind}-file`}
            type="file"
            accept={FILE_ACCEPT[kind]}
            onChange={onFile}
          />
        </div>
      ) : null}
      {alertText ? <p role="alert">{alertText}</p> : null}
      <button type="submit" disabled={!valid || busy}>
        Submit
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => navigate('/dashboard')}
      >
        Cancel
      </button>
    </form>
  );
}
