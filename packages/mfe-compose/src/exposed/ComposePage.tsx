import type { ComposePageProps } from '@funglr/contract';
import { Stub } from '../stub';

export default function ComposePage({ kind }: ComposePageProps) {
  return <Stub name="funglr_compose/ComposePage" detail={`kind=${kind}`} />;
}
