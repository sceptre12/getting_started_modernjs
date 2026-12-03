import { describe, expect, it } from 'vitest';
import {
  acceptedMime,
  fileProblem,
  isValid,
  TOO_BIG_MESSAGE,
  WRONG_TYPE_MESSAGE,
} from '../src/rules';

const file = (name: string, type: string, size = 10) => ({ name, type, size });
const png = file('a.png', 'image/png');
const mp3 = file('a.mp3', 'audio/mpeg');

describe('16 text post rule', () => {
  const ok = { title: 'T', subject: 'S', body: 'B', file: null };
  it('needs Title, Subject and Body', () => {
    expect(isValid('text', ok)).toBe(true);
    expect(isValid('text', { ...ok, title: '' })).toBe(false);
    expect(isValid('text', { ...ok, subject: '' })).toBe(false);
    expect(isValid('text', { ...ok, body: '' })).toBe(false);
  });
  it('treats whitespace as empty', () => {
    expect(isValid('text', { ...ok, title: '   ' })).toBe(false);
    expect(isValid('text', { ...ok, body: ' \n ' })).toBe(false);
  });
});

describe('17 image post rule', () => {
  const base = { title: 'T', subject: 'S', body: '' };
  it('needs Title, Subject and an accepted image, no Body', () => {
    expect(isValid('image', { ...base, file: png })).toBe(true);
    expect(isValid('image', { ...base, file: null })).toBe(false);
    expect(isValid('image', { ...base, title: '', file: png })).toBe(false);
  });
  it('accepts exactly png, jpg and gif (by MIME or by extension)', () => {
    for (const [name, type] of [
      ['a.png', 'image/png'],
      ['a.jpg', 'image/jpeg'],
      ['a.jpeg', ''],
      ['a.gif', 'image/gif'],
      ['A.PNG', ''],
      ['noext', 'image/png'],
    ]) {
      expect(fileProblem('image', file(name, type))).toBeNull();
    }
    for (const [name, type] of [
      ['a.bmp', 'image/bmp'],
      ['a.webp', 'image/webp'],
      ['a.svg', 'image/svg+xml'],
      ['a.txt', 'text/plain'],
      ['a.mp3', 'audio/mpeg'],
      ['png', ''],
    ]) {
      expect(fileProblem('image', file(name, type))).toBe(
        WRONG_TYPE_MESSAGE.image,
      );
    }
  });
});

describe('18 audio post rule', () => {
  const base = { title: 'T', subject: 'S' };
  it('needs Title, Subject and an accepted audio file; Body is optional', () => {
    expect(isValid('audio', { ...base, body: '', file: mp3 })).toBe(true);
    expect(isValid('audio', { ...base, body: 'x', file: mp3 })).toBe(true);
    expect(isValid('audio', { ...base, body: 'x', file: null })).toBe(false);
  });
  it('accepts exactly mp3, wav and ogg', () => {
    for (const [name, type] of [
      ['a.mp3', 'audio/mpeg'],
      ['a.mp3', 'audio/mp3'],
      ['a.wav', 'audio/x-wav'],
      ['a.wav', 'audio/wav'],
      ['a.ogg', 'audio/ogg'],
      ['a.ogg', ''],
    ]) {
      expect(fileProblem('audio', file(name, type))).toBeNull();
    }
    for (const [name, type] of [
      ['a.flac', 'audio/flac'],
      ['a.m4a', 'audio/mp4'],
      ['a.png', 'image/png'],
      ['a.txt', 'text/plain'],
    ]) {
      expect(fileProblem('audio', file(name, type))).toBe(
        WRONG_TYPE_MESSAGE.audio,
      );
    }
  });
  it('normalises the stored MIME type', () => {
    expect(acceptedMime('audio', file('a.mp3', 'audio/mp3'))).toBe(
      'audio/mpeg',
    );
    expect(acceptedMime('audio', file('a.wav', ''))).toBe('audio/wav');
    expect(acceptedMime('image', file('a.jpg', ''))).toBe('image/jpeg');
  });
});

describe('19 size limit', () => {
  it('accepts exactly 1 MB and refuses 1 MB + 1 byte', () => {
    expect(
      fileProblem('image', file('a.png', 'image/png', 1048576)),
    ).toBeNull();
    expect(fileProblem('image', file('a.png', 'image/png', 1048577))).toBe(
      TOO_BIG_MESSAGE,
    );
    expect(fileProblem('audio', file('a.wav', 'audio/wav', 1048577))).toBe(
      TOO_BIG_MESSAGE,
    );
  });
  it('words the refusal as "File is larger than 1 MB."', () => {
    expect(TOO_BIG_MESSAGE).toBe('File is larger than 1 MB.');
  });
});
