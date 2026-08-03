# String list manager

> 🇪🇸 [Versión en español](README.es.md)

A small application to manage a list of text strings, built twice from one shared,
framework-agnostic domain core: once in **Vanilla TypeScript** (direct DOM) and once in
**React** — as the original challenge suggests. Same design, same accessibility
contract, same test suite for both.

> From-scratch rewrite of
> [the challenge I solved in 2022](https://github.com/AslanSN/Logitravel-Technical-Proof),
> which stays intact in its own repository so both can be read side by side as a
> before/after. Statement and design reference:
> [`docs/REQUIREMENTS.md`](docs/REQUIREMENTS.md).

![App screenshot](docs/design/design-reference.png)

## Live demos

- **Vanilla TS**: <https://string-list-vanilla.vercel.app>
- **React**: <https://string-list-react.vercel.app>

Both are deployed from `master` on every push (Vercel, one project per app).

## Reviewing this in ~30 minutes

Suggested order — everything else is supporting material:

1. [`packages/domain/src`](packages/domain/src) (~160 lines + tests): all business
   rules, and the undo model that fixes the 2022 version's conceptual bug.
2. One app end to end — [`apps/vanilla/src`](apps/vanilla/src) or
   [`apps/react/src`](apps/react/src) (~300 lines each) — then skim the other: they
   implement the same contract over the same domain.
3. [`tests/ui-behavior.ts`](tests/ui-behavior.ts): one behaviour spec that both apps
   must pass, including keyboard-only sessions and focus recovery.
4. [`e2e/`](e2e) + [`docs/adr/`](docs/adr): browser/a11y gates and the five decisions
   most likely to raise questions (each ADR is ~25 lines).
5. `git log --oneline` reads as the development story.

## Features vs. the statement

- **Add** entries through a dialog; empty or whitespace-only entries are rejected with
  an inline, announced error. _(mandatory)_
- **Select** one or several items — mouse or keyboard — and **delete** them; Delete is
  disabled while nothing is selected. _(mandatory + desirable multi-select)_
- **Double-click** an item to remove just that one. _(desirable)_
- **Undo** the last change with a dedicated button. Undo reverts the last _content_
  change; selection clicks are deliberately not history
  ([ADR-0004](docs/adr/0004-undo-excludes-selection.md)). _(desirable)_

## Getting started

Requires Node ≥ 20.19 (see `.nvmrc`).

```bash
npm install

npm run dev:vanilla   # or dev:react
npm test              # unit + integration (Vitest)
npm run test:coverage # + coverage gate (domain must stay ≥95/90; currently 100%)
npm run test:e2e      # Playwright E2E + a11y gate, both apps, Chromium + Firefox
                      # (first time: npx playwright install chromium firefox)
npm run verify        # the full local gate: validate + coverage + build + e2e
```

## Architecture

```
packages/domain    Pure domain core: validation, list state, selection, undo.
                   Zero dependencies; its tsconfig has no "DOM" lib, so the
                   domain/UI boundary is compiler-enforced, not a convention.
packages/styles    Tokens + component CSS shared by both UIs. State visuals key
                   off ARIA attributes: a broken a11y state is visibly broken.
apps/vanilla       No framework: static semantic HTML, a ~25-line observable
                   store, small view modules, keyed DOM reconciliation,
                   event delegation. ~2.3 kB of gzipped JS.
apps/react         React 19: useReducer over the SAME domain reducer,
                   three presentational components. ~62 kB gzipped.
e2e                One Playwright suite for both apps (production builds),
                   plus axe-core scans that fail on any WCAG A/AA violation.
```

The core claim: **the rules of this app don't depend on the UI paradigm.** They are
written once as a pure reducer over immutable state; each UI is an adapter. What
differs between the two apps is only rendering and event wiring — which is the
interesting comparison the challenge invites
([ADR-0002](docs/adr/0002-shared-domain-core.md)).

**DDD, where it earns its place:** invariants live in the domain (`parseItemText` is
the single source of truth for "no empty entries" — dialog and reducer both use it);
selection is modeled apart from content (a `Set<ItemId>` beside the items, not a flag
inside them — that one decision is what makes "undo ignores selection" trivial);
ids are generated at the boundary because side effects don't belong in the reducer.
No repositories, factories or DI containers: for a list of strings those would be
decoration ([ADR-0005](docs/adr/0005-deliberate-simplicity.md)).

**SOLID, honestly:** single responsibility per module (validation / transitions /
history policy / one widget per view file); extension by adding reducer actions;
small callback interfaces instead of passing stores around; dependencies point one
way only (UI → domain, compiler-enforced; deep imports blocked by lint). LSP is not
meaningfully exercised — there are no subtype hierarchies, and claiming otherwise
would be resume-driven documentation.

## Testing

| Level       | Tool                             | Protects                                                                                                                                                          |
| ----------- | -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit        | Vitest (node)                    | Domain rules, built test-first: whitespace-only input, duplicates, unknown ids, undo with empty history, undo after multi-delete, add-after-undo, history cap     |
| Integration | Vitest (jsdom) + Testing Library | One shared behaviour spec both apps must pass: dialog flow, validation, disabled states, multi-delete, double click, undo, keyboard-only sessions, focus recovery |
| E2E + a11y  | Playwright + axe-core            | Real `<dialog>`/focus semantics in Chromium **and** Firefox, both production builds, plus WCAG A/AA scans on empty, populated-selected and dialog-open states     |

- **Coverage gates only the domain** (95/90; currently 100%). A global threshold over
  UI glue is a vanity metric — UI correctness is asserted behaviourally instead.
- **No `data-testid` anywhere** (enforced by `tests/conventions.test.ts`): every query
  goes through role + accessible name, so tests fail when accessibility fails.
- The second E2E engine paid for itself immediately: Firefox keeps focus on disabled
  buttons instead of dropping it to `<body>`, which shaped the focus-recovery code.

## Accessibility & UX

- Semantic HTML and a native `<dialog>` (platform focus trap, Escape, focus
  restoration). The list is a WAI-ARIA multiselect listbox with roving tabindex:
  arrows/Home/End move focus, Space/Enter toggle, Delete removes the selection.
- Focus is never stranded: deletions refocus a surviving neighbour, and when nothing
  sensible remains (list emptied, a button disabled itself), focus recovers to Add.
- Selection isn't color-only (check mark + `aria-selected`); outcomes are announced
  via `aria-live`; sizes in `rem` (zoom-safe); `prefers-reduced-motion` respected;
  long entries wrap inside the scrollable list instead of breaking layout.

## Security

User input is text, never markup: `textContent` in vanilla, React's default escaping,
no `innerHTML` in production code — plus a test in both apps that injects
`<img onerror=…>` and asserts it renders inert. Runtime dependencies: `react` and
`react-dom`, only in the React app.

## Limitations & trade-offs

- **No persistence** and **no redo** — neither is asked for; the seams exist (state is
  a serializable value, history is already a stack).
- **Duplicates are allowed** — the statement doesn't forbid them; that's exactly why
  items have ids instead of being compared by text.
- The add flow lives in a modal per the reference design; an inline input would save a
  click ([ADR-0003](docs/adr/0003-add-dialog-design-fidelity.md)).
- jsdom lacks `<dialog>` methods, so integration tests carry a small documented shim;
  Playwright covers the real element.

## Development process

I first solved this challenge by hand in 2022. Rather than repeat myself, this
rewrite shows how I deliver software today: an AI-augmented workflow (Claude Code)
under my direction — I set the architecture, the quality gates and the acceptance
criteria; every decision is documented in the ADRs and I can defend each one. The
commit trailers reflect this transparently. The testing strategy mirrors the one I
built and ran in production with my last team.

## Architecture Decision Records

| ADR                                                    | Decision                                                                        |
| ------------------------------------------------------ | ------------------------------------------------------------------------------- |
| [0001](docs/adr/0001-typescript-in-the-vanilla-app.md) | TypeScript in the "Vanilla JS" app — vanilla means no framework, not no tooling |
| [0002](docs/adr/0002-shared-domain-core.md)            | One shared domain core under two UIs                                            |
| [0003](docs/adr/0003-add-dialog-design-fidelity.md)    | Add flow in a modal dialog (design fidelity)                                    |
| [0004](docs/adr/0004-undo-excludes-selection.md)       | Undo history excludes selection changes                                         |
| [0005](docs/adr/0005-deliberate-simplicity.md)         | What was deliberately NOT used                                                  |
