import { describe, expect, it } from 'vitest';

import type { Item, ListState } from './list';
import {
  addItem,
  emptyList,
  hasSelection,
  removeItem,
  removeSelected,
  toggleSelection,
} from './list';

const item = (id: string, text: string): Item => ({ id, text });

const listOf = (...items: Item[]): ListState =>
  items.reduce((list, entry) => addItem(list, entry), emptyList);

describe('addItem', () => {
  it('appends items preserving insertion order', () => {
    const list = listOf(item('1', 'first'), item('2', 'second'));
    expect(list.items.map((entry) => entry.text)).toEqual(['first', 'second']);
  });

  it('allows duplicate texts as long as ids differ', () => {
    const list = listOf(item('1', 'same'), item('2', 'same'));
    expect(list.items).toHaveLength(2);
  });

  it('ignores an item whose id already exists (ids are unique)', () => {
    const once = listOf(item('1', 'first'));
    const twice = addItem(once, item('1', 'other'));
    expect(twice).toBe(once);
  });

  it('does not mutate the previous state', () => {
    const before = listOf(item('1', 'first'));
    addItem(before, item('2', 'second'));
    expect(before.items).toHaveLength(1);
  });
});

describe('toggleSelection', () => {
  it('selects an unselected item and deselects a selected one', () => {
    const list = listOf(item('1', 'first'));
    const selected = toggleSelection(list, '1');
    expect(selected.selectedIds.has('1')).toBe(true);
    const deselected = toggleSelection(selected, '1');
    expect(deselected.selectedIds.has('1')).toBe(false);
  });

  it('supports selecting multiple items at once', () => {
    const list = toggleSelection(toggleSelection(listOf(item('1', 'a'), item('2', 'b')), '1'), '2');
    expect([...list.selectedIds].sort()).toEqual(['1', '2']);
  });

  it('is a no-op for an unknown id', () => {
    const list = listOf(item('1', 'first'));
    expect(toggleSelection(list, 'ghost')).toBe(list);
  });
});

describe('removeSelected', () => {
  it('is a no-op when nothing is selected', () => {
    const list = listOf(item('1', 'first'));
    expect(removeSelected(list)).toBe(list);
  });

  it('removes every selected item, keeps the rest in order and clears the selection', () => {
    const list = toggleSelection(
      toggleSelection(listOf(item('1', 'a'), item('2', 'b'), item('3', 'c')), '1'),
      '3',
    );
    const after = removeSelected(list);
    expect(after.items.map((entry) => entry.id)).toEqual(['2']);
    expect(after.selectedIds.size).toBe(0);
  });
});

describe('removeItem', () => {
  it('removes exactly the given item', () => {
    const after = removeItem(listOf(item('1', 'a'), item('2', 'b')), '1');
    expect(after.items.map((entry) => entry.id)).toEqual(['2']);
  });

  it('prunes the removed id from the selection', () => {
    const list = toggleSelection(listOf(item('1', 'a'), item('2', 'b')), '1');
    const after = removeItem(list, '1');
    expect(after.selectedIds.size).toBe(0);
  });

  it('keeps other selected items selected', () => {
    const list = toggleSelection(listOf(item('1', 'a'), item('2', 'b')), '2');
    const after = removeItem(list, '1');
    expect(after.selectedIds.has('2')).toBe(true);
  });

  it('is a no-op for an unknown id', () => {
    const list = listOf(item('1', 'a'));
    expect(removeItem(list, 'ghost')).toBe(list);
  });
});

describe('hasSelection', () => {
  it('reflects whether any item is selected', () => {
    const list = listOf(item('1', 'a'));
    expect(hasSelection(list)).toBe(false);
    expect(hasSelection(toggleSelection(list, '1'))).toBe(true);
  });
});
