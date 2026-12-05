// Validators (DM-4, DM-6, ST-13).
import {
  AUDIO_TYPES,
  EMAIL_PATTERN,
  EXTENSION_TYPES,
  IMAGE_TYPES,
  MAX_FILE_BYTES,
} from './constants';
import type { FileKind, FileValidation } from './types';

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value);
}

function acceptedTypes(kind: FileKind): readonly string[] {
  return kind === 'image' ? IMAGE_TYPES : AUDIO_TYPES;
}

// The browser-reported type is trusted only when it is on the DM-6 list for
// the kind. An empty type (some browsers report none for .ogg and .wav) falls
// back to the file extension; anything else is not accepted (S3-2).
function resolveType(
  file: { name: string; type: string },
  kind: FileKind,
): string | null {
  const accepted = acceptedTypes(kind);
  const reported = file.type.trim().toLowerCase();
  if (reported !== '') {
    return accepted.indexOf(reported) === -1 ? null : reported;
  }
  const dot = file.name.lastIndexOf('.');
  if (dot === -1) {
    return null;
  }
  const mapped = EXTENSION_TYPES[file.name.slice(dot + 1).toLowerCase()];
  return mapped && accepted.indexOf(mapped) !== -1 ? mapped : null;
}

// Type is checked before size; exactly MAX_FILE_BYTES is accepted.
export function validateFile(
  file: { name: string; size: number; type: string },
  kind: FileKind,
): FileValidation {
  const mimeType = resolveType(file, kind);
  if (mimeType === null) {
    return { ok: false, reason: 'bad-type' };
  }
  if (file.size > MAX_FILE_BYTES) {
    return { ok: false, reason: 'too-large' };
  }
  return { ok: true, mimeType };
}
