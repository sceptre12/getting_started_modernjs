import { AUDIO_MIMES, IMAGE_MIMES, MAX_FILE_BYTES } from '@funglr/shared';
import type { PostKind } from '@funglr/shared';

export const SIZE_MESSAGE = 'File is larger than 1 MB';
export const MIME_MESSAGE = 'File type is not allowed';

const ALLOWED: Record<PostKind, readonly string[]> = {
  text: [],
  image: IMAGE_MIMES,
  audio: AUDIO_MIMES,
};

/** Returns the refusal message for a file, or null when the file may be posted. */
export function fileProblem(
  kind: PostKind,
  file: { type: string; size: number },
): string | null {
  if (file.size > MAX_FILE_BYTES) {
    return SIZE_MESSAGE;
  }
  if (!ALLOWED[kind].includes(file.type)) {
    return MIME_MESSAGE;
  }
  return null;
}

export type FormValues = {
  title: string;
  subject: string;
  body: string;
  file: File | null;
};

/** Required fields per kind: text needs Body, image and audio need a valid file. */
export function isComplete(kind: PostKind, values: FormValues): boolean {
  if (!values.title.trim() || !values.subject.trim()) {
    return false;
  }
  if (kind === 'text') {
    return values.body.trim().length > 0;
  }
  return values.file !== null && fileProblem(kind, values.file) === null;
}
