import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import Comments from './Comments';

describe('comments Comments stub', () => {
  it('renders the Comments stub', () => {
    render(<Comments postId="p1" />);
    expect(screen.getByLabelText('Comments stub')).toBeTruthy();
  });
});
