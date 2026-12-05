import { describe, expect, it } from 'vitest';
import { hashPassword, sha256Fallback } from './hash';

const ABC = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
const EMPTY = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';

describe('password hash (DM-5)', () => {
  it('matches known SHA-256 vectors in the fallback', () => {
    expect(sha256Fallback('abc')).toBe(ABC);
    expect(sha256Fallback('')).toBe(EMPTY);
  });

  it('returns lower-case hex SHA-256 from hashPassword', async () => {
    expect(await hashPassword('abc')).toBe(ABC);
    expect(await hashPassword('')).toBe(EMPTY);
  });
});
