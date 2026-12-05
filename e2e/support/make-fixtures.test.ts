import { mkdtempSync, readdirSync, readFileSync, statSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { describe, expect, it } from 'vitest';

import { fixturePath, LIMIT_BYTES } from './files';
import { buildFixtures, writeFixtures } from './make-fixtures.mjs';

describe('e2e fixture files', () => {
  it('has the exact boundary pair for image and audio (DM-6)', () => {
    expect(LIMIT_BYTES).toBe(1048576);
    expect(statSync(fixturePath('image-1048576.png')).size).toBe(1048576);
    expect(statSync(fixturePath('image-1048577.png')).size).toBe(1048577);
    expect(statSync(fixturePath('audio-1048576.wav')).size).toBe(1048576);
    expect(statSync(fixturePath('audio-1048577.wav')).size).toBe(1048577);
    expect(statSync(fixturePath('over-1mb.png')).size).toBeGreaterThan(1048576);
  });

  it('has a png, jpg, gif, mp3, wav and ogg with the right magic bytes', () => {
    const head = (name: Parameters<typeof fixturePath>[0], n: number) =>
      readFileSync(fixturePath(name)).subarray(0, n).toString('latin1');
    expect(head('sample.png', 4)).toBe('\x89PNG');
    expect(head('sample.jpg', 2)).toBe('\xff\xd8');
    expect(head('sample.gif', 3)).toBe('GIF');
    expect(head('sample.mp3', 2)).toBe('\xff\xfb');
    expect(head('sample.wav', 4)).toBe('RIFF');
    expect(head('sample.ogg', 4)).toBe('OggS');
  });

  it('committed files equal what the script generates', () => {
    const out = mkdtempSync(join(tmpdir(), 'funglr-fixtures-'));
    const names = writeFixtures(out);
    expect(names.sort()).toEqual(Object.keys(buildFixtures()).sort());
    names.forEach(name => {
      expect(
        readFileSync(join(out, name)).equals(
          readFileSync(join(__dirname, 'files', name)),
        ),
      ).toBe(true);
    });
    expect(readdirSync(join(__dirname, 'files')).sort()).toEqual(names.sort());
  });
});
