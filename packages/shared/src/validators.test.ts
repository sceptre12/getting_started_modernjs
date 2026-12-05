import { describe, expect, it } from 'vitest';
import { isValidEmail, validateFile } from './index';

const LIMIT = 1048576;
const file = (name: string, size: number, type: string) => ({
  name,
  size,
  type,
});

describe('isValidEmail (DM-4)', () => {
  it('accepts a normal address and refuses malformed ones', () => {
    expect(isValidEmail('a@b.co')).toBe(true);
    ['', 'a', 'a@b', 'a b@c.d', '@b.c', 'a@.c'].forEach(value =>
      expect(isValidEmail(value)).toBe(false),
    );
  });
});

describe('validateFile (DM-6, ST-13)', () => {
  it('accepts exactly 1048576 bytes and refuses one byte more', () => {
    expect(validateFile(file('a.png', LIMIT, 'image/png'), 'image')).toEqual({
      ok: true,
      mimeType: 'image/png',
    });
    expect(
      validateFile(file('a.png', LIMIT + 1, 'image/png'), 'image'),
    ).toEqual({
      ok: false,
      reason: 'too-large',
    });
  });

  it('accepts every listed type for its kind and refuses the other kind', () => {
    ['image/png', 'image/jpeg', 'image/gif'].forEach(type =>
      expect(validateFile(file('x', 10, type), 'image')).toEqual({
        ok: true,
        mimeType: type,
      }),
    );
    ['audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/ogg'].forEach(type =>
      expect(validateFile(file('x', 10, type), 'audio')).toEqual({
        ok: true,
        mimeType: type,
      }),
    );
    expect(validateFile(file('x', 10, 'audio/mpeg'), 'image')).toEqual({
      ok: false,
      reason: 'bad-type',
    });
    expect(validateFile(file('x', 10, 'image/png'), 'audio')).toEqual({
      ok: false,
      reason: 'bad-type',
    });
    expect(validateFile(file('x', 10, 'image/webp'), 'image')).toEqual({
      ok: false,
      reason: 'bad-type',
    });
  });

  // Carried row S3-2: the browser may report an empty type for .ogg and .wav.
  it('maps an empty reported type by extension and stores the listed type', () => {
    expect(validateFile(file('song.ogg', 10, ''), 'audio')).toEqual({
      ok: true,
      mimeType: 'audio/ogg',
    });
    expect(validateFile(file('clip.WAV', 10, ''), 'audio')).toEqual({
      ok: true,
      mimeType: 'audio/wav',
    });
    expect(validateFile(file('pic.jpg', 10, ''), 'image')).toEqual({
      ok: true,
      mimeType: 'image/jpeg',
    });
  });

  it('refuses an empty type the extension does not map or maps to the other kind', () => {
    const bad = { ok: false, reason: 'bad-type' };
    expect(validateFile(file('notes.txt', 10, ''), 'audio')).toEqual(bad);
    expect(validateFile(file('noextension', 10, ''), 'audio')).toEqual(bad);
    expect(validateFile(file('song.ogg', 10, ''), 'image')).toEqual(bad);
  });

  it('does not let the extension override a non-empty, unlisted type', () => {
    expect(
      validateFile(file('song.ogg', 10, 'application/pdf'), 'audio'),
    ).toEqual({
      ok: false,
      reason: 'bad-type',
    });
  });

  it('keeps the listed type for an empty-type file when it is also too large', () => {
    expect(validateFile(file('song.ogg', LIMIT + 1, ''), 'audio')).toEqual({
      ok: false,
      reason: 'too-large',
    });
  });
});
