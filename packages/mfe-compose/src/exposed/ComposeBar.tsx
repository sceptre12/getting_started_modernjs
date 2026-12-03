import { useNavigate } from '@modern-js/runtime/router';
import type { PostKind } from '@funglr/contract';

const BUTTONS: { label: string; kind: PostKind }[] = [
  { label: 'Text', kind: 'text' },
  { label: 'Image', kind: 'image' },
  { label: 'Audio', kind: 'audio' },
];

/** The dashboard's compose bar: Text, Image, Audio, each opens its /compose/<kind> route (15). */
export default function ComposeBar() {
  const navigate = useNavigate();
  return (
    <div role="group" aria-label="Compose a post">
      {BUTTONS.map(({ label, kind }) => (
        <button
          key={kind}
          type="button"
          onClick={() => navigate(`/compose/${kind}`)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
