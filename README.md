# String list manager

A small application to manage a list of text strings, built twice from one shared,
framework-agnostic domain core: once in **Vanilla TypeScript** (direct DOM) and once in
**React** — as the original challenge suggests. Same design, same accessibility contract,
same E2E suite for both.

> This repository is a from-scratch rewrite of a technical challenge I solved in 2022
> (that submission is preserved under the tag `legacy/2022-submission`). The challenge
> statement and design reference live in [`docs/REQUIREMENTS.md`](docs/REQUIREMENTS.md).

![App screenshot](docs/design/design-reference.png)

## What it does

- **Add** entries through a dialog. Empty or whitespace-only entries are rejected with
  an inline, announced error. _(mandatory)_
- **Select** one or several items — mouse or keyboard — and **delete** them. Delete is
  disabled while nothing is selected. _(mandatory + desirable multi-select)_
- **Double-click** an item to remove just that one. _(desirable)_
- **Undo** the last change with a dedicated button. Undo reverts the last _content_
  change (add/delete); selection clicks are deliberately not part of history. _(desirable)_

## Getting started

Requires Node ≥ 20.19 (see `.nvmrc`).

```bash
npm install

npm run dev:vanilla   # vanilla app on http://localhost:5173
npm run dev:react     # react app on http://localhost:5173

npm test              # unit + integration tests (Vitest)
npm run test:coverage # same, with the coverage gate (domain must stay ≥95/90)
npm run test:e2e      # Playwright E2E + accessibility gate against BOTH apps
                      # (first time: npx playwright install chromium)

npm run validate      # prettier --check + eslint + tsc
npm run verify        # validate + coverage + build + e2e — the full local gate
```

## Architecture

```
packages/domain    Pure domain core: validation, list state, selection, undo history.
                   Zero dependencies. Its tsconfig has NO "DOM" lib, so the domain/UI
                   boundary is enforced by the compiler, not by convention.
packages/styles    Design tokens + component styles shared by both UIs (one design,
                   one source of truth). Selected/disabled visuals key off ARIA
                   attributes, so a broken a11y state is also visibly broken.
apps/vanilla       Vite + TypeScript, no framework: static semantic HTML, a ~25-line
                   observable store around the domain reducer, small view modules,
                   keyed DOM reconciliation, event delegation.
apps/react         Vite + React 19: useReducer over the same domain reducer,
                   presentational components (ItemList, Toolbar, AddItemDialog).
e2e                One Playwright suite that runs against both apps (two projects,
                   two ports), always against the production build, plus axe-core
                   accessibility scans that fail on any WCAG A/AA violation.
```

The point of the split: **the rules of this app don't depend on the UI paradigm.**
"No empty entries", "no deletion without selection", "undo reverts the last content
change" are identical in both apps because they are written once, in
[`packages/domain`](packages/domain/src), as a pure reducer over immutable state.
Each UI is an adapter: vanilla subscribes a render function to a tiny store; React
feeds the same reducer to `useReducer`.

### Where DDD shows up (and where it deliberately doesn't)

- **Ubiquitous language** in the code: `Item`, selection, history — the terms of the
  problem statement.
- **Invariants live in the domain**: `parseItemText` is the single source of truth for
  the "no empty entries" rule; both the dialog validation and the reducer use it, so UI
  and domain can never disagree. Ids are stable and unique (`crypto.randomUUID` at the
  boundary — id generation is a side effect, so it doesn't happen inside the reducer).
- **Selection is modeled apart from content** (`Set<ItemId>` next to `items`, not an
  `isSelected` flag inside each item). That single modeling decision is what makes
  "undo ignores selection clicks" trivial instead of buggy.
- **No tactical-pattern ceremony**: no repositories, no factories, no DI container, no
  aggregates. This domain is a list of strings; those patterns would be decoration.
  See [ADR-0005](docs/adr/0005-deliberate-simplicity.md).

### SOLID, honestly

- **S** — each module has one reason to change: `item.ts` (validation), `list.ts`
  (state transitions), `reducer.ts` (history policy), each view file (one widget).
- **O** — behaviour is extended by adding actions to the reducer, not by modifying
  callers; both UIs consume the domain exclusively through its public entry point
  (deep imports are blocked by lint).
- **L** — not meaningfully exercised here: there are no subtype hierarchies. Claiming
  otherwise would be resume-driven documentation.
- **I** — small, focused interfaces: view callbacks (`onToggle`, `onRemove`, …) instead
  of passing the whole store around.
- **D** — the dependency arrow points one way: UIs depend on the domain; the domain
  depends on nothing (compiler-enforced, see above). Views depend on callback
  abstractions, not on the store.

## Testing strategy

| Level       | Tool                                          | What it protects                                                                                                                                                                                | Where                           |
| ----------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| Unit        | Vitest (node)                                 | Domain rules and edge cases: whitespace-only input, duplicates, unicode, unknown ids, undo with empty history, undo after multi-delete, add-after-undo, history cap                             | `packages/domain/src/*.test.ts` |
| Integration | Vitest (jsdom) + Testing Library + user-event | Each app wired for real: dialog flow, validation feedback, disabled states, multi-select delete, double click, undo, a keyboard-only session. The vanilla suite mounts the real `index.html`.   | `apps/*/src/*.test.ts(x)`       |
| E2E + a11y  | Playwright + axe-core                         | Real browser semantics (native `<dialog>`, Escape, focus restoration), the same user journeys against **both** production builds, long-text layout, and WCAG 2.x A/AA scans that fail the suite | `e2e/`                          |

Decisions worth defending:

- **Coverage gates only the domain** (95/90 thresholds; currently 100%). A global
  threshold over UI glue is a vanity metric; UI correctness is asserted by integration
  and E2E tests instead.
- **The domain was built test-first** (red → green per rule); tests are adversarial —
  they encode the inputs that would break a naive implementation (e.g. `'   '`,
  duplicate texts, undo with nothing to undo), not just happy paths.
- **No `data-testid` anywhere** — a contract test (`tests/conventions.test.ts`) fails
  if one appears. Every query goes through role + accessible name, so tests break when
  accessibility breaks.
- Tests written with Vitest, which exposes a Jest-compatible API (`describe/it/expect`,
  jest-dom matchers).

## Accessibility

- Semantic HTML first: `main`, `header`, `footer`, real `<button>`s, a real `<label>`,
  and a native `<dialog>` (focus trap, Escape and focus restoration come from the
  platform — no hand-rolled modal).
- The list is a WAI-ARIA **multiselect listbox**: `role="listbox"` +
  `aria-multiselectable`, options with `aria-selected` and a **roving tabindex**.
  Arrows/Home/End move focus, Space/Enter toggle selection, Delete removes the current
  selection, and focus is kept on a sensible neighbour after a deletion.
- Selection is not conveyed by color alone (check mark + `aria-selected`); disabled
  buttons are real `disabled` states; text sizes in `rem` so user zoom works;
  animations collapse under `prefers-reduced-motion`; contrast is AA (verified by axe,
  including the selected state).
- Action outcomes ("Added …", "Removed 2 items.", "Last change undone.") are announced
  through an `aria-live` status region.
- All of this is **gated**, not aspirational: axe scans run in CI on the empty state,
  a populated selected state, and the open dialog.

## UX details

Empty state with guidance; add dialog validates on submit and keeps focus in the field;
Delete/Undo disable when they would do nothing; long entries wrap (`overflow-wrap`)
inside a scrollable list, so a 400-character string cannot break the layout; the layout
is responsive down to small widths (`clamp`, flex wrap).

## Performance

Deliberately boring, and that's the point at this size:

- Vanilla renders by **keyed reconciliation** (`replaceChildren` moves existing nodes,
  it doesn't recreate them) with **event delegation** (a handful of listeners for the
  whole list, regardless of item count).
- React re-renders the whole card per action — at tens of items that costs
  microseconds, so there is **no `memo`/`useMemo`/`useCallback`**: memoizing without a
  measured cost is complexity with no return. The undo history is bounded (50
  snapshots) so memory can't grow without limit.
- Bundle honesty: the vanilla app ships **~2.3 kB** of gzipped JS, the React app
  ~62 kB. Same features — that trade-off is the real lesson of building both.

## Security

User input is treated as text, never as markup: the vanilla app writes items with
`textContent` (no `innerHTML` anywhere), React escapes by default, and both apps have a
test that injects `<img onerror=…>` and asserts it renders inert. No external requests,
no third-party runtime dependencies beyond React itself.

## Limitations & trade-offs

- **No persistence** — the statement doesn't ask for it. The natural seam exists (the
  domain state is a serializable value), but adding storage would be invented scope.
- **Undo is linear and bounded** (no redo): the design shows a single undo control;
  redo would add a history branch model the spec doesn't ask for.
- **Duplicates are allowed** — the statement doesn't forbid them, which is exactly why
  items have identity (ids) instead of being compared by text.
- The dialog-based add flow follows the reference design; an inline input would save a
  click, but fidelity to the provided design won ([ADR-0003](docs/adr/0003-add-dialog-design-fidelity.md)).
- jsdom still lacks `<dialog>` methods, so integration tests use a small documented
  shim; the real dialog is covered by Playwright.

## Architecture Decision Records

| ADR                                                    | Decision                                                                               |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| [0001](docs/adr/0001-typescript-in-the-vanilla-app.md) | TypeScript in the "Vanilla JS" app — vanilla means no framework, not no tooling        |
| [0002](docs/adr/0002-shared-domain-core.md)            | One shared domain core under two UIs                                                   |
| [0003](docs/adr/0003-add-dialog-design-fidelity.md)    | Add flow in a modal dialog (design fidelity)                                           |
| [0004](docs/adr/0004-undo-excludes-selection.md)       | Undo history excludes selection changes                                                |
| [0005](docs/adr/0005-deliberate-simplicity.md)         | What was deliberately NOT used (Redux, RxJS, styled-components, Context, memoization…) |
