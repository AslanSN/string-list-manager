const ZERO_WIDTH_SPACE = '\u200B';

/**
 * Pushes messages into an aria-live region so screen reader users hear the
 * outcome of actions (added / removed / undone). Repeating the same message
 * gets a zero-width suffix so assistive tech re-announces it.
 */
export function createAnnouncer(region: HTMLElement) {
  return function announce(message: string): void {
    region.textContent =
      region.textContent === message ? message + ZERO_WIDTH_SPACE : message;
  };
}
