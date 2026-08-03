export type ItemId = string;

export interface Item {
  readonly id: ItemId;
  readonly text: string;
}

export type ParsedItemText =
  | { readonly ok: true; readonly text: string }
  | { readonly ok: false; readonly error: 'empty' };

/**
 * Single source of truth for the "no empty entries" rule. Surrounding
 * whitespace is not meaningful content, so whitespace-only input is empty.
 * Anything else — duplicates, symbols, HTML-looking text — is valid content;
 * rendering it safely is the UI's responsibility.
 */
export function parseItemText(raw: string): ParsedItemText {
  const text = raw.trim();
  return text.length === 0 ? { ok: false, error: 'empty' } : { ok: true, text };
}
