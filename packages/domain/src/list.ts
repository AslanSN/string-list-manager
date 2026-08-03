import type { Item, ItemId } from './item';

export type { Item, ItemId };

/**
 * Selection lives next to the items, not inside them: it is UI state about
 * the list, while items are the content of the list. Keeping them apart is
 * what later allows undo to ignore selection changes.
 */
export interface ListState {
  readonly items: readonly Item[];
  readonly selectedIds: ReadonlySet<ItemId>;
}

export const emptyList: ListState = { items: [], selectedIds: new Set() };

const NO_SELECTION: ReadonlySet<ItemId> = new Set();

function contains(list: ListState, id: ItemId): boolean {
  return list.items.some((item) => item.id === id);
}

/** Appends an item. Ids are unique; re-adding an existing id is a no-op. */
export function addItem(list: ListState, item: Item): ListState {
  if (contains(list, item.id)) {
    return list;
  }
  return { ...list, items: [...list.items, item] };
}

export function toggleSelection(list: ListState, id: ItemId): ListState {
  if (!contains(list, id)) {
    return list;
  }
  const selectedIds = new Set(list.selectedIds);
  if (!selectedIds.delete(id)) {
    selectedIds.add(id);
  }
  return { ...list, selectedIds };
}

/** Removes every selected item. Without a selection there is nothing to do. */
export function removeSelected(list: ListState): ListState {
  if (!hasSelection(list)) {
    return list;
  }
  return {
    items: list.items.filter((item) => !list.selectedIds.has(item.id)),
    selectedIds: NO_SELECTION,
  };
}

/** Removes a single item by id (the double-click path), pruning its selection. */
export function removeItem(list: ListState, id: ItemId): ListState {
  if (!contains(list, id)) {
    return list;
  }
  const selectedIds = new Set(list.selectedIds);
  selectedIds.delete(id);
  return {
    items: list.items.filter((item) => item.id !== id),
    selectedIds,
  };
}

export function hasSelection(list: ListState): boolean {
  return list.selectedIds.size > 0;
}
