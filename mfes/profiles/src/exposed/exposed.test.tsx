import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Profile from './Profile';
import People from './People';
import FollowButton from './FollowButton';

describe('mfe_profiles exposed modules', () => {
  it('renders mfe_profiles/Profile', () => {
    const { container } = render(<Profile />);
    expect(
      container.querySelector('[data-remote="mfe_profiles/Profile"]'),
    ).not.toBeNull();
  });

  it('renders mfe_profiles/People', () => {
    const { container } = render(<People />);
    expect(
      container.querySelector('[data-remote="mfe_profiles/People"]'),
    ).not.toBeNull();
  });

  it('renders mfe_profiles/FollowButton', () => {
    const { container } = render(<FollowButton userId="p1" />);
    expect(
      container.querySelector('[data-remote="mfe_profiles/FollowButton"]'),
    ).not.toBeNull();
  });
});
