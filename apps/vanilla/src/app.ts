import type { ItemId } from '@string-list/domain';
import { canUndo } from '@string-list/domain';

import { createAddDialog } from './add-dialog';
import { createAnnouncer } from './announcer';
import { createListView } from './list-view';
import { createStore } from './store';
import { createToolbar } from './toolbar-view';

/**
 * Composition root: queries the static markup, builds the store and the
 * views, and translates user intents into domain actions. Announcements are
 * made here because only this layer knows both the intent and its outcome.
 */
export function initApp(doc: Document): void {
  const store = createStore();
  const announce = createAnnouncer(query(doc, '#announcer'));

  function textOf(id: ItemId): string {
    return store.getState().list.items.find((item) => item.id === id)?.text ?? '';
  }

  function deleteSelection(): void {
    const count = store.getState().list.selectedIds.size;
    if (count === 0) {
      return;
    }
    store.dispatch({ type: 'removeSelected' });
    announce(count === 1 ? 'Removed 1 item.' : `Removed ${String(count)} items.`);
  }

  const listView = createListView(query(doc, '#item-list'), query(doc, '#list-empty'), {
    onToggle: (id) => store.dispatch({ type: 'toggleSelection', id }),
    onRemove: (id) => {
      const text = textOf(id);
      store.dispatch({ type: 'removeItem', id });
      announce(`Removed “${text}”.`);
    },
    onDeleteSelection: deleteSelection,
  });

  const addDialog = createAddDialog(
    {
      dialog: query(doc, '#add-dialog'),
      form: query(doc, '#add-form'),
      input: query(doc, '#item-text'),
      error: query(doc, '#item-text-error'),
      cancelButton: query(doc, '#cancel-button'),
    },
    {
      onAdd: (text) => {
        store.dispatch({ type: 'add', id: crypto.randomUUID(), text });
        announce(`Added “${text}”.`);
      },
    },
  );

  const toolbar = createToolbar(
    {
      undoButton: query(doc, '#undo-button'),
      deleteButton: query(doc, '#delete-button'),
      addButton: query(doc, '#add-button'),
    },
    {
      onUndo: () => {
        if (!canUndo(store.getState())) {
          return;
        }
        store.dispatch({ type: 'undo' });
        announce('Last change undone.');
      },
      onDeleteSelection: deleteSelection,
      onOpenAdd: () => addDialog.open(),
    },
  );

  store.subscribe(render);
  render();

  function render(): void {
    const state = store.getState();
    listView.render(state);
    toolbar.render(state);
  }
}

function query<T extends Element>(doc: Document, selector: string): T {
  const element = doc.querySelector<T>(selector);
  if (!element) {
    throw new Error(`Required element not found: ${selector}`);
  }
  return element;
}
