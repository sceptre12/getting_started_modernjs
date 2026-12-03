import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import FollowButton from './FollowButton';

describe('mfe_profiles exposed props passthrough', () => {
  it('FollowButton passes userId', () => {
    const { container } = render(<FollowButton userId="u5" />);
    const el = container.querySelector(
      '[data-remote="mfe_profiles/FollowButton"]',
    );
    expect(el?.getAttribute('data-userid')).toBe('u5');
  });
});
