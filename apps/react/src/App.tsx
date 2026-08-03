import type { ItemId } from '@string-list/domain';
import { canUndo, hasSelection, initialState, reducer } from '@string-list/domain';
import { useEffect, useReducer, useRef, useState } from 'react';

import { AddItemDialog } from './components/AddItemDialog';
import { ItemList } from './components/ItemList';
import { Toolbar } from './components/Toolbar';

const ZERO_WIDTH_SPACE = '\u200B';

/**
 * Composition root: owns the domain state (useReducer over the shared
 * reducer), the dialog visibility and the aria-live announcements, and
 * translates user intents into domain actions. The app is small enough that
 * plain props beat a context provider — one less indirection to review.
 */
export function App() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [announcement, setAnnouncement] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const cardRef = useRef<HTMLElement>(null);

  // A state change can strand focus: the focused option was removed and the
  // list is now empty, or a button disabled itself while focused (Chromium
  // drops focus to <body>; Firefox leaves it on the disabled control).
  // Recover to Add — the only always-enabled control. The list's own refocus
  // effect runs first, so this is a fallback, never a focus thief.
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const active = document.activeElement;
    const stranded =
      active === null ||
      active === document.body ||
      (active instanceof HTMLButtonElement && active.disabled);
    if (stranded) {
      addButtonRef.current?.focus();
    }
  }, [state]);

  const announce = (message: string) => {
    // A zero-width suffix forces re-announcement of repeated messages.
    setAnnouncement((previous) => (previous === message ? message + ZERO_WIDTH_SPACE : message));
  };

  const textOf = (id: ItemId): string =>
    state.list.items.find((item) => item.id === id)?.text ?? '';

  const deleteSelection = () => {
    const count = state.list.selectedIds.size;
    if (count === 0) {
      return;
    }
    dispatch({ type: 'removeSelected' });
    announce(count === 1 ? 'Removed 1 item.' : `Removed ${String(count)} items.`);
  };

  return (
    <>
      <main ref={cardRef} className="card">
        <header className="card__header">
          <h1 className="card__title">This is a technical proof</h1>
          <p className="card__description">
            Add entries to the list, select one or several items to delete them, remove a single
            item with a double click, and undo your last change.
          </p>
        </header>

        <ItemList
          items={state.list.items}
          selectedIds={state.list.selectedIds}
          onToggle={(id) => dispatch({ type: 'toggleSelection', id })}
          onRemove={(id) => {
            const text = textOf(id);
            dispatch({ type: 'removeItem', id });
            announce(`Removed “${text}”.`);
          }}
          onDeleteSelection={deleteSelection}
        />

        <Toolbar
          addButtonRef={addButtonRef}
          canUndo={canUndo(state)}
          canDelete={hasSelection(state.list)}
          onUndo={() => {
            dispatch({ type: 'undo' });
            announce('Last change undone.');
          }}
          onDeleteSelection={deleteSelection}
          onOpenAdd={() => setIsAddOpen(true)}
        />
      </main>

      <div className="visually-hidden" role="status">
        {announcement}
      </div>

      <AddItemDialog
        open={isAddOpen}
        cardRef={cardRef}
        onClose={() => setIsAddOpen(false)}
        onAdd={(text) => {
          dispatch({ type: 'add', id: crypto.randomUUID(), text });
          announce(`Added “${text}”.`);
        }}
      />
    </>
  );
}
