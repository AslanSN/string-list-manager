/**
 * Public API of the domain package — a curated surface, not a barrel:
 * list operations (addItem, removeSelected, …) are deliberately NOT
 * exported, because consumers go through the reducer. Internals import
 * each other directly, never through this file, so it adds no cycles,
 * no tsserver cost and no tree-shaking risk. It exists to have ONE
 * place that answers "what may a UI depend on?".
 */
export type { Item, ItemId, ParsedItemText } from './item';
export { parseItemText } from './item';
export type { ListState } from './list';
export { hasSelection } from './list';
export type { Action, AppState } from './reducer';
export { HISTORY_LIMIT, canUndo, initialState, reducer } from './reducer';
