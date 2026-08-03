import { parseItemText } from '@string-list/domain';
import type { FormEvent, RefObject } from 'react';
import { useEffect, useRef, useState } from 'react';

interface AddItemDialogProps {
  open: boolean;
  /** The main card the dialog is visually anchored to (see the design). */
  cardRef: RefObject<HTMLElement | null>;
  onAdd: (text: string) => void;
  onClose: () => void;
}

/**
 * The add form lives in a native <dialog>: focus trapping, Escape handling
 * and focus restoration to the opener come from the platform. Validation
 * reuses the domain rule (parseItemText), so the UI can never disagree with
 * the reducer about what a valid entry is.
 */
export function AddItemDialog({ open, cardRef, onAdd, onClose }: AddItemDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  const [showError, setShowError] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (!open) {
      if (dialog.open) {
        dialog.close();
      }
      return;
    }
    if (!dialog.open) {
      dialog.showModal();
    }
    // showModal only honours the autofocus *attribute*, which React's
    // autoFocus prop does not render — focus explicitly instead.
    inputRef.current?.focus();

    // The design anchors the dialog to the CARD, not the viewport: its
    // centre sits on the card's top edge. The top layer cannot reference
    // another element's box from CSS cross-browser yet, so measure it.
    const anchorOverCard = () => {
      const cardTop = cardRef.current?.getBoundingClientRect().top;
      if (cardTop !== undefined) {
        dialog.style.marginTop = `${String(Math.max(16, cardTop - dialog.offsetHeight / 2))}px`;
      }
    };
    anchorOverCard();
    window.addEventListener('resize', anchorOverCard);
    return () => {
      window.removeEventListener('resize', anchorOverCard);
    };
  }, [open, cardRef]);

  // Fired by every way of closing, including Escape: reset and sync state.
  const handleClose = () => {
    setText('');
    setShowError(false);
    onClose();
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = parseItemText(text);
    if (!parsed.ok) {
      setShowError(true);
      inputRef.current?.focus();
      return;
    }
    onAdd(parsed.text);
    dialogRef.current?.close();
  };

  return (
    <dialog
      ref={dialogRef}
      className="dialog"
      aria-labelledby="add-dialog-title"
      onClose={handleClose}
    >
      <form onSubmit={handleSubmit} noValidate>
        <h2 className="dialog__title" id="add-dialog-title">
          Add item to list
        </h2>
        <div className="field">
          <label className="visually-hidden" htmlFor="item-text">
            Item text
          </label>
          <input
            ref={inputRef}
            className="field__input"
            id="item-text"
            name="text"
            type="text"
            autoComplete="off"
            placeholder="Type the text here..."
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              setShowError(false);
            }}
            aria-invalid={showError || undefined}
            aria-describedby={showError ? 'item-text-error' : undefined}
          />
          {showError && (
            <p className="field__error" id="item-text-error">
              The item cannot be empty.
            </p>
          )}
        </div>
        <div className="dialog__actions">
          <button type="submit" className="btn btn--primary">
            Add
          </button>
          <button
            type="button"
            className="btn btn--outline"
            onClick={() => dialogRef.current?.close()}
          >
            Cancel
          </button>
        </div>
      </form>
    </dialog>
  );
}
