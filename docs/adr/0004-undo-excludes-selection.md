# ADR-0004 — Undo history excludes selection changes

**Status:** accepted

## Context

The statement asks to "undo at least the last change made". The naive implementation
(wrap the whole state in a generic undo container, as the 2022 version did with
redux-undo) records every selection click, so pressing Undo often just un-highlights
an item — surprising and useless.

## Decision

"Change" is interpreted as a change to the _content_ of the list. The domain records
a history snapshot only when `items` actually changes (add, delete, multi-delete);
`toggleSelection` never touches history. After an undo, the selection is pruned to
the ids that exist in the restored list. History is capped at 50 snapshots to bound
memory; no-op actions (invalid add, delete without selection) record nothing.

## Consequences

- Undo always reverts something the user perceives as a change. The behaviour is
  pinned by tests in both the domain and both UIs ("undo restores a deletion, not
  the selection clicks made in between").
- No redo: the design shows a single undo control, and a redo branch model is scope
  the statement doesn't ask for.
