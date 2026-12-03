import { describe, expect, it } from 'vitest';
import { hashPassword, newSalt, sha256Hex } from '../src';

describe('hash', () => {
  it('computes SHA-256 known answers', async () => {
    expect(await sha256Hex('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
    expect(await sha256Hex('')).toBe(
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    );
  });

  it('hashes salt + ":" + password, never returning the password', async () => {
    const salt = newSalt();
    expect(salt).toMatch(/^[0-9a-f]{32}$/);
    expect(newSalt()).not.toBe(salt);
    const hash = await hashPassword(salt, 'secret-pw');
    expect(hash).toBe(await sha256Hex(`${salt}:secret-pw`));
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toContain('secret-pw');
  });
});
