import { describe, expect, it } from 'vitest';
import { MAX_FILE_BYTES } from '@funglr/shared';
import {
  MIME_MESSAGE,
  SIZE_MESSAGE,
  fileProblem,
  isComplete,
} from './validation';

const png = { type: 'image/png', size: 10 };

describe('fileProblem', () => {
  it('accepts a file at exactly MAX_FILE_BYTES', () => {
    expect(fileProblem('image', { ...png, size: MAX_FILE_BYTES })).toBeNull();
  });
  it('refuses a file one byte over MAX_FILE_BYTES', () => {
    expect(fileProblem('image', { ...png, size: MAX_FILE_BYTES + 1 })).toBe(
      SIZE_MESSAGE,
    );
  });
  it('refuses a mime outside the contract list', () => {
    expect(fileProblem('image', { type: 'image/webp', size: 1 })).toBe(
      MIME_MESSAGE,
    );
    expect(fileProblem('audio', png)).toBe(MIME_MESSAGE);
    expect(fileProblem('audio', { type: 'audio/ogg', size: 1 })).toBeNull();
  });
});

describe('isComplete', () => {
  const base = { title: 'T', subject: 'S', body: '', file: null };
  it('text needs title, subject and body', () => {
    expect(isComplete('text', { ...base, body: 'B' })).toBe(true);
    expect(isComplete('text', base)).toBe(false);
    expect(isComplete('text', { ...base, body: 'B', title: '  ' })).toBe(false);
  });
  it('image needs a valid file', () => {
    const file = new File(['x'], 'a.png', { type: 'image/png' });
    expect(isComplete('image', { ...base, file })).toBe(true);
    expect(isComplete('image', base)).toBe(false);
  });
});
