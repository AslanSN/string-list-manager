import { describe, expect, it } from 'vitest';

import type { Action, AppState } from './reducer';
import { HISTORY_LIMIT, canUndo, initialState, reducer } from './reducer';

const dispatch = (state: AppState, ...actions: Action[]): AppState =>
  actions.reduce(reducer, state);

const texts = (state: AppState): string[] => state.list.items.map((item) => item.text);

describe('add', () => {
  it('appends a validated item', () => {
    const state = dispatch(initialState, { type: 'add', id: '1', text: ' buy milk ' });
    expect(texts(state)).toEqual(['buy milk']);
  });

  it('rejects empty and whitespace-only entries without touching history', () => {
    const state = dispatch(
      initialState,
      { type: 'add', id: '1', text: '' },
      { type: 'add', id: '2', text: '   ' },
    );
    expect(state).toBe(initialState);
    expect(canUndo(state)).toBe(false);
  });
});

describe('toggleSelection', () => {
  it('toggling an unknown id leaves the state untouched', () => {
    const withItem = dispatch(initialState, { type: 'add', id: '1', text: 'a' });
    expect(dispatch(withItem, { type: 'toggleSelection', id: 'ghost' })).toBe(withItem);
  });
});

describe('remove', () => {
  it('removeSelected without a selection is a no-op and records no history', () => {
    const withItem = dispatch(initialState, { type: 'add', id: '1', text: 'a' });
    const after = dispatch(withItem, { type: 'removeSelected' });
    expect(after).toBe(withItem);
  });

  it('removeSelected deletes every selected item at once', () => {
    const state = dispatch(
      initialState,
      { type: 'add', id: '1', text: 'a' },
      { type: 'add', id: '2', text: 'b' },
      { type: 'add', id: '3', text: 'c' },
      { type: 'toggleSelection', id: '1' },
      { type: 'toggleSelection', id: '3' },
      { type: 'removeSelected' },
    );
    expect(texts(state)).toEqual(['b']);
  });

  it('removeItem deletes a single item regardless of selection (double-click path)', () => {
    const state = dispatch(
      initialState,
      { type: 'add', id: '1', text: 'a' },
      { type: 'add', id: '2', text: 'b' },
      { type: 'removeItem', id: '1' },
    );
    expect(texts(state)).toEqual(['b']);
  });
});

describe('undo', () => {
  it('is a no-op when there is no history', () => {
    expect(dispatch(initialState, { type: 'undo' })).toBe(initialState);
    expect(canUndo(initialState)).toBe(false);
  });

  it('undoes the last list change', () => {
    const state = dispatch(
      initialState,
      { type: 'add', id: '1', text: 'a' },
      { type: 'add', id: '2', text: 'b' },
      { type: 'undo' },
    );
    expect(texts(state)).toEqual(['a']);
  });

  it('restores deleted items in their original order', () => {
    const state = dispatch(
      initialState,
      { type: 'add', id: '1', text: 'a' },
      { type: 'add', id: '2', text: 'b' },
      { type: 'add', id: '3', text: 'c' },
      { type: 'toggleSelection', id: '2' },
      { type: 'removeSelected' },
      { type: 'undo' },
    );
    expect(texts(state)).toEqual(['a', 'b', 'c']);
  });

  it('ignores selection changes: undo reverts the last LIST change, not the last click', () => {
    const state = dispatch(
      initialState,
      { type: 'add', id: '1', text: 'a' },
      { type: 'add', id: '2', text: 'b' },
      { type: 'toggleSelection', id: '1' },
      { type: 'toggleSelection', id: '1' },
      { type: 'toggleSelection', id: '2' },
      { type: 'undo' },
    );
    expect(texts(state)).toEqual(['a']);
  });

  it('drops selection entries that no longer exist after undoing', () => {
    const state = dispatch(
      initialState,
      { type: 'add', id: '1', text: 'a' },
      { type: 'add', id: '2', text: 'b' },
      { type: 'toggleSelection', id: '2' },
      { type: 'undo' },
    );
    expect(state.list.selectedIds.size).toBe(0);
  });

  it('supports undoing several changes in a row', () => {
    const state = dispatch(
      initialState,
      { type: 'add', id: '1', text: 'a' },
      { type: 'add', id: '2', text: 'b' },
      { type: 'toggleSelection', id: '1' },
      { type: 'removeSelected' },
      { type: 'undo' },
      { type: 'undo' },
      { type: 'undo' },
    );
    expect(texts(state)).toEqual([]);
    expect(canUndo(state)).toBe(false);
  });

  it('adding after undo starts a new linear history (no redo branch)', () => {
    const state = dispatch(
      initialState,
      { type: 'add', id: '1', text: 'a' },
      { type: 'undo' },
      { type: 'add', id: '2', text: 'b' },
    );
    expect(texts(state)).toEqual(['b']);
    expect(canUndo(state)).toBe(true);
  });

  it('caps the history to bound memory', () => {
    const adds: Action[] = Array.from({ length: HISTORY_LIMIT + 10 }, (_, index) => ({
      type: 'add',
      id: String(index),
      text: `item ${String(index)}`,
    }));
    let state = dispatch(initialState, ...adds);
    let undos = 0;
    while (canUndo(state)) {
      state = reducer(state, { type: 'undo' });
      undos += 1;
    }
    expect(undos).toBe(HISTORY_LIMIT);
    expect(state.list.items).toHaveLength(10);
  });
});
