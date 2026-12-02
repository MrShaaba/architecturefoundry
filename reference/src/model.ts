export const PORT_TYPES = ['number', 'text', 'boolean'] as const;
export type PortType = typeof PORT_TYPES[number];
export type NodeKind = 'source' | 'transform' | 'sink' | 'process';
export interface ProcessNode { id: string; kind: NodeKind; label: string; x: number; y: number; parentId?: string; width?: number; height?: number; inputs: Record<string, PortType>; outputs: Record<string, PortType> }
export interface Endpoint { nodeId: string; portId: string }
export interface Edge { id: string; from: Endpoint; to: Endpoint }
export interface Diagram { version: 1; title: string; nodes: ProcessNode[]; edges: Edge[] }
const clone = <T>(value: T): T => structuredClone(value);
const object = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const idPattern = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
function requireThat(condition: unknown, message: string): asserts condition { if (!condition) throw new Error(message); }
function validId(value: unknown): value is string { return typeof value === 'string' && idPattern.test(value); }
function ports(value: unknown, name: string): asserts value is Record<string, PortType> {
  requireThat(object(value), `${name} must be a port map.`);
  requireThat(Object.keys(value).length <= 8, 'A node may have at most eight ports per direction.');
  for (const [key, type] of Object.entries(value)) {
    requireThat(validId(key) && key !== '__proto__' && key !== 'constructor' && key !== 'prototype', `Invalid port name: ${key}.`);
    requireThat(PORT_TYPES.includes(type as PortType), `Unsupported port type: ${String(type)}.`);
  }
}
export function validateDiagram(value: unknown): asserts value is Diagram {
  requireThat(object(value) && value.version === 1, 'Unsupported document version. Expected version 1.');
  requireThat(typeof value.title === 'string' && value.title.trim().length > 0 && value.title.length <= 100, 'Give the diagram a title of 1–100 characters.');
  requireThat(Array.isArray(value.nodes) && value.nodes.length <= 200, 'The diagram must have at most 200 nodes.');
  requireThat(Array.isArray(value.edges) && value.edges.length <= 400, 'The diagram must have at most 400 connections.');
  const nodes = new Map<string, ProcessNode>();
  for (const node of value.nodes) {
    requireThat(object(node) && validId(node.id), 'Each node needs a valid stable ID.');
    requireThat(!nodes.has(node.id), `Duplicate node ID: ${node.id}.`);
    requireThat(['source', 'transform', 'sink', 'process'].includes(node.kind as string), `Unknown node kind: ${String(node.kind)}.`);
    requireThat(typeof node.label === 'string' && node.label.trim().length > 0 && node.label.length <= 80, 'Node names must contain 1–80 characters.');
    requireThat(typeof node.x === 'number' && Number.isFinite(node.x) && node.x >= 0 && node.x <= 2000 && typeof node.y === 'number' && Number.isFinite(node.y) && node.y >= 0 && node.y <= 1400, 'Node coordinates must be finite: x 0–2000, y 0–1400.');
    ports(node.inputs, 'Inputs'); ports(node.outputs, 'Outputs');
    if (node.parentId !== undefined) requireThat(validId(node.parentId), 'Invalid parent process ID.');
    if (node.kind === 'process') {
      requireThat(typeof node.width === 'number' && Number.isFinite(node.width) && node.width >= 320 && node.width <= 2200, 'Process width must be 320–2200.');
      requireThat(typeof node.height === 'number' && Number.isFinite(node.height) && node.height >= 220 && node.height <= 1600, 'Process height must be 220–1600.');
      requireThat(node.height >= 120 + 25 * (Math.max(1, Object.keys(node.inputs).length, Object.keys(node.outputs).length) - 1), 'Process is too short for its exposed ports.');
    }
    requireThat(node.kind !== 'source' || Object.keys(node.inputs).length === 0, 'Sources cannot have input ports.');
    requireThat(node.kind !== 'sink' || Object.keys(node.outputs).length === 0, 'Sinks cannot have output ports.');
    nodes.set(node.id, node as unknown as ProcessNode);
  }
  for (const node of nodes.values()) {
    const seen = new Set([node.id]); let current = node;
    while (current.parentId !== undefined) {
      const parent = nodes.get(current.parentId);
      requireThat(parent?.kind === 'process', `Parent of ${current.label} must be an existing process.`);
      requireThat(!seen.has(parent.id), 'Process nesting contains a cycle.'); seen.add(parent.id); current = parent;
    }
    if (node.parentId) {
      const parent = nodes.get(node.parentId)!; const box = nodeBounds(node);
      requireThat(box.x >= parent.x + 24 && box.y >= parent.y + 60 && box.x + box.width <= parent.x + parent.width! - 24 && box.y + box.height <= parent.y + parent.height! - 24, `${node.label} must fit inside ${parent.label}, below its header and inside its margins.`);
    }
  }
  const edgeIds = new Set<string>();
  const occupiedInputs = new Set<string>();
  for (const edge of value.edges) {
    requireThat(object(edge) && validId(edge.id) && !edgeIds.has(edge.id), 'Connection IDs must be valid and unique.');
    edgeIds.add(edge.id);
    requireThat(object(edge.from) && object(edge.to) && validId(edge.from.nodeId) && validId(edge.from.portId) && validId(edge.to.nodeId) && validId(edge.to.portId), 'Every connection needs source and target endpoints.');
    const from = nodes.get(edge.from.nodeId); const to = nodes.get(edge.to.nodeId);
    requireThat(from && to, 'Connection refers to a missing node.');
    requireThat(from.id !== to.id, 'A node cannot connect to itself.');
    const context = connectionContext(from, to);
    const fromPorts = context.fromOutput ? from.outputs : from.inputs;
    const toPorts = context.toOutput ? to.outputs : to.inputs;
    requireThat(Object.hasOwn(fromPorts, edge.from.portId) && Object.hasOwn(toPorts, edge.to.portId), 'Connection refers to a missing port or has the wrong direction.');
    const sourceType = fromPorts[edge.from.portId]; const targetType = toPorts[edge.to.portId];
    requireThat(sourceType === targetType, `Cannot connect ${sourceType} to ${targetType}. Choose matching port types.`);
    const input = `${to.id}:${context.toOutput ? 'output' : 'input'}:${edge.to.portId}`;
    requireThat(!occupiedInputs.has(input), `Input ${to.label}.${edge.to.portId} already has a connection.`);
    occupiedInputs.add(input);
  }
}
export function parseDiagram(text: string): Diagram {
  requireThat(text.length <= 2_000_000, 'The document exceeds the 2 MB import limit.');
  let value: unknown;
  try { value = JSON.parse(text); } catch { throw new Error('This file is not valid JSON.'); }
  validateDiagram(value);
  return clone(value);
}
export function serializeDiagram(diagram: Diagram): string { validateDiagram(diagram); return JSON.stringify(diagram, null, 2) + '\n'; }
export function createNode(id: string, kind: NodeKind, label: string, input: PortType = 'number', output: PortType = 'number', x = 80, y = 80): ProcessNode {
  return { id, kind, label, x, y, ...(kind === 'process' ? { width: 620, height: 400 } : {}), inputs: kind === 'source' ? {} : { in: input }, outputs: kind === 'sink' ? {} : { out: output } };
}
export function nodeBounds(node: ProcessNode): { x: number; y: number; width: number; height: number } {
  return { x: node.x, y: node.y, width: node.kind === 'process' ? node.width! : 230, height: node.kind === 'process' ? node.height! : 120 + 25 * (Math.max(1, Object.keys(node.inputs).length, Object.keys(node.outputs).length) - 1) };
}
export function connectionContext(from: ProcessNode, to: ProcessNode): { scope: string | undefined; fromOutput: boolean; toOutput: boolean } {
  if (from.parentId === to.parentId) return { scope: from.parentId, fromOutput: true, toOutput: false };
  if (from.kind === 'process' && to.parentId === from.id) return { scope: from.id, fromOutput: false, toOutput: false };
  if (to.kind === 'process' && from.parentId === to.id) return { scope: to.id, fromOutput: true, toOutput: true };
  throw new Error('Connections must cross a process boundary through its exposed ports.');
}
export function descendants(diagram: Diagram, id: string): Set<string> {
  const result = new Set([id]);
  for (let changed = true; changed;) {
    changed = false;
    for (const node of diagram.nodes) if (node.parentId && result.has(node.parentId) && !result.has(node.id)) { result.add(node.id); changed = true; }
  }
  return result;
}
export function moveNode(diagram: Diagram, id: string, x: number, y: number): void {
  const node = diagram.nodes.find(n => n.id === id); requireThat(node, 'Select an existing node.');
  const dx = x - node.x, dy = y - node.y; const ids = descendants(diagram, id);
  for (const child of diagram.nodes) if (ids.has(child.id)) { child.x += dx; child.y += dy; }
}
export function nestedExample(): Diagram {
  const process = createNode('process', 'process', 'Prepare reading', 'number', 'text', 350, 100);
  const child = createNode('format', 'transform', 'Format reading', 'number', 'text', 520, 230); child.parentId = process.id;
  return { version: 1, title: 'Nested instrument pipeline', nodes: [createNode('source', 'source', 'Read sensor', 'number', 'number', 30, 100), process, child, createNode('sink', 'sink', 'Write report', 'text', 'text', 1060, 100)], edges: [
    { id: 'external-in', from: { nodeId: 'source', portId: 'out' }, to: { nodeId: 'process', portId: 'in' } },
    { id: 'inside-in', from: { nodeId: 'process', portId: 'in' }, to: { nodeId: 'format', portId: 'in' } },
    { id: 'inside-out', from: { nodeId: 'format', portId: 'out' }, to: { nodeId: 'process', portId: 'out' } },
    { id: 'external-out', from: { nodeId: 'process', portId: 'out' }, to: { nodeId: 'sink', portId: 'in' } }
  ] };
}
export function exampleDiagram(): Diagram {
  return { version: 1, title: 'Instrument readings', nodes: [
    createNode('source', 'source', 'Read sensor', 'number', 'number', 60, 180),
    createNode('transform', 'transform', 'Format reading', 'number', 'text', 410, 180),
    createNode('sink', 'sink', 'Write report', 'text', 'text', 760, 180)
  ], edges: [ { id: 'edge-1', from: { nodeId: 'source', portId: 'out' }, to: { nodeId: 'transform', portId: 'in' } }, { id: 'edge-2', from: { nodeId: 'transform', portId: 'out' }, to: { nodeId: 'sink', portId: 'in' } } ] };
}
export class DiagramStore {
  private current: Diagram;
  private past: Diagram[] = [];
  private future: Diagram[] = [];
  constructor(initial: Diagram) { validateDiagram(initial); this.current = clone(initial); }
  get snapshot(): Diagram { return clone(this.current); }
  get canUndo(): boolean { return this.past.length > 0; }
  get canRedo(): boolean { return this.future.length > 0; }
  private change(edit: (draft: Diagram) => Diagram | void): void {
    const candidate = clone(this.current); const draft = edit(candidate) ?? candidate; validateDiagram(draft);
    if (JSON.stringify(draft) === JSON.stringify(this.current)) return;
    this.past.push(this.current); if (this.past.length > 100) this.past.shift();
    this.current = draft; this.future = [];
  }
  replace(diagram: Diagram): void { validateDiagram(diagram); this.change(() => clone(diagram)); }
  renameDiagram(title: string): void { this.change(draft => { draft.title = title.trim(); }); }
  addNode(node: ProcessNode): void { this.change(draft => { draft.nodes.push(clone(node)); }); }
  updateNode(id: string, changes: Pick<ProcessNode, 'label' | 'x' | 'y'> & Partial<Pick<ProcessNode, 'width' | 'height' | 'parentId'>>): void {
    this.change(draft => { const node = draft.nodes.find(n => n.id === id); requireThat(node, 'Select an existing node.'); moveNode(draft, id, changes.x, changes.y); Object.assign(node, changes); });
  }
  removeNode(id: string): void {
    this.change(draft => { requireThat(draft.nodes.some(n => n.id === id), 'Node no longer exists.'); const ids = descendants(draft, id); draft.nodes = draft.nodes.filter(n => !ids.has(n.id)); draft.edges = draft.edges.filter(e => !ids.has(e.from.nodeId) && !ids.has(e.to.nodeId)); });
  }
  connect(edge: Edge): void { this.change(draft => { draft.edges.push(clone(edge)); }); }
  removeEdge(id: string): void { this.change(draft => { requireThat(draft.edges.some(e => e.id === id), 'Connection no longer exists.'); draft.edges = draft.edges.filter(e => e.id !== id); }); }
  undo(): void { const previous = this.past.pop(); if (previous) { this.future.push(this.current); this.current = previous; } }
  redo(): void { const next = this.future.pop(); if (next) { this.past.push(this.current); this.current = next; } }
}
