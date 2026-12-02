# DiagramFoundry M2 — 2026-12-02

A local browser editor for typed process diagrams. M1 and M2 are implemented; M3–M6 remain planned. This is AI-assisted personal development; no program approval is asserted.

## Run

From this directory, install Node.js and npm, then run:

```sh
npm ci
npm test
npm start
```

Open the localhost URL printed by the server. Select **Nested sample** to load the saved scenario, or import `examples/nested.json`. Add a process, choose it as the parent when adding a child, and connect through exposed boundary ports. Enlarge a process before adding children that would otherwise exceed its bounds.

For real browser checks, run `npm run test:browser`. The configuration uses installed Google Chrome on macOS, `DIAGRAMFOUNDRY_CHROME` when supplied, or Playwright Chromium (`npx playwright install chromium`).

## Behavior

- Processes contain steps or other processes. Moving or deleting a container affects its entire subtree in one undoable operation.
- Boundary ports enforce type and direction. External connections cannot bypass a process boundary; each input has one driver in its relevant scope.
- Orthogonal routes avoid sibling rectangles. Routing failures show a diagnostic and retain a selectable connection instead of drawing a misleading line through a blocker.
- JSON import/export, browser persistence, keyboard selection, undo/redo and mobile controls remain available.
- Imported fractional coordinates survive unrelated label edits. Dragging snaps the selected node to whole coordinates and translates descendants by the same delta.

## Data and limits

The reader accepts original version-1 documents and extends that schema with the `process` kind and optional `parentId`, `width`, and `height`. Older M1 readers do not understand new nested documents. Coordinates are absolute. Children must fit within their parent's inset; a process is 320–2200 units wide and 220–1600 units high. Documents are limited to 200 nodes and 400 edges. Each route search stops above 50,000 grid intersections. Rectangle comparisons tolerate 1e-9 units of floating-point boundary roundoff.

Routing is deterministic on a coordinate-compressed grid. It is not a global diagram-layout optimizer. Dense or overlapping arrangements can be unroutable and need manual edits. Process execution, incremental automatic layout, structural merging and accessible export formats remain future milestones. Browser storage is local to one browser origin; export JSON for a portable copy.

## Verification

The release checks cover model/controller behavior, round trips, nested boundaries, subtree moves/deletion, invalid imports and independent route geometry checks. A 1,000-offset regression covers fractional routing boundaries. Real Chrome tests cover pointer dragging, keyboard edits, undo/redo, reload, file download/import, failed import preservation, blocked-edge deletion and a 390-pixel viewport. See the portfolio release record for observed results.

`examples/invalid-boundary.json` must reject import without replacing the current graph. `examples/blocked-route.json` is valid data with an explicitly unroutable connection.
