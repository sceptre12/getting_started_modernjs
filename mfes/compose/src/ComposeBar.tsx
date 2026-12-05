import { useNavigate } from '@modern-js/runtime/router';
import type { PostKind } from '@funglr/shared';

import { COMPOSE_PATHS } from './paths';

const BUTTONS: { kind: PostKind; label: string }[] = [
  { kind: 'text', label: 'Text' },
  { kind: 'image', label: 'Image' },
  { kind: 'audio', label: 'Audio' },
];

// AN-3: three buttons in a region named Compose, each opening its path.
export default function ComposeBar() {
  const navigate = useNavigate();
  return (
    <section aria-label="Compose">
      {BUTTONS.map(item => (
        <button
          key={item.kind}
          type="button"
          onClick={() => navigate(COMPOSE_PATHS[item.kind])}
        >
          {item.label}
        </button>
      ))}
    </section>
  );
}
