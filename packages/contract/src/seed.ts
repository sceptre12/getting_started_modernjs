// Demo data for standalone MFE runs only (the composed app never calls it).
import { tx, get, put } from './db';
import { hashPassword, newSalt } from './hash';
import { followId, likeId } from './keys';
import { stamp } from './ids';
import type { Comment, Follow, Like, Post, StoredFile, User } from './types';

export const DEMO_PASSWORD = 'funglr-demo';
export const DEMO_USER_ID = 'demo-ada';

const PNG_1X1 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

function base64Bytes(b64: string): ArrayBuffer {
  const bin = window.atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes.buffer;
}

/** A short 8 kHz mono 8-bit WAV (a quiet tone). */
function tinyWav(samples = 800): ArrayBuffer {
  const buf = new ArrayBuffer(44 + samples);
  const v = new DataView(buf);
  const ascii = (at: number, s: string) => {
    for (let i = 0; i < s.length; i++) {
      v.setUint8(at + i, s.charCodeAt(i));
    }
  };
  ascii(0, 'RIFF');
  v.setUint32(4, 36 + samples, true);
  ascii(8, 'WAVE');
  ascii(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true);
  v.setUint32(28, 8000, true);
  v.setUint16(32, 1, true);
  v.setUint16(34, 8, true);
  ascii(36, 'data');
  v.setUint32(40, samples, true);
  for (let i = 0; i < samples; i++) {
    v.setUint8(44 + i, 128 + Math.round(20 * Math.sin(i / 4)));
  }
  return buf;
}

const PEOPLE = [
  { id: 'demo-ada', firstName: 'Ada', lastName: 'Lovelace' },
  { id: 'demo-ben', firstName: 'Ben', lastName: 'Okafor' },
  { id: 'demo-cleo', firstName: 'Cleo', lastName: 'Ruiz' },
];

/**
 * Fill this origin's database with 3 demo users (password `funglr-demo`),
 * posts of each kind with small files, follows, likes and a comment.
 * Does nothing if the demo users already exist. Resolves `true` if it seeded.
 */
export async function seedDemo(): Promise<boolean> {
  if (await get('users', DEMO_USER_ID)) {
    return false;
  }
  const users: User[] = [];
  for (const p of PEOPLE) {
    const salt = newSalt();
    users.push({
      ...p,
      email: `${p.firstName.toLowerCase()}@demo.funglr`,
      salt,
      passwordHash: await hashPassword(salt, DEMO_PASSWORD),
      createdAt: stamp(),
    });
  }
  const png = base64Bytes(PNG_1X1);
  const wav = tinyWav();
  const files: StoredFile[] = [
    {
      id: 'demo-file-png',
      postId: 'demo-post-image',
      name: 'pixel.png',
      mime: 'image/png',
      size: png.byteLength,
      data: png,
    },
    {
      id: 'demo-file-wav',
      postId: 'demo-post-audio',
      name: 'tone.wav',
      mime: 'audio/wav',
      size: wav.byteLength,
      data: wav,
    },
  ];
  const posts: Post[] = [
    {
      id: 'demo-post-text',
      authorId: 'demo-ada',
      kind: 'text',
      title: 'Notes on the Analytical Engine',
      subject: 'Engines',
      body: 'It weaves algebraic patterns just as the loom weaves flowers.',
      createdAt: stamp(),
    },
    {
      id: 'demo-post-image',
      authorId: 'demo-ben',
      kind: 'image',
      title: 'A very small picture',
      subject: 'Pixels',
      fileId: 'demo-file-png',
      createdAt: stamp(),
    },
    {
      id: 'demo-post-audio',
      authorId: 'demo-cleo',
      kind: 'audio',
      title: 'A short tone',
      subject: 'Sound',
      body: 'One tenth of a second.',
      fileId: 'demo-file-wav',
      createdAt: stamp(),
    },
    {
      id: 'demo-post-text-2',
      authorId: 'demo-ben',
      kind: 'text',
      title: 'Hello from Ben',
      subject: 'Greetings',
      body: 'First post on Funglr.',
      createdAt: stamp(),
    },
  ];
  const follow = (a: string, b: string): Follow => ({
    id: followId(a, b),
    followerId: a,
    followeeId: b,
    createdAt: stamp(),
  });
  const follows = [
    follow('demo-ada', 'demo-ben'),
    follow('demo-ada', 'demo-cleo'),
    follow('demo-ben', 'demo-ada'),
  ];
  const like = (postId: string, userId: string): Like => ({
    id: likeId(postId, userId),
    postId,
    userId,
    createdAt: stamp(),
  });
  const likes = [
    like('demo-post-image', 'demo-ada'),
    like('demo-post-text', 'demo-ben'),
  ];
  const comments: Comment[] = [
    {
      id: 'demo-comment-1',
      postId: 'demo-post-text',
      authorId: 'demo-ben',
      body: 'Lovely notes.',
      createdAt: stamp(),
    },
  ];
  await tx(
    ['users', 'posts', 'files', 'follows', 'likes', 'comments'],
    'readwrite',
    async t => {
      await Promise.all([
        ...users.map(u => put('users', u, t)),
        ...files.map(f => put('files', f, t)),
        ...posts.map(p => put('posts', p, t)),
        ...follows.map(f => put('follows', f, t)),
        ...likes.map(l => put('likes', l, t)),
        ...comments.map(c => put('comments', c, t)),
      ]);
    },
  );
  return true;
}
