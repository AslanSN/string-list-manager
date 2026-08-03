# ADR-0005 — Deliberate simplicity: what this repo does NOT use

**Status:** accepted

## Context

A review-oriented project invites technology showcasing. Every dependency and pattern
below was considered and rejected because it would not pay for itself at this size.
Documenting the "no" decisions matters as much as the "yes" ones.

## Decisions

| Rejected                                | Why                                                                                                                                                                                                                                                             |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Redux / redux-undo                      | `useReducer` + a 25-line store over a pure reducer covers 100% of the need. The 2022 version's redux-undo is where its undo bug came from (ADR-0004).                                                                                                           |
| RxJS                                    | There are no asynchronous streams here; wrapping click events in observables would be ceremony.                                                                                                                                                                 |
| styled-components / SASS                | In maintenance mode / unnecessary: CSS custom properties + native nesting cover tokens and theming with zero dependencies, and one stylesheet serves both apps.                                                                                                 |
| React Context                           | The component tree is two levels deep; props are more legible than a provider.                                                                                                                                                                                  |
| `memo` / `useMemo` / `useCallback`      | No measured re-render cost to save. Memoization without a measurement is speculative complexity.                                                                                                                                                                |
| Repositories / factories / DI container | No I/O to abstract, one implementation of everything. Patterns without a second consumer are decoration.                                                                                                                                                        |
| Virtualized list                        | Sensible from thousands of items; the spec is a manual list. The scrollable container is the honest scale answer.                                                                                                                                               |
| pnpm / bun                              | npm ships with Node: one less prerequisite for a reviewer cloning the repo. `npm ci` + native workspaces cover everything this monorepo needs, and CI caches npm out of the box. The install-speed payoff of pnpm/bun starts at a scale this repo doesn't have. |
| husky / commitlint                      | The CI gate is the enforcement point; git hooks are personal tooling and would add friction to a reviewer cloning the repo.                                                                                                                                     |

## Consequences

- Total runtime dependencies: `react` and `react-dom`, in one of the two apps.
- If scope grew (persistence, server sync, thousands of items), the seams to
  introduce these tools already exist — that, and not their presence, is the
  architecture claim.
