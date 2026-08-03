# ADR-0001 — TypeScript in the "Vanilla JS" app

**Status:** accepted

## Context

The challenge asks for one implementation in "Vanilla JS" and one in React. The
position this portfolio targets lists TypeScript as a core requirement.

## Decision

Both apps (and the domain) are written in TypeScript, compiled with Vite. "Vanilla"
is read as _no framework or library for DOM and state management_ — the vanilla app
uses only the DOM standard API, and its shipped artifact is plain JavaScript.
TypeScript is build tooling, on the same level as a bundler or a minifier; it does
not change the runtime nature of the app.

## Consequences

- `strict` + `noUncheckedIndexedAccess` catch the exact class of bugs the 2022
  version had (indexing items by array position).
- If a reviewer insists on zero tooling, the argument is one command away: the
  `dist/` output of `apps/vanilla` **is** the vanilla JS deliverable (~2.3 kB gzip).
