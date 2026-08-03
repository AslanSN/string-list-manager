import type { Ref } from 'react';

interface ToolbarProps {
  /** Exposed to the app so lost focus can be recovered onto Add. */
  addButtonRef: Ref<HTMLButtonElement>;
  canUndo: boolean;
  canDelete: boolean;
  onUndo: () => void;
  onDeleteSelection: () => void;
  onOpenAdd: () => void;
}

/**
 * Delete and Undo are disabled whenever they would be no-ops, so "you cannot
 * delete without a selection" is visible in the UI, not just guarded in the
 * domain.
 */
export function Toolbar({
  addButtonRef,
  canUndo,
  canDelete,
  onUndo,
  onDeleteSelection,
  onOpenAdd,
}: ToolbarProps) {
  return (
    <footer className="toolbar">
      <div className="toolbar__group">
        <button
          type="button"
          className="btn btn--outline btn--icon"
          aria-label="Undo last change"
          disabled={!canUndo}
          onClick={onUndo}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="1 4 1 10 7 10" />
            <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
          </svg>
        </button>
        <button
          type="button"
          className="btn btn--outline"
          disabled={!canDelete}
          onClick={onDeleteSelection}
        >
          Delete
        </button>
      </div>
      <button ref={addButtonRef} type="button" className="btn btn--primary" onClick={onOpenAdd}>
        Add
      </button>
    </footer>
  );
}
