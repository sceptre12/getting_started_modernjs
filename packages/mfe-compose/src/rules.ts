// Pure rules of the compose forms (behaviours 16-19). No React, no storage.
import { MAX_FILE_BYTES, type PostKind } from '@funglr/contract';

export type FileKind = 'image' | 'audio';

/** Extension (lower case, no dot) -> MIME type stored with the file. */
const ACCEPTED: Record<FileKind, Record<string, string>> = {
  image: {
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    gif: 'image/gif',
  },
  audio: { mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg' },
};

/** Extra MIME spellings browsers use for the same formats. */
const MIME_ALIASES: Record<string, string> = {
  'audio/mp3': 'audio/mpeg',
  'audio/x-wav': 'audio/wav',
  'audio/wave': 'audio/wav',
  'audio/vnd.wave': 'audio/wav',
  'image/jpg': 'image/jpeg',
};

export const TOO_BIG_MESSAGE = 'File is larger than 1 MB.';
export const WRONG_TYPE_MESSAGE: Record<FileKind, string> = {
  image: 'Only png, jpg or gif images are accepted.',
  audio: 'Only mp3, wav or ogg audio files are accepted.',
};

/** The `accept` attribute of the file input. */
export const ACCEPT_ATTRIBUTE: Record<FileKind, string> = {
  image: '.png,.jpg,.jpeg,.gif,image/png,image/jpeg,image/gif',
  audio: '.mp3,.wav,.ogg,audio/mpeg,audio/wav,audio/ogg',
};

export interface FileLike {
  name: string;
  type: string;
  size: number;
}

function extensionOf(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot < 0 ? '' : name.slice(dot + 1).toLowerCase();
}

/**
 * The MIME type to store for `file` when its type is accepted for `kind`
 * (by MIME type or by extension, decision D14), else undefined.
 */
export function acceptedMime(
  kind: FileKind,
  file: Pick<FileLike, 'name' | 'type'>,
): string | undefined {
  const table = ACCEPTED[kind];
  const mime = file.type.toLowerCase();
  const canonical = MIME_ALIASES[mime] ?? mime;
  if (Object.values(table).includes(canonical)) {
    return canonical;
  }
  return table[extensionOf(file.name)];
}

/** An error message for a refused file, or null when the file is accepted. */
export function fileProblem(kind: FileKind, file: FileLike): string | null {
  if (!acceptedMime(kind, file)) {
    return WRONG_TYPE_MESSAGE[kind];
  }
  if (file.size > MAX_FILE_BYTES) {
    return TOO_BIG_MESSAGE;
  }
  return null;
}

export interface PostFields {
  title: string;
  subject: string;
  body: string;
  /** An accepted file, or null when none is chosen (or it was refused). */
  file: FileLike | null;
}

/** Which fields a kind shows, and whether each is required. */
export const KIND_RULES: Record<
  PostKind,
  { body: 'required' | 'optional' | 'none'; file: FileKind | null }
> = {
  text: { body: 'required', file: null },
  image: { body: 'none', file: 'image' },
  audio: { body: 'optional', file: 'audio' },
};

/** True when every required field of the kind is filled in (and the file is accepted). */
export function isValid(kind: PostKind, fields: PostFields): boolean {
  const rules = KIND_RULES[kind];
  if (!fields.title.trim() || !fields.subject.trim()) {
    return false;
  }
  if (rules.body === 'required' && !fields.body.trim()) {
    return false;
  }
  if (rules.file !== null && fields.file === null) {
    return false;
  }
  return true;
}
