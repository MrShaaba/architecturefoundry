import { connectionContext, nodeBounds, type Diagram, type Edge, type ProcessNode } from './model.js';

export interface Point { x: number; y: number }
export interface Route { edgeId: string; points: Point[]; diagnostic?: string }
type Box = ReturnType<typeof nodeBounds>;
const margin = 12;
export function portLocation(node: ProcessNode, port: string, output: boolean): Point {
  const index = Object.keys(output ? node.outputs : node.inputs).indexOf(port);
  return { x: node.x + (output ? nodeBounds(node).width : 0), y: node.y + 88 + index * 25 };
}
// Ignore only floating-point roundoff at rectangle boundaries (sub-nanopixel).
const epsilon = 1e-9;
const inside = (p: Point, r: Box) => p.x > r.x + epsilon && p.x < r.x + r.width - epsilon && p.y > r.y + epsilon && p.y < r.y + r.height - epsilon;
export function crossesInterior(a: Point, b: Point, r: Box): boolean {
  if (a.x === b.x) return a.x > r.x + epsilon && a.x < r.x + r.width - epsilon && Math.max(a.y, b.y) > r.y + epsilon && Math.min(a.y, b.y) < r.y + r.height - epsilon;
  if (a.y === b.y) return a.y > r.y + epsilon && a.y < r.y + r.height - epsilon && Math.max(a.x, b.x) > r.x + epsilon && Math.min(a.x, b.x) < r.x + r.width - epsilon;
  return true;
}

// A coordinate-compressed visibility grid makes geometry independent of screen pixels.
// The bounded search returns a diagnostic instead of fabricating a direct connection.
export function routeEdge(diagram: Diagram, edge: Edge): Route {
  const fail = (message: string): Route => ({ edgeId: edge.id, points: [], diagnostic: message });
  const source = diagram.nodes.find(n => n.id === edge.from.nodeId);
  const target = diagram.nodes.find(n => n.id === edge.to.nodeId);
  if (!source || !target) return fail('Missing endpoint.');
  let context: ReturnType<typeof connectionContext>;
  try { context = connectionContext(source, target); } catch (error) { return fail((error as Error).message); }
  const a = portLocation(source, edge.from.portId, context.fromOutput);
  const b = portLocation(target, edge.to.portId, context.toOutput);
  const start = { x: a.x + margin, y: a.y }, end = { x: b.x - margin, y: b.y };
  const siblings = diagram.nodes.filter(n => n.parentId === context.scope);
  const boxes = siblings.map(nodeBounds);
  const obstacles = boxes.map(r => ({ x: r.x - margin, y: r.y - margin, width: r.width + 2 * margin, height: r.height + 2 * margin }));
  const parent = diagram.nodes.find(n => n.id === context.scope);
  const bounds = parent ? { x: parent.x + margin, y: parent.y + 60, width: parent.width! - 2 * margin, height: parent.height! - 60 - margin } : { x: -40, y: -40, width: Math.max(1200, ...boxes.map(r => r.x + r.width + 80)), height: Math.max(750, ...boxes.map(r => r.y + r.height + 80)) };
  const inBounds = (p: Point) => p.x >= bounds.x && p.x <= bounds.x + bounds.width && p.y >= bounds.y && p.y <= bounds.y + bounds.height;
  if (!inBounds(start) || !inBounds(end) || obstacles.some(r => inside(start, r) || inside(end, r))) return fail('A port is blocked or outside the process routing area. Move the steps apart.');
  // Check short port leads against original rectangles, including overlapping endpoints.
  if (boxes.some(r => crossesInterior(a, start, r) || crossesInterior(end, b, r))) return fail('A port lead crosses another step. Move the overlapping step.');
  const xs = [...new Set([bounds.x, bounds.x + bounds.width, start.x, end.x, ...obstacles.flatMap(r => [r.x, r.x + r.width])])].filter(x => x >= bounds.x && x <= bounds.x + bounds.width).sort((x, y) => x - y);
  const ys = [...new Set([bounds.y, bounds.y + bounds.height, start.y, end.y, ...obstacles.flatMap(r => [r.y, r.y + r.height])])].filter(y => y >= bounds.y && y <= bounds.y + bounds.height).sort((x, y) => x - y);
  if (xs.length * ys.length > 50_000) return fail('Routing grid exceeds 50,000 intersections. Split this process into smaller groups.');
  const nx = xs.length, count = nx * ys.length;
  const point = (id: number): Point => ({ x: xs[id % nx]!, y: ys[Math.floor(id / nx)]! });
  const first = ys.indexOf(start.y) * nx + xs.indexOf(start.x), last = ys.indexOf(end.y) * nx + xs.indexOf(end.x);
  const distance = new Float64Array(count).fill(Infinity), previous = new Int32Array(count).fill(-1);
  const closed = new Uint8Array(count); distance[first] = 0;
  const heap: { id: number; score: number }[] = [];
  const push = (id: number, score: number) => {
    let i = heap.length; heap.push({ id, score });
    while (i > 0) { const p = (i - 1) >> 1; if (heap[p]!.score <= score) break; heap[i] = heap[p]!; i = p; } heap[i] = { id, score };
  };
  const pop = (): number => {
    const result = heap[0]!.id, tail = heap.pop()!;
    if (heap.length) { let i = 0; while (i * 2 + 1 < heap.length) { let c = i * 2 + 1; if (c + 1 < heap.length && heap[c + 1]!.score < heap[c]!.score) c++; if (heap[c]!.score >= tail.score) break; heap[i] = heap[c]!; i = c; } heap[i] = tail; } return result;
  };
  push(first, 0);
  while (heap.length) {
    const current = pop(); if (closed[current]) continue; closed[current] = 1; if (current === last) break;
    const a = point(current), column = current % nx;
    const neighbors = [column > 0 ? current - 1 : -1, column + 1 < nx ? current + 1 : -1, current - nx, current + nx];
    for (const next of neighbors) {
      if (next < 0 || next >= count || closed[next]) continue;
      const b = point(next); if (obstacles.some(r => crossesInterior(a, b, r))) continue;
      const cost = distance[current]! + Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
      if (cost < distance[next]!) { distance[next] = cost; previous[next] = current; push(next, cost + Math.abs(b.x - end.x) + Math.abs(b.y - end.y)); }
    }
  }
  if (!Number.isFinite(distance[last])) return fail('No obstacle-free route inside this process. Move steps or enlarge the process.');
  const points: Point[] = [b]; for (let id = last; id !== -1; id = previous[id]!) points.push(point(id)); points.push(a); points.reverse();
  const compact: Point[] = [];
  for (const p of points) {
    if (compact.length && compact.at(-1)!.x === p.x && compact.at(-1)!.y === p.y) continue;
    while (compact.length >= 2) { const q = compact.at(-1)!, r = compact.at(-2)!; if ((r.x === q.x && q.x === p.x) || (r.y === q.y && q.y === p.y)) compact.pop(); else break; } compact.push(p);
  }
  return { edgeId: edge.id, points: compact };
}
