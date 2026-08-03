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
  const [activeIndex, setActiveIndex] = useState(0);
  const optionRefs = useRef(new Map<ItemId, HTMLLIElement>());
  const refocusAfterChange = useRef(false);

  // When items were deleted from the keyboard, the focused node is gone:
  // put focus back on the option at the same (clamped) position.
  const clampedIndex = Math.min(activeIndex, Math.max(items.length - 1, 0));
  useEffect(() => {
    if (refocusAfterChange.current) {
      refocusAfterChange.current = false;
      const active = items[clampedIndex];
      if (active) {
        optionRefs.current.get(active.id)?.focus();
      }
    }
  }, [items, clampedIndex]);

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
        refocusAfterChange.current = true;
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
            tabIndex={index === clampedIndex ? 0 : -1}
            onClick={() => {
              setActiveIndex(index);
              onToggle(item.id);
            }}
            onDoubleClick={() => onRemove(item.id)}
            onFocus={() => setActiveIndex(index)}
            onKeyDown={(event) => handleKeyDown(event, index, item.id)}
          >
            {item.text}
          </li>
        ))}
      </ul>
    </div>
  );
}
