import type { ComposePageProps } from '@funglr/contract';
import { ComposeForm } from '../ComposeForm';

/** A compose form for one kind of post (16-20). `key` resets the form when the kind changes. */
export default function ComposePage({ kind }: ComposePageProps) {
  return <ComposeForm key={kind} kind={kind} />;
}
