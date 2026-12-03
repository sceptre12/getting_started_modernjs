import { useNavigate } from '@modern-js/runtime/router';

export default function ComposeBar() {
  const navigate = useNavigate();
  return (
    <section data-remote="mfe_compose/ComposeBar">
      <button type="button" onClick={() => navigate('/compose/text')}>
        Text
      </button>
      <button type="button" onClick={() => navigate('/compose/image')}>
        Image
      </button>
      <button type="button" onClick={() => navigate('/compose/audio')}>
        Audio
      </button>
    </section>
  );
}
