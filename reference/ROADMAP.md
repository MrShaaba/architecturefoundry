# DiagramFoundry roadmap

All milestones are **not started**. Finish one reviewable slice at a time. This is a multi-session research and engineering project; do not claim the whole project is complete after the first prototype.

## M1: Build a small graph editor with typed ports, validation, undo and save/reload.

- [ ] Define the inputs, expected behavior and limits for this milestone.
- [ ] Implement a runnable example and the required behavior.
- [ ] Demonstrate both a normal case and a meaningful failure or boundary case.
- [ ] Record commands, observed results and remaining gaps in README.md.

Acceptance: Build a small graph editor with typed ports, validation, undo and save/reload. The example runs locally from documented commands and its result is checked independently.

## M2: Nested processes and edge routing

- [ ] Define the inputs, expected behavior and limits for this milestone.
- [ ] Implement a runnable example and the required behavior.
- [ ] Demonstrate both a normal case and a meaningful failure or boundary case.
- [ ] Record commands, observed results and remaining gaps in README.md.

Acceptance: Demonstrate nested processes and edge routing on a saved reproducible scenario, preserve earlier behavior, and explain the tradeoffs.

## M3: Stable incremental layout

- [ ] Define the inputs, expected behavior and limits for this milestone.
- [ ] Implement a runnable example and the required behavior.
- [ ] Demonstrate both a normal case and a meaningful failure or boundary case.
- [ ] Record commands, observed results and remaining gaps in README.md.

Acceptance: Demonstrate stable incremental layout on a saved reproducible scenario, preserve earlier behavior, and explain the tradeoffs.

## M4: Reusable modules and interface validation

- [ ] Define the inputs, expected behavior and limits for this milestone.
- [ ] Implement a runnable example and the required behavior.
- [ ] Demonstrate both a normal case and a meaningful failure or boundary case.
- [ ] Record commands, observed results and remaining gaps in README.md.

Acceptance: Demonstrate reusable modules and interface validation on a saved reproducible scenario, preserve earlier behavior, and explain the tradeoffs.

## M5: Structural diff and conflict-aware merging

- [ ] Define the inputs, expected behavior and limits for this milestone.
- [ ] Implement a runnable example and the required behavior.
- [ ] Demonstrate both a normal case and a meaningful failure or boundary case.
- [ ] Record commands, observed results and remaining gaps in README.md.

Acceptance: Demonstrate structural diff and conflict-aware merging on a saved reproducible scenario, preserve earlier behavior, and explain the tradeoffs.

## M6: Large diagrams and accessible exports

- [ ] Define the inputs, expected behavior and limits for this milestone.
- [ ] Implement a runnable example and the required behavior.
- [ ] Demonstrate both a normal case and a meaningful failure or boundary case.
- [ ] Record commands, observed results and remaining gaps in README.md.

Acceptance: Demonstrate large diagrams and accessible exports on a saved reproducible scenario, preserve earlier behavior, and explain the tradeoffs.

## Validation throughout

Check graph invariants, undo/redo and round trips independently. Measure movement of unchanged nodes after edits.

## Scope discipline

Keep real-world operations simulated. Use synthetic or appropriately licensed inputs. Record incomplete work as incomplete; do not silently remove it from the roadmap. Benchmark against simple baselines before claiming improvements.

## Detailed acceptance criteria — 2026-11-25

The [implementation plan](docs/IMPLEMENTATION-PLAN.md) adds project-specific deliverables, boundary cases and evidence requirements for M1–M6 without replacing the milestones above. Implementation and evaluation approval remain **pending**. Use the saved synthetic example for the first slice; no milestone is complete yet.

## M1 implementation update — 2026-11-25

M1's typed graph model, editor controls, undo/redo, JSON round trip and local persistence are implemented. All 22 model/controller tests passed, including invalid connections without mutation and exact history restoration. Live browser layout and interaction verification remain pending because browser access was unavailable. M2–M6 and evaluation approval remain pending. See [README.md](README.md) for commands and limitations; the original milestones above are preserved.

## M2 implementation update — 2026-12-02

M1 and M2 are implemented. Nested processes, typed exposed ports, subtree editing and obstacle-aware orthogonal routing are available in the browser editor. The saved nested, invalid-boundary and blocked-route examples make success and failure reproducible. Real browser checks now cover pointer, keyboard, persistence, import/export and mobile behavior. M3–M6 remain planned. See [RELEASE-NOTES.md](RELEASE-NOTES.md) for commands, format compatibility and bounds. Original milestone text above is historical and retained.
