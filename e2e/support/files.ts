import { Buffer } from 'node:buffer';

// In-memory upload files for `setInputFiles({ name, mimeType, buffer })`.
// Nothing here is committed as a binary: every buffer is built at run time.

export type UploadFile = { name: string; mimeType: string; buffer: Buffer };

/** 1 MB, the largest file the app accepts (1,048,576 bytes). */
export const ONE_MB = 1024 * 1024;
/** Just over 1 MB (1,048,577 bytes): the app must refuse it. */
export const OVER_ONE_MB = ONE_MB + 1;

function padTo(head: Buffer, size: number): Buffer {
  if (size <= head.length) {
    return head;
  }
  return Buffer.concat([head, Buffer.alloc(size - head.length)]);
}

// A 1x1 PNG (valid file, real decoder accepts it).
const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==',
  'base64',
);

// A 1x1 GIF.
const GIF_1X1 = Buffer.from(
  'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
  'base64',
);

// A minimal baseline JPEG header (SOI, JFIF APP0, EOI). Browsers show it as an
// image file type; the tests never rely on it decoding.
const JPG_HEAD = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01,
  0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0xff, 0xd9,
]);

export function pngFile(name = 'pixel.png', size = 0): UploadFile {
  return { name, mimeType: 'image/png', buffer: padTo(PNG_1X1, size) };
}

export function gifFile(name = 'pixel.gif', size = 0): UploadFile {
  return { name, mimeType: 'image/gif', buffer: padTo(GIF_1X1, size) };
}

export function jpgFile(name = 'pixel.jpg', size = 0): UploadFile {
  return { name, mimeType: 'image/jpeg', buffer: padTo(JPG_HEAD, size) };
}

/** A short mp3 (ID3v2 tag header, then an MPEG frame sync). */
export function mp3File(name = 'clip.mp3', size = 0): UploadFile {
  const head = Buffer.concat([
    Buffer.from('ID3'),
    Buffer.from([0x03, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]),
    Buffer.from([0xff, 0xfb, 0x90, 0x00]),
  ]);
  return { name, mimeType: 'audio/mpeg', buffer: padTo(head, size) };
}

/** A short wav: a valid RIFF/WAVE header with a few silent samples. */
export function wavFile(name = 'clip.wav', size = 0): UploadFile {
  const samples = Buffer.alloc(64);
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + samples.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(8000, 24);
  header.writeUInt32LE(8000, 28);
  header.writeUInt16LE(1, 32);
  header.writeUInt16LE(8, 34);
  header.write('data', 36);
  header.writeUInt32LE(samples.length, 40);
  return {
    name,
    mimeType: 'audio/wav',
    buffer: padTo(Buffer.concat([header, samples]), size),
  };
}

/** A short ogg (an OggS page header). */
export function oggFile(name = 'clip.ogg', size = 0): UploadFile {
  const head = Buffer.concat([
    Buffer.from('OggS'),
    Buffer.from([0x00, 0x02]),
    Buffer.alloc(20),
  ]);
  return { name, mimeType: 'audio/ogg', buffer: padTo(head, size) };
}

/** An image of exactly 1 MB + 1 byte, for the refusal case. */
export function oversizeImage(name = 'too-big.png'): UploadFile {
  return pngFile(name, OVER_ONE_MB);
}

/** An audio file of exactly 1 MB + 1 byte, for the refusal case. */
export function oversizeAudio(name = 'too-big.wav'): UploadFile {
  return wavFile(name, OVER_ONE_MB);
}

/** An image of exactly 1 MB, which the app must accept. */
export function maxImage(name = 'max.png'): UploadFile {
  return pngFile(name, ONE_MB);
}
