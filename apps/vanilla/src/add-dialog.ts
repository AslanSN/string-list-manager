import { parseItemText } from '@string-list/domain';

export interface AddDialogElements {
  dialog: HTMLDialogElement;
  form: HTMLFormElement;
  input: HTMLInputElement;
  error: HTMLElement;
  cancelButton: HTMLButtonElement;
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
  const { dialog, form, input, error, cancelButton } = elements;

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
  });

  function open(): void {
    dialog.showModal();
  }

  function showError(): void {
    error.hidden = false;
    input.setAttribute('aria-invalid', 'true');
    input.focus();
  }

  function clearError(): void {
    error.hidden = true;
    input.removeAttribute('aria-invalid');
  }

  return { open };
}
