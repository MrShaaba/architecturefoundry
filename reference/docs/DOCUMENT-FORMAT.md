# DiagramFoundry version-1 document

The browser imports and exports a JSON object containing `version: 1`, a nonempty `title`, a `nodes` array and an `edges` array. [Runnable example](../examples/diagram.json) contains the initial instrument-reading process. It is synthetic and unrelated to any real instrument.

Each node has a stable `id`, a `kind` (`source`, `transform`, or `sink`), a nonempty `label`, finite `x` and `y` coordinates, and `inputs`/`outputs` maps from port names to `number`, `text`, or `boolean`. Sources have no input ports; sinks have no output ports. Imported nodes may have up to eight ports in each direction; the add-step interface creates one port per applicable direction. The inspector edits labels and positions. Port definitions can be changed by editing the exported document and importing a valid replacement.

Each edge has a stable `id` plus `from` and `to` endpoints. Each endpoint contains `nodeId` and `portId`. The source endpoint must name an output and the destination must name an input of the same type. Every input has at most one incoming connection. Output fan-out is allowed. Self-connections are rejected. Longer cycles are permitted: this application draws a process graph and does not execute it or infer execution semantics.

IDs start with an ASCII letter and may contain letters, digits, hyphens and underscores, up to 64 characters. Titles are limited to 100 characters; node labels to 80. Coordinates are bounded by x=0–2000 and y=0–1400. Documents allow at most 200 nodes and 400 connections. Imports are limited to 2 MB in the browser and two million characters in the pure parser. Unknown document versions, invalid IDs, duplicate IDs, missing endpoints, mismatched ports and invalid coordinates fail before state changes.

Undo/redo holds at most 100 document snapshots in memory. A new valid edit clears redo history; an invalid edit does not. Node deletion removes incident connections atomically. Imported replacements and loading the sample are also undoable. Exported documents contain current graph state only, without editing history.

Browser persistence uses the localStorage key `diagramfoundry.v1`. Invalid saved data is retained and a warning is displayed while the synthetic sample is shown. A subsequent user edit saves the current valid document. Storage failures leave edits in memory and prompt an export; browser-local persistence is not a backup or synchronization service.
