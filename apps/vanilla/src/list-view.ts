import type { AppState, ItemId } from '@string-list/domain';

export interface ListViewCallbacks {
  onToggle(id: ItemId): void;
  onRemove(id: ItemId): void;
  onDeleteSelection(): void;
}

/**
 * Renders the multiselect listbox and implements its keyboard interaction
 * (roving tabindex, as in the WAI-ARIA listbox pattern): arrows move focus,
 * Space/Enter toggle selection, Delete removes the current selection.
 *
 * Items are rendered with textContent — never markup — so user input can
 * contain anything ("<script>…") without becoming HTML.
 */
export function createListView(
  listEl: HTMLUListElement,
  emptyEl: HTMLElement,
  callbacks: ListViewCallbacks,
) {
  let activeId: ItemId | null = null;
  let activeIndex = 0;

  listEl.addEventListener('click', (event) => {
    const option = optionFrom(event.target);
    if (option) {
      setActive(option);
      callbacks.onToggle(idOf(option));
    }
  });

  listEl.addEventListener('dblclick', (event) => {
    const option = optionFrom(event.target);
    if (option) {
      callbacks.onRemove(idOf(option));
    }
  });

  listEl.addEventListener('focusin', (event) => {
    const option = optionFrom(event.target);
    if (option) {
      setActive(option);
    }
  });

  listEl.addEventListener('keydown', (event) => {
    const option = optionFrom(event.target);
    if (!option) {
      return;
    }
    const options = allOptions();
    const index = options.indexOf(option);
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        options[index + 1]?.focus();
        break;
      case 'ArrowUp':
        event.preventDefault();
        options[index - 1]?.focus();
        break;
      case 'Home':
        event.preventDefault();
        options[0]?.focus();
        break;
      case 'End':
        event.preventDefault();
        options.at(-1)?.focus();
        break;
      case ' ':
      case 'Enter':
        event.preventDefault();
        callbacks.onToggle(idOf(option));
        break;
      case 'Delete':
        event.preventDefault();
        callbacks.onDeleteSelection();
        break;
    }
  });

  function render(state: AppState): void {
    const { items, selectedIds } = state.list;
    listEl.hidden = items.length === 0;
    emptyEl.hidden = items.length > 0;

    const existing = new Map(allOptions().map((option) => [idOf(option), option]));
    const focusWasInside = listEl.contains(listEl.ownerDocument.activeElement);

    const nodes = items.map((item) => {
      const node = existing.get(item.id) ?? createOption(item.id, item.text);
      node.setAttribute('aria-selected', String(selectedIds.has(item.id)));
      return node;
    });
    listEl.replaceChildren(...nodes);

    // Roving tabindex: exactly one option is tabbable. If the active item was
    // deleted, stay at the same position so keyboard flow is not thrown away.
    if (items.length === 0) {
      activeId = null;
      activeIndex = 0;
    } else if (items.some((item) => item.id === activeId)) {
      activeIndex = items.findIndex((item) => item.id === activeId);
    } else {
      activeIndex = Math.min(Math.max(activeIndex, 0), items.length - 1);
      activeId = items[activeIndex]?.id ?? null;
    }
    nodes.forEach((node) => {
      node.tabIndex = idOf(node) === activeId ? 0 : -1;
    });
    if (focusWasInside) {
      nodes.find((node) => node.tabIndex === 0)?.focus();
    }
  }

  function createOption(id: ItemId, text: string): HTMLLIElement {
    const node = listEl.ownerDocument.createElement('li');
    node.className = 'list__option';
    node.setAttribute('role', 'option');
    node.dataset['id'] = id;
    node.textContent = text;
    return node;
  }

  function allOptions(): HTMLLIElement[] {
    return [...listEl.querySelectorAll<HTMLLIElement>('[role="option"]')];
  }

  function setActive(option: HTMLLIElement): void {
    activeId = idOf(option);
    activeIndex = allOptions().indexOf(option);
  }

  function optionFrom(target: EventTarget | null): HTMLLIElement | null {
    return target instanceof Element ? target.closest<HTMLLIElement>('[role="option"]') : null;
  }

  function idOf(option: HTMLLIElement): ItemId {
    const id = option.dataset['id'];
    if (id === undefined) {
      throw new Error('List option rendered without an id');
    }
    return id;
  }

  return { render };
}
