import test from 'node:test';
import assert from 'node:assert/strict';
import { DiagramStore, createNode, nestedExample, parseDiagram, serializeDiagram, validateDiagram } from '../dist/model.js';
import { routeEdge } from '../dist/routing.js';

// Independent test oracle: sample every integer-coordinate point of each axis-aligned
// segment. Fixtures use integer dimensions; production router uses interval tests.
function verifyRoute(route, forbidden) {
  assert.equal(route.diagnostic, undefined);
  assert.ok(route.points.length >= 2);
  for (let i = 1; i < route.points.length; i++) {
    const a = route.points[i - 1], b = route.points[i];
    assert.ok(a.x === b.x || a.y === b.y, 'orthogonal segment');
    const length = Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
    for (let j = 0; j <= length * 2; j++) {
      const t = length ? j / (length * 2) : 0;
      const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
      for (const r of forbidden) assert.ok(!(x > r.x && x < r.x + r.width && y > r.y && y < r.y + r.height), `segment enters obstacle ${JSON.stringify(r)}`);
    }
  }
}
test('nested sample round trips and all internal/external edges route without crossing sibling interiors', () => {
  const graph = nestedExample(); validateDiagram(graph);
  assert.deepEqual(parseDiagram(serializeDiagram(graph)), graph);
  for (const edge of graph.edges) {
    const internal = edge.id.startsWith('inside');
    const obstacles = graph.nodes.filter(n => internal ? n.parentId === 'process' : !n.parentId).map(n => ({ x: n.x, y: n.y, width: n.width ?? 230, height: n.height ?? 120 }));
    verifyRoute(routeEdge(graph, edge), obstacles);
  }
});
test('external connections cannot bypass process ports and failure preserves undo history', () => {
  const store = new DiagramStore(nestedExample()); const before = store.snapshot;
  assert.throws(() => store.connect({ id: 'bypass', from: { nodeId: 'source', portId: 'out' }, to: { nodeId: 'format', portId: 'in' } }), /exposed ports/);
  assert.deepEqual(store.snapshot, before); assert.equal(store.canUndo, false);
});
test('exposed boundary ports enforce type, direction and one internal driver per output', () => {
  const graph = nestedExample(); graph.nodes.find(n => n.id === 'process').inputs.in = 'boolean';
  assert.throws(() => validateDiagram(graph), /number to boolean/);
  const second = nestedExample(); second.edges.push({ ...structuredClone(second.edges[2]), id: 'duplicate' });
  assert.throws(() => validateDiagram(second), /already has/);
  const wrong = nestedExample(); wrong.edges[1].from.portId = 'out';
  assert.throws(() => validateDiagram(wrong), /wrong direction/);
});
test('missing parent, cycles, escaped child and invalid process dimensions reject import', () => {
  for (const mutate of [g => g.nodes[2].parentId = 'absent', g => g.nodes[1].parentId = 'process', g => g.nodes[2].x = 0, g => g.nodes[1].width = Infinity, g => g.nodes[1].height = 120]) {
    const graph = nestedExample(); mutate(graph); assert.throws(() => validateDiagram(graph));
  }
});
test('moving and deleting containers includes descendants in one undoable transaction', () => {
  const graph = nestedExample(), store = new DiagramStore(graph);
  store.updateNode('process', { label: 'Moved', x: 400, y: 150 });
  assert.equal(store.snapshot.nodes[2].x, graph.nodes[2].x + 50);
  store.undo(); assert.deepEqual(store.snapshot, graph);
  store.removeNode('process'); assert.deepEqual(store.snapshot.nodes.map(n => n.id), ['source', 'sink']); assert.equal(store.snapshot.edges.length, 0);
  store.undo(); assert.deepEqual(store.snapshot, graph);
  assert.throws(() => store.updateNode('process', { label: 'Small', x: 350, y: 100, width: 320 }), /fit inside/);
  assert.deepEqual(store.snapshot, graph);
});
test('nested processes expose each boundary separately and move their whole subtree', () => {
  const outer = createNode('outer', 'process', 'Outer', 'number', 'number', 0, 0); outer.width = 1300; outer.height = 1000;
  const inner = createNode('inner', 'process', 'Inner', 'number', 'number', 50, 80); inner.parentId = 'outer';
  const leaf = createNode('leaf', 'transform', 'Leaf', 'number', 'number', 100, 220); leaf.parentId = 'inner';
  const graph = { version: 1, title: 'Deep process', nodes: [outer, inner, leaf], edges: [
    { id: 'a', from: { nodeId: 'outer', portId: 'in' }, to: { nodeId: 'inner', portId: 'in' } },
    { id: 'b', from: { nodeId: 'inner', portId: 'in' }, to: { nodeId: 'leaf', portId: 'in' } }
  ] };
  const store = new DiagramStore(graph); store.updateNode('outer', { label: 'Moved', x: 10, y: 20 });
  assert.equal(store.snapshot.nodes[2].y, 240);
  graph.edges[0].to.nodeId = 'leaf'; assert.throws(() => validateDiagram(graph), /exposed ports/);
});
test('orthogonal routing detours around blockers on 30 reproducible saved-coordinate cases', () => {
  for (let i = 0; i < 30; i++) {
    const source = createNode('source', 'source', 'Source', 'number', 'number', 20, 80 + i * 3);
    const sink = createNode('sink', 'sink', 'Sink', 'number', 'number', 850, 80 + i * 2);
    const blocker = createNode('block', 'transform', 'Blocker', 'number', 'number', 400, 80 + i);
    const edge = { id: 'edge', from: { nodeId: 'source', portId: 'out' }, to: { nodeId: 'sink', portId: 'in' } };
    const graph = { version: 1, title: 'Obstacles', nodes: [source, blocker, sink], edges: [edge] };
    const route = routeEdge(graph, edge); verifyRoute(route, graph.nodes.map(n => ({ ...n, width: 230, height: 120 })));
    assert.deepEqual(routeEdge(graph, edge), route);
  }
});
test('a blocked internal port returns no polyline and an actionable diagnostic', () => {
  const graph = nestedExample(); const blocker = createNode('block', 'source', 'Blocked wall', 'number', 'number', 374, 200); blocker.parentId = 'process'; graph.nodes.push(blocker);
  validateDiagram(graph); const route = routeEdge(graph, graph.edges[1]);
  assert.equal(route.points.length, 0); assert.match(route.diagnostic, /blocked|crosses|No obstacle-free/);
});

test('fractional port coordinates remain routable across rounding boundaries', () => {
  for (let i = 0; i < 1000; i++) {
    const graph = { version: 1, title: 'Fractional', nodes: [createNode('s', 'source', 'Source', 'number', 'number', i / 1000, 100), createNode('t', 'sink', 'Target', 'number', 'number', 800 + i / 1000, 100)], edges: [{ id: 'e', from: { nodeId: 's', portId: 'out' }, to: { nodeId: 't', portId: 'in' } }] };
    validateDiagram(graph); assert.equal(routeEdge(graph, graph.edges[0]).diagnostic, undefined, `offset ${i}`);
  }
});
