import { describe, expect, it } from 'vitest';

import { parseItemText } from './item';

describe('parseItemText', () => {
  it('rejects an empty string', () => {
    expect(parseItemText('')).toEqual({ ok: false, error: 'empty' });
  });

  it('rejects whitespace-only strings (spaces, tabs, newlines)', () => {
    expect(parseItemText('   ')).toEqual({ ok: false, error: 'empty' });
    expect(parseItemText('\t \n')).toEqual({ ok: false, error: 'empty' });
  });

  it('trims surrounding whitespace but preserves inner whitespace', () => {
    expect(parseItemText('  buy milk  ')).toEqual({ ok: true, text: 'buy milk' });
    expect(parseItemText('a  b')).toEqual({ ok: true, text: 'a  b' });
  });

  it('preserves unicode, emoji and special characters', () => {
    expect(parseItemText('café ñandú 東京 🚀')).toEqual({ ok: true, text: 'café ñandú 東京 🚀' });
  });

  it('keeps HTML-looking input as plain text (escaping is a rendering concern)', () => {
    const raw = '<script>alert("xss")</script>';
    expect(parseItemText(raw)).toEqual({ ok: true, text: raw });
  });

  it('accepts very long strings (no invented length limit)', () => {
    const long = 'x'.repeat(10_000);
    expect(parseItemText(long)).toEqual({ ok: true, text: long });
  });
});
