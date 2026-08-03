# ADR-0003 — Add flow in a modal dialog (design fidelity)

**Status:** accepted

## Context

The statement requires "a text input where the user can write". The provided Adobe XD
design shows no inline input: the main card has only the list and the ADD / DELETE /
undo buttons, and the add form ("Add item to list", input, ADD/CANCEL) lives in a
modal. The XD share link may no longer resolve; the capture in `docs/design/` is the
reference.

## Decision

Follow the design: ADD opens a dialog with the input. Implemented with the native
`<dialog>` element, which provides focus trapping, Escape handling and focus
restoration for free — a hand-rolled modal would reimplement all three, worse.

Two deliberate deviations from the mock, both documented:

- Real copy instead of lorem ipsum (placeholder text is not shippable content).
- A check mark on selected items, so selection is not conveyed by color alone
  (WCAG 1.4.1).

## Consequences

- An inline input would save one click per entry; fidelity to the provided design was
  prioritized, and the trade-off is explicit.
- jsdom does not implement `<dialog>` methods yet, so integration tests carry a small
  shim; Playwright covers the real behaviour.
