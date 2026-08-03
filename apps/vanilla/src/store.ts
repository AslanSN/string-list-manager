import type { Action, AppState } from '@string-list/domain';
import { initialState, reducer } from '@string-list/domain';

export type Listener = (state: AppState) => void;

export interface Store {
  getState(): AppState;
  dispatch(action: Action): void;
  subscribe(listener: Listener): () => void;
}

/**
 * Minimal observable state container: the domain reducer decides what
 * changes; this only holds the current state and notifies subscribers.
 */
export function createStore(state: AppState = initialState): Store {
  const listeners = new Set<Listener>();
  return {
    getState: () => state,
    dispatch(action) {
      const next = reducer(state, action);
      if (next !== state) {
        state = next;
        listeners.forEach((listener) => listener(state));
      }
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
