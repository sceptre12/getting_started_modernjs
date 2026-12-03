import { describe, expect, it } from 'vitest';
import { newId, stamp } from '../src';

describe('ids', () => {
  it('stamp() is strictly increasing', () => {
    let prev = stamp();
    for (let i = 0; i < 10000; i++) {
      const next = stamp();
      expect(next).toBeGreaterThan(prev);
      prev = next;
    }
    expect(Math.abs(stamp() - Date.now())).toBeLessThan(5000);
  });

  it('newId() returns distinct UUIDs', () => {
    const a = newId();
    expect(a).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
    expect(newId()).not.toBe(a);
  });
});
