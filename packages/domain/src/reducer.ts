import { parseItemText } from './item';
import type { Item, ItemId, ListState } from './list';
import { addItem, emptyList, removeItem, removeSelected, toggleSelection } from './list';

/**
 * Undo covers changes to the list content. Selection is transient UI state:
 * recording every click would make "undo" revert a highlight instead of the
 * last real change, so selection changes are deliberately kept out of history.
 */
export interface AppState {
  readonly list: ListState;
  /** Snapshots of `list.items` before each content change, oldest first. */
  readonly history: readonly (readonly Item[])[];
}

export type Action =
  | { type: 'add'; id: ItemId; text: string }
  | { type: 'toggleSelection'; id: ItemId }
  | { type: 'removeSelected' }
  | { type: 'removeItem'; id: ItemId }
  | { type: 'undo' };

export const initialState: AppState = { list: emptyList, history: [] };

/** Bounds memory; 50 steps is far beyond what a user walks back by hand. */
export const HISTORY_LIMIT = 50;

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'add': {
      const parsed = parseItemText(action.text);
      if (!parsed.ok) {
        return state;
      }
      return commit(state, addItem(state.list, { id: action.id, text: parsed.text }));
    }
    case 'toggleSelection':
      return withList(state, toggleSelection(state.list, action.id));
    case 'removeSelected':
      return commit(state, removeSelected(state.list));
    case 'removeItem':
      return commit(state, removeItem(state.list, action.id));
    case 'undo':
      return undo(state);
  }
}

export function canUndo(state: AppState): boolean {
  return state.history.length > 0;
}

function withList(state: AppState, list: ListState): AppState {
  return list === state.list ? state : { ...state, list };
}

/** Applies a content change, recording the previous items for undo. */
function commit(state: AppState, list: ListState): AppState {
  if (list === state.list) {
    return state;
  }
  const history = [...state.history, state.list.items].slice(-HISTORY_LIMIT);
  return { list, history };
}

function undo(state: AppState): AppState {
  const items = state.history.at(-1);
  if (items === undefined) {
    return state;
  }
  const restoredIds = new Set(items.map((item) => item.id));
  const selectedIds = new Set([...state.list.selectedIds].filter((id) => restoredIds.has(id)));
  return {
    list: { items, selectedIds },
    history: state.history.slice(0, -1),
  };
}
