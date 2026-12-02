# DiagramFoundry

Edit process diagrams with typed connections and layout that remains stable after changes.

Primary language: **TypeScript**. Status: planning scaffold; implementation has not started.

## Start here

Read [ROADMAP.md](ROADMAP.md). Source belongs in src/, checks in tests/, and design notes in docs/. No framework or dependencies have been installed.

## First working slice

Build a small graph editor with typed ports, validation, undo and save/reload.

## Difficult engineering work

- Nested processes and edge routing
- Stable incremental layout
- Reusable modules and interface validation
- Structural diff and conflict-aware merging
- Large diagrams and accessible exports

## Evidence and evaluation

Check graph invariants, undo/redo and round trips independently. Measure movement of unchanged nodes after edits.

This is a proposed independent project intended for several development sessions. The concept is not a claim of global uniqueness or evaluator approval. Write the implementation from scratch; record licenses and provenance for dependencies and any external data.

## Review description

Build a working prototype that demonstrates the first milestone, then extend it along the roadmap. Judge completion by the milestone acceptance checks, reproducible examples, and documented limitations.

## Preparation update — 2026-11-25

Implementation: **pending**. Evaluation approval: **pending**. See the [implementation plan](docs/IMPLEMENTATION-PLAN.md) for a bounded first slice, six concrete milestone deliverables and validation criteria. The accompanying [example](docs/synthetic-example.json) is entirely synthetic. No application code or application tests have been run.

## Runnable M1 — 2026-11-25

The original planning notes above are retained as history. M1 now has a working TypeScript model and local browser editor: source, transform and sink steps; number/text/boolean ports; checked connections; rename, drag, position and delete controls; undo/redo; versioned JSON import/export; and browser-local saving. The default three-step example is synthetic.

From this directory, with Node.js 22.23 or newer and npm:

```sh
npm ci
npm test
npm start
```

Open `http://127.0.0.1:4173`. Use `PORT=4174 npm start` if needed. The server binds only to loopback; `Ctrl+C` stops it. Build output and installed dependencies are ignored by Git.

Start with the sample, select a step to rename or reposition it, or add a new step using the left panel. Connect a source output to an unused input with the same type. Select an edge to remove it. Undo also restores deleted steps and imported documents. The browser keeps the current document between visits; export JSON to keep a portable copy. History itself is session-only and retains up to 100 edits.

[examples/diagram.json](examples/diagram.json) is a runnable version-1 document for import. The original planning fixture remains unchanged. See [document format](docs/DOCUMENT-FORMAT.md) for the current contract and constraints.

Validation: `npm test` passed **22 tests**: 14 model tests and 8 jsdom controller integration tests. `npm start` served HTML and both JavaScript modules with HTTP 200. Live browser access was unavailable (`The browser access host is unavailable`), so rendered layout, drag gestures and native file dialogs have **not** been browser-verified. DOM tests cover selection/editing, valid and invalid connections, add/delete, undo/redo, import retention and saved-document restoration.

M2–M6 and evaluation approval remain pending. This M1 editor does not execute processes, automatically arrange nodes, nest processes, merge concurrent edits or export accessible presentation formats. Connections use simple curved paths and can cross nodes. Browser storage can be cleared or unavailable; export before important changes. Import is limited to 2 MB, 200 nodes and 400 edges; each input accepts one connection. Repositioning can overlap steps deliberately.

Build dependencies: TypeScript 5.9.3 (Apache-2.0) and jsdom 31.0.1 (MIT, tests only), pinned transitively by package-lock.json. Browser runtime has no third-party dependency or network service. Domain implementation and all examples were written for this project.

## M2 implementation update — 2026-12-02

M1 and M2 are implemented. Nested processes, typed exposed ports, subtree editing and obstacle-aware orthogonal routing are available in the browser editor. The saved nested, invalid-boundary and blocked-route examples make success and failure reproducible. Real browser checks now cover pointer, keyboard, persistence, import/export and mobile behavior. M3–M6 remain planned. See [RELEASE-NOTES.md](RELEASE-NOTES.md) for commands, format compatibility and bounds. Original milestone text above is historical and retained.
