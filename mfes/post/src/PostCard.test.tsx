import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import PostCard from './PostCard';

describe('post PostCard stub', () => {
  it('renders the PostCard stub', () => {
    render(<PostCard postId="p1" />);
    expect(screen.getByLabelText('PostCard stub')).toBeTruthy();
  });
});
