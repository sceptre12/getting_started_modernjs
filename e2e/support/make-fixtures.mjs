// Generates the e2e fixture files into e2e/support/files/ (deterministic bytes;
// nothing is downloaded). Run: node e2e/support/make-fixtures.mjs [outDir]
// The boundary pairs are exactly 1048576 bytes (accepted) and 1048577 bytes
// (refused), data-model DM-6; `over-1mb.png` is a further file just over 1 MB.
// Image files are a tiny valid image followed by zero bytes after the end
// marker, which every decoder ignores; the wav pads its data chunk instead.
import { Buffer } from 'node:buffer';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

export const LIMIT = 1048576;
const OVER_BY = 4096;

const WAV_HEADER = 44;
const WAV_SAMPLE_BYTES = 8000;
const WAV_RATE = 8000;
const MP3_FRAME_BYTES = 417;
const MP3_FRAMES = 20;
const SILENCE = 0x80;

const PNG_8X8 =
  'iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEElEQVR4nGNgWMCAHQ0tCQChqSgBLAuG2wAAAABJRU5ErkJggg==';
const JPG_1X1 =
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';
const GIF_1X1 = 'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
// Ogg Opus: the OpusHead page and the OpusTags page, CRCs included.
const OGG_OPUS =
  'T2dnUwACAAAAAAAAAAABAAAAAAAAAIRs2SQBE09wdXNIZWFkAQEAAIC7AAAAAABPZ2dTAAAAAAAAAAAAAAEAAAABAAAAPdszPAEWT3B1c1RhZ3MGAAAAZnVuZ2xyAAAAAA==';

// An 8x8 PNG; with `size`, zero bytes after IEND make it exactly `size` bytes.
export function png(size) {
  const image = Buffer.from(PNG_8X8, 'base64');
  return size === undefined
    ? image
    : Buffer.concat([image, Buffer.alloc(size - image.length)]);
}

export function jpg() {
  return Buffer.from(JPG_1X1, 'base64');
}

export function gif() {
  return Buffer.from(GIF_1X1, 'base64');
}

export function ogg() {
  return Buffer.from(OGG_OPUS, 'base64');
}

// 8 kHz mono 8-bit silence; `size` is the exact file size in bytes.
export function wav(size = WAV_HEADER + WAV_SAMPLE_BYTES) {
  const data = size - WAV_HEADER;
  const header = Buffer.alloc(WAV_HEADER);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(size - 8, 4);
  header.write('WAVEfmt ', 8, 'ascii');
  header.writeUInt32LE(16, 16); // fmt chunk size
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(WAV_RATE, 24);
  header.writeUInt32LE(WAV_RATE, 28); // bytes per second
  header.writeUInt16LE(1, 32); // block align
  header.writeUInt16LE(8, 34); // bits per sample
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(data, 40);
  return Buffer.concat([header, Buffer.alloc(data, SILENCE)]);
}

// 20 MPEG-1 Layer III frames (128 kbps, 44.1 kHz, 417 bytes each) of silence.
export function mp3() {
  const frame = Buffer.alloc(MP3_FRAME_BYTES);
  frame.set([0xff, 0xfb, 0x90, 0x00]);
  return Buffer.concat(Array.from({ length: MP3_FRAMES }, () => frame));
}

export function buildFixtures() {
  return {
    'sample.png': png(),
    'sample.jpg': jpg(),
    'sample.gif': gif(),
    'sample.mp3': mp3(),
    'sample.wav': wav(),
    'sample.ogg': ogg(),
    'over-1mb.png': png(LIMIT + OVER_BY),
    'image-1048576.png': png(LIMIT),
    'image-1048577.png': png(LIMIT + 1),
    'audio-1048576.wav': wav(LIMIT),
    'audio-1048577.wav': wav(LIMIT + 1),
  };
}

export function writeFixtures(outDir) {
  mkdirSync(outDir, { recursive: true });
  const files = buildFixtures();
  Object.entries(files).forEach(([name, bytes]) => {
    writeFileSync(join(outDir, name), bytes);
  });
  return Object.keys(files);
}

const invokedDirectly =
  typeof process.argv[1] === 'string' &&
  process.argv[1].endsWith('make-fixtures.mjs');

if (invokedDirectly) {
  const outDir = resolve(
    process.argv[2] || join(dirname(process.argv[1]), 'files'),
  );
  const names = writeFixtures(outDir);
  console.log(`wrote ${names.length} files to ${outDir}`);
}
