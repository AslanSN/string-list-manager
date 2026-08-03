# ADR-0002 — One shared domain core under two UIs

**Status:** accepted

## Context

Two implementations of the same behaviour invite divergence: two validation rules,
two undo semantics, double the bug surface. The challenge's rules (no empty entries,
no delete without selection, undo) are UI-independent.

## Decision

All business rules live in `packages/domain`: a pure reducer over immutable state,
with zero dependencies and a tsconfig that excludes the DOM lib (so importing
`document` in the domain is a compile error). The vanilla app wraps it in a ~25-line
observable store; the React app passes it to `useReducer`.

An alternative — two fully self-contained apps — was rejected: it demonstrates
copy-paste, not architecture. The challenge's own framing ("same app, two stacks")
is precisely the argument for a domain/UI separation.

## Consequences

- Domain logic is written, tested and reviewed once (100% coverage, gated at 95/90).
- The two UIs are honest paradigm showcases: what differs between them is _only_
  rendering and event wiring, which is the interesting comparison.
- Cost: npm workspaces. Accepted — three `package.json` files and zero runtime
  overhead.
