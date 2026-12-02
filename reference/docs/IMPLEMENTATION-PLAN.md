# DiagramFoundry implementation plan

Prepared 2026-11-25. Implementation: **pending**. Application validation: **pending**. Evaluation approval: **pending**. These are proposed designs and acceptance targets, not measured results.

## Design

Define a typed graph model separately from SVG rendering. All edits pass through validated commands with reversible operations; port compatibility and graph invariants live in a pure validator. Persist a versioned JSON document with stable IDs and explicit positions.

Primary language: TypeScript. Implement the domain logic independently. Record dependency names, versions and licences when selected; no dependencies have been installed.

## Small first working slice

A minimal local editor has source, transform and sink nodes, typed ports, connect/delete actions, undo/redo and JSON save/reload. Fixed starting coordinates keep automatic layout outside M1.

[synthetic-example.json](synthetic-example.json) is a hand-authored fictional input specification, not an implemented API contract or a passing test. Use only synthetic data for this portfolio preparation. Keep any generator truth separate from estimator inputs.

## Six milestone deliverables

These details supplement the six milestones in [ROADMAP.md](../ROADMAP.md). All six remain pending; the original roadmap is retained.

### M1: Build a small graph editor with typed ports, validation, undo and save/reload.

Build: Implement the typed graph, command history, minimal editor and versioned persistence.

Validation criteria: Accept the two saved edges and reject number-to-text without mutation. Undo/redo restores graph and coordinates exactly; reload preserves IDs and rejects dangling edges.

Evidence required: saved synthetic inputs, exact run command, expected and actual results, and limitations. Status: **pending**.

### M2: Nested processes and edge routing

Build: Support nested process boundaries, exposed ports and obstacle-aware orthogonal routes.

Validation criteria: Edges cross containers only via exposed ports. Routes avoid node interiors on saved cases; impossible routes produce a diagnostic instead of a misleading line.

Evidence required: saved synthetic inputs, exact run command, expected and actual results, and limitations. Status: **pending**.

### M3: Stable incremental layout

Build: Add deterministic incremental layout with pinned nodes and movement penalties.

Validation criteria: An inserted branch leaves pinned nodes fixed. Measure total and maximum displacement for unchanged nodes against a full-layout baseline; repeat runs yield identical coordinates.

Evidence required: saved synthetic inputs, exact run command, expected and actual results, and limitations. Status: **pending**.

### M4: Reusable modules and interface validation

Build: Introduce reusable module definitions, instance bindings and interface versions.

Validation criteria: Changing a module port marks incompatible instances with actionable errors. Recursive module cycles are rejected or handled by an explicitly documented rule; valid exports remain type-correct.

Evidence required: saved synthetic inputs, exact run command, expected and actual results, and limitations. Status: **pending**.

### M5: Structural diff and conflict-aware merging

Build: Compute structural diffs and merge parallel graph edits using stable IDs.

Validation criteria: Disjoint edits merge; delete-versus-connect and competing port changes remain explicit conflicts. A resolved merge passes the graph validator and preserves command history provenance.

Evidence required: saved synthetic inputs, exact run command, expected and actual results, and limitations. Status: **pending**.

### M6: Large diagrams and accessible exports

Build: Benchmark generated large graphs and export navigable, labelled representations.

Validation criteria: Measure validation, layout and interaction latency with node/edge counts. Verify keyboard edit paths and semantic reading order in exported SVG/HTML; preserve graph data separately from presentation.

Evidence required: saved synthetic inputs, exact run command, expected and actual results, and limitations. Status: **pending**.

## Build status — 2026-11-25

The proposal above is retained as design history. M1 now has a native-language implementation; see the latest [README](../README.md) additions for executed checks, commands and bounded capabilities. M2–M6 and evaluation approval remain pending.

## M2 implementation update — 2026-12-02

M1 and M2 are implemented. Nested processes, typed exposed ports, subtree editing and obstacle-aware orthogonal routing are available in the browser editor. The saved nested, invalid-boundary and blocked-route examples make success and failure reproducible. Real browser checks now cover pointer, keyboard, persistence, import/export and mobile behavior. M3–M6 remain planned. See [RELEASE-NOTES.md](../RELEASE-NOTES.md) for commands, format compatibility and bounds. Original milestone text above is historical and retained.
