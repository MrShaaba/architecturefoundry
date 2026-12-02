import test from 'node:test';
import assert from 'node:assert/strict';
import { DiagramStore, createNode, exampleDiagram, parseDiagram, serializeDiagram, validateDiagram } from '../dist/model.js';
const edge = (from, to, id = 'new-edge') => ({ id, from: { nodeId: from, portId: 'out' }, to: { nodeId: to, portId: 'in' } });
test('sample has two validated typed connections and lossless versioned round trip', () => {
  const example = exampleDiagram(); validateDiagram(example);
  assert.equal(example.edges.length, 2); assert.deepEqual(parseDiagram(serializeDiagram(example)), example);
});
test('incompatible connection does not mutate the document or create undo history', () => {
  const store = new DiagramStore(exampleDiagram()); const before = store.snapshot;
  assert.throws(() => store.connect(edge('source', 'sink')), /number to text/);
  assert.deepEqual(store.snapshot, before); assert.equal(store.canUndo, false);
});
test('valid connection accepted; repeated occupied input rejected atomically', () => {
  const graph = exampleDiagram(); graph.edges = []; const store = new DiagramStore(graph);
  store.connect(edge('source', 'transform')); assert.equal(store.snapshot.edges.length, 1);
  const before = store.snapshot; assert.throws(() => store.connect(edge('source', 'transform', 'other')), /already has/);
  assert.deepEqual(store.snapshot, before);
});
test('undo and redo restore coordinates and labels precisely', () => {
  const store = new DiagramStore(exampleDiagram()); const original = store.snapshot;
  store.updateNode('source', { label: 'Moved source', x: 133.5, y: 42 }); const moved = store.snapshot;
  store.undo(); assert.deepEqual(store.snapshot, original); store.redo(); assert.deepEqual(store.snapshot, moved);
});
test('delete removes incident edges and undo restores full graph', () => {
  const store = new DiagramStore(exampleDiagram()); const before = store.snapshot;
  store.removeNode('transform'); assert.equal(store.snapshot.nodes.length, 2); assert.equal(store.snapshot.edges.length, 0);
  store.undo(); assert.deepEqual(store.snapshot, before);
});
test('new edit after undo discards redo history; invalid edits preserve it', () => {
  const store = new DiagramStore(exampleDiagram()); store.renameDiagram('Second'); store.undo();
  assert.throws(() => store.renameDiagram(' '), /title/); assert.equal(store.canRedo, true);
  store.renameDiagram('Third'); assert.equal(store.canRedo, false);
});
test('reject dangling node, missing port and reversed directions', () => {
  for (const mutate of [g => g.edges[0].to.nodeId = 'missing', g => g.edges[0].to.portId = 'missing', g => g.edges[0].from.portId = 'in']) {
    const graph = exampleDiagram(); mutate(graph); assert.throws(() => parseDiagram(JSON.stringify(graph)), /missing/);
  }
});
test('reject unsupported schema, malformed JSON, invalid IDs, duplicate nodes and nonfinite positions', () => {
  assert.throws(() => parseDiagram('{'), /valid JSON/);
  for (const mutate of [g => g.version = 2, g => g.nodes[0].id = '<script>', g => g.nodes.push(g.nodes[0]), g => g.nodes[0].x = null, g => g.nodes[0].y = -1]) {
    const graph = exampleDiagram(); mutate(graph); assert.throws(() => parseDiagram(JSON.stringify(graph)));
  }
});
test('source inputs, sink outputs, unknown port types and self loops are invalid', () => {
  for (const mutate of [g => g.nodes[0].inputs = { in: 'number' }, g => g.nodes[2].outputs = { out: 'text' }, g => g.nodes[0].outputs.out = 'object', g => { g.nodes[1].outputs.out = 'number'; g.edges = [edge('transform', 'transform')]; }]) {
    const graph = exampleDiagram(); mutate(graph); assert.throws(() => validateDiagram(graph));
  }
});
test('returned snapshots, imported object and command inputs cannot mutate internal state', () => {
  const original = exampleDiagram(); const store = new DiagramStore(original); original.title = 'Changed externally';
  const snapshot = store.snapshot; snapshot.nodes[0].label = 'Changed externally';
  const node = createNode('new', 'source', 'New'); store.addNode(node); node.label = 'Changed externally';
  assert.equal(store.snapshot.title, 'Instrument readings'); assert.equal(store.snapshot.nodes[0].label, 'Read sensor'); assert.equal(store.snapshot.nodes.at(-1).label, 'New');
});
test('document replacement is validated, undoable, and cannot overwrite good state on failure', () => {
  const store = new DiagramStore(exampleDiagram()); const original = store.snapshot;
  store.replace({ version: 1, title: 'Empty', nodes: [], edges: [] }); store.undo(); assert.deepEqual(store.snapshot, original);
  assert.throws(() => store.replace({ version: 9 })); assert.deepEqual(store.snapshot, original);
});
test('remove edge, add node, rename and coordinate constraints', () => {
  const store = new DiagramStore(exampleDiagram()); store.removeEdge('edge-1'); assert.equal(store.snapshot.edges.length, 1);
  store.addNode(createNode('bool', 'source', 'Boolean feed', 'boolean', 'boolean')); store.renameDiagram(' Test diagram ');
  assert.equal(store.snapshot.title, 'Test diagram'); assert.equal(store.snapshot.nodes.at(-1).outputs.out, 'boolean');
  assert.throws(() => store.updateNode('bool', { label: 'Boolean feed', x: Infinity, y: 0 }), /finite/);
  assert.throws(() => store.removeEdge('missing'), /no longer exists/);
});
test('input size and graph size limits reject excessive documents', () => {
  assert.throws(() => parseDiagram(' '.repeat(2_000_001)), /2 MB/);
  const graph = exampleDiagram(); graph.nodes = Array.from({length:201}, (_,i) => createNode(`node-${i}`, 'source', 'Source'));
  assert.throws(() => validateDiagram(graph), /200 nodes/);
});

test('import replacement removes previous extension fields instead of merging documents', () => {
  const original = exampleDiagram(); original.extensionNote = 'old annotation';
  const store = new DiagramStore(original); const replacement = { version: 1, title: 'Replacement', nodes: [], edges: [] };
  store.replace(replacement); assert.deepEqual(store.snapshot, replacement); store.undo(); assert.deepEqual(store.snapshot, original);
});
