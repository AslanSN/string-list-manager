import '@testing-library/jest-dom/vitest';

/*
 * jsdom (v30) ships HTMLDialogElement without showModal/close and without the
 * UA rule that hides closed dialogs. This shim reproduces just the spec
 * behaviour the apps rely on (open state, autofocus, close event, focus
 * restoration) so integration tests can exercise the add-item flow. The real
 * dialog implementation is covered end-to-end by Playwright in a browser.
 */
if (typeof HTMLDialogElement !== 'undefined' && !HTMLDialogElement.prototype.showModal) {
  let previouslyFocused: HTMLElement | null = null;

  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.open = true;
    this.querySelector<HTMLElement>('[autofocus]')?.focus();
  };

  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement, returnValue?: string) {
    if (returnValue !== undefined) {
      this.returnValue = returnValue;
    }
    this.open = false;
    previouslyFocused?.focus();
    previouslyFocused = null;
    this.dispatchEvent(new Event('close'));
  };

  const uaStyle = document.createElement('style');
  uaStyle.textContent = 'dialog:not([open]) { display: none; }';
  document.head.append(uaStyle);
}
