import type { AppState } from '@string-list/domain';
import { canUndo, hasSelection } from '@string-list/domain';

export interface ToolbarElements {
  undoButton: HTMLButtonElement;
  deleteButton: HTMLButtonElement;
  addButton: HTMLButtonElement;
}

export interface ToolbarCallbacks {
  onUndo(): void;
  onDeleteSelection(): void;
  onOpenAdd(): void;
}

/**
 * Delete and Undo are disabled whenever they would be no-ops, so "you cannot
 * delete without a selection" is visible in the UI, not just guarded in the
 * domain.
 */
export function createToolbar(elements: ToolbarElements, callbacks: ToolbarCallbacks) {
  elements.undoButton.addEventListener('click', () => {
    callbacks.onUndo();
  });
  elements.deleteButton.addEventListener('click', () => {
    callbacks.onDeleteSelection();
  });
  elements.addButton.addEventListener('click', () => {
    callbacks.onOpenAdd();
  });

  function render(state: AppState): void {
    elements.deleteButton.disabled = !hasSelection(state.list);
    elements.undoButton.disabled = !canUndo(state);
  }

  return { render };
}
