import { join } from 'path';

// Generated fixture files (make-fixtures.mjs); DM-6 limit 1048576 bytes.
export const LIMIT_BYTES = 1048576;

const filesDir = join(__dirname, 'files');

export type FixtureName =
  | 'sample.png'
  | 'sample.jpg'
  | 'sample.gif'
  | 'sample.mp3'
  | 'sample.wav'
  | 'sample.ogg'
  | 'over-1mb.png'
  | 'image-1048576.png'
  | 'image-1048577.png'
  | 'audio-1048576.wav'
  | 'audio-1048577.wav';

export function fixturePath(name: FixtureName): string {
  return join(filesDir, name);
}
