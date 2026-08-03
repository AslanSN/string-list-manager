# ADR-0003 — Add flow in a modal dialog (design fidelity)

**Status:** accepted

## Context

The statement requires "a text input where the user can write". The Adobe XD design
has two artboards (captures in `docs/design/`): the main screen shows no inline
input — only the list and the ADD / DELETE / undo buttons — and a second artboard
shows the add form as a modal near the top of the viewport ("Add item to list",
an input with a "Type the text here..." placeholder, ADD/CANCEL).

## Decision

Follow the design: ADD opens the dialog. Implemented with the native `<dialog>`
element, which provides focus trapping, Escape handling and focus restoration for
free — a hand-rolled modal would reimplement all three, worse. An inline input
would save one click per entry and suit rapid entry better; fidelity to the
provided design won, and the trade-off is explicit. The keyboard cost is softened:
ADD autofocuses the input, Enter confirms, and focus returns to ADD on close.

Two deliberate deviations from the mock, both visible on purpose:

- Real copy instead of lorem ipsum (placeholder text is not shippable content).
- A check mark on selected items, so selection is not conveyed by color alone
  (WCAG 1.4.1).

## Consequences

- The placeholder complements — never replaces — the (visually hidden) label.
- jsdom does not implement `<dialog>` methods yet, so integration tests carry a
  small shim; Playwright covers the real behaviour.
