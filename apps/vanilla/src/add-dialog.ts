import { parseItemText } from '@string-list/domain';

export interface AddDialogElements {
  dialog: HTMLDialogElement;
  form: HTMLFormElement;
  input: HTMLInputElement;
  error: HTMLElement;
  cancelButton: HTMLButtonElement;
  /** The main card the dialog is visually anchored to (see the design). */
  card: HTMLElement;
}

export interface AddDialogCallbacks {
  onAdd(text: string): void;
}

/**
 * The add form lives in a native <dialog>: focus trapping, Escape handling
 * and focus restoration to the opener come from the platform, not from
 * custom code. Validation reuses the domain rule (parseItemText), so the UI
 * can never disagree with the reducer about what a valid entry is.
 */
export function createAddDialog(elements: AddDialogElements, callbacks: AddDialogCallbacks) {
  const { dialog, form, input, error, cancelButton, card } = elements;

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const parsed = parseItemText(input.value);
    if (!parsed.ok) {
      showError();
      return;
    }
    callbacks.onAdd(parsed.text);
    dialog.close();
  });

  cancelButton.addEventListener('click', () => dialog.close());

  input.addEventListener('input', clearError);

  dialog.addEventListener('close', () => {
    input.value = '';
    clearError();
    dialog.ownerDocument.defaultView?.removeEventListener('resize', anchorOverCard);
  });

  function open(): void {
    dialog.showModal();
    anchorOverCard();
    dialog.ownerDocument.defaultView?.addEventListener('resize', anchorOverCard);
  }

  // The design anchors the dialog to the CARD, not the viewport: its centre
  // sits on the card's top edge. The top layer cannot reference another
  // element's box from CSS cross-browser yet, so measure when it opens.
  function anchorOverCard(): void {
    const top = card.getBoundingClientRect().top - dialog.offsetHeight / 2;
    dialog.style.marginTop = `${String(Math.max(16, top))}px`;
  }

  // aria-describedby is toggled with the message: a permanent reference would
  // make screen readers describe the field with the error before any mistake
  // (hidden nodes still contribute to accessible descriptions).
  function showError(): void {
    error.hidden = false;
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', error.id);
    input.focus();
  }

  function clearError(): void {
    error.hidden = true;
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
  }

  return { open };
}
