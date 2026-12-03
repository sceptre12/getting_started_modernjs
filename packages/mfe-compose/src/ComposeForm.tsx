import { useId, useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate } from '@modern-js/runtime/router';
import { useSession, type PostKind } from '@funglr/contract';
import { ACCEPT_ATTRIBUTE, fileProblem, isValid, KIND_RULES } from './rules';
import { savePost } from './save';

const HEADINGS: Record<PostKind, string> = {
  text: 'New text post',
  image: 'New image post',
  audio: 'New audio post',
};
const FILE_LABELS = { image: 'Image file', audio: 'Audio file' } as const;
const SAVE_FAILED = 'Could not save the post. Try again.';

export function ComposeForm({ kind }: { kind: PostKind }) {
  const session = useSession();
  const navigate = useNavigate();
  const ids = useId();
  const rules = KIND_RULES[kind];
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!session) {
    return (
      <section>
        <h1>{HEADINGS[kind]}</h1>
        <p>Sign in required</p>
      </section>
    );
  }

  const valid = isValid(kind, { title, subject, body, file });

  const onFile = (event: ChangeEvent<HTMLInputElement>) => {
    const chosen = event.target.files?.[0] ?? null;
    if (rules.file === null || chosen === null) {
      setFile(null);
      setProblem(null);
      return;
    }
    const refused = fileProblem(rules.file, chosen);
    setProblem(refused);
    setFile(refused ? null : chosen);
    if (refused) {
      // Forget the refused file so choosing it again fires a change.
      event.target.value = '';
    }
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!valid || saving) {
      return;
    }
    setSaving(true);
    try {
      await savePost({
        authorId: session.userId,
        kind,
        title,
        subject,
        body,
        file,
      });
    } catch {
      setProblem(SAVE_FAILED);
      setSaving(false);
      return;
    }
    navigate('/dashboard');
  };

  const fileKind = rules.file;
  return (
    <section>
      <h1>{HEADINGS[kind]}</h1>
      <form onSubmit={onSubmit} noValidate>
        <p>
          <label htmlFor={`${ids}-title`}>Title</label>{' '}
          <input
            id={`${ids}-title`}
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
          />
        </p>
        <p>
          <label htmlFor={`${ids}-subject`}>Subject</label>{' '}
          <input
            id={`${ids}-subject`}
            type="text"
            value={subject}
            onChange={e => setSubject(e.target.value)}
          />
        </p>
        {rules.body !== 'none' ? (
          <p>
            <label htmlFor={`${ids}-body`}>Body</label>{' '}
            <textarea
              id={`${ids}-body`}
              value={body}
              onChange={e => setBody(e.target.value)}
              aria-describedby={
                rules.body === 'optional' ? `${ids}-body-hint` : undefined
              }
            />
            {rules.body === 'optional' ? (
              <small id={`${ids}-body-hint`}> Optional</small>
            ) : null}
          </p>
        ) : null}
        {fileKind ? (
          <p>
            <label htmlFor={`${ids}-file`}>{FILE_LABELS[fileKind]}</label>{' '}
            <input
              id={`${ids}-file`}
              type="file"
              accept={ACCEPT_ATTRIBUTE[fileKind]}
              onChange={onFile}
              aria-describedby={problem ? `${ids}-problem` : undefined}
            />
          </p>
        ) : null}
        {problem ? (
          <p id={`${ids}-problem`} role="alert">
            {problem}
          </p>
        ) : null}
        <p>
          <button type="submit" disabled={!valid || saving}>
            Submit
          </button>{' '}
          <button type="button" onClick={() => navigate('/dashboard')}>
            Cancel
          </button>
        </p>
      </form>
    </section>
  );
}
