import type { Item, ItemId } from '@string-list/domain';
import type { KeyboardEvent } from 'react';
import { useEffect, useRef, useState } from 'react';

interface ItemListProps {
  items: readonly Item[];
  selectedIds: ReadonlySet<ItemId>;
  onToggle: (id: ItemId) => void;
  onRemove: (id: ItemId) => void;
  onDeleteSelection: () => void;
}

/**
 * Multiselect listbox following the WAI-ARIA pattern: roving tabindex,
 * arrows move focus, Space/Enter toggle selection, Delete removes the
 * current selection and double click removes a single item.
 */
export function ItemList({
  items,
  selectedIds,
  onToggle,
  onRemove,
  onDeleteSelection,
}: ItemListProps) {
  // The roving-tabindex target is tracked by id, with the last known index as
  // fallback: if the active item survives a deletion it keeps the tabstop; if
  // it was the one deleted, the item at the same (clamped) position takes it.
  const [active, setActive] = useState<{ id: ItemId | null; index: number }>({
    id: null,
    index: 0,
  });
  const optionRefs = useRef(new Map<ItemId, HTMLLIElement>());
  const refocusAfterRemoval = useRef(false);

  const survivingIndex = items.findIndex((item) => item.id === active.id);
  const activeIndex =
    survivingIndex !== -1 ? survivingIndex : Math.min(active.index, Math.max(items.length - 1, 0));
  const activeItem = items[activeIndex];

  // After a removal initiated from inside the list (Delete key, double
  // click), the focused node may be gone: put focus back on the active item.
  useEffect(() => {
    if (refocusAfterRemoval.current) {
      refocusAfterRemoval.current = false;
      if (activeItem) {
        optionRefs.current.get(activeItem.id)?.focus();
      }
    }
  }, [items, activeItem]);

  if (items.length === 0) {
    return (
      <div className="list-box">
        <p className="list__empty">No items yet. Use “Add” to create the first one.</p>
      </div>
    );
  }

  const focusIndex = (index: number) => {
    const target = items[Math.max(0, Math.min(index, items.length - 1))];
    if (target) {
      optionRefs.current.get(target.id)?.focus();
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLLIElement>, index: number, id: ItemId) => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        focusIndex(index + 1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        focusIndex(index - 1);
        break;
      case 'Home':
        event.preventDefault();
        focusIndex(0);
        break;
      case 'End':
        event.preventDefault();
        focusIndex(items.length - 1);
        break;
      case ' ':
      case 'Enter':
        event.preventDefault();
        onToggle(id);
        break;
      case 'Delete':
        event.preventDefault();
        // Arm the refocus only if something will actually be removed; an
        // armed flag on a no-op would steal focus on the NEXT list change.
        if (selectedIds.size > 0) {
          refocusAfterRemoval.current = true;
        }
        onDeleteSelection();
        break;
    }
  };

  return (
    <div className="list-box">
      <ul className="list" role="listbox" aria-multiselectable="true" aria-label="Items">
        {items.map((item, index) => (
          <li
            key={item.id}
            ref={(node) => {
              if (node) {
                optionRefs.current.set(item.id, node);
              } else {
                optionRefs.current.delete(item.id);
              }
            }}
            role="option"
            className="list__option"
            aria-selected={selectedIds.has(item.id)}
            tabIndex={index === activeIndex ? 0 : -1}
            onClick={() => {
              setActive({ id: item.id, index });
              onToggle(item.id);
            }}
            onDoubleClick={() => {
              refocusAfterRemoval.current = true;
              onRemove(item.id);
            }}
            onFocus={() => {
              setActive({ id: item.id, index });
            }}
            onKeyDown={(event) => {
              handleKeyDown(event, index, item.id);
            }}
          >
            {item.text}
          </li>
        ))}
      </ul>
    </div>
  );
}
