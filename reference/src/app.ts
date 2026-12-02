import { DiagramStore, createNode, exampleDiagram, nestedExample, nodeBounds, connectionContext, descendants, moveNode, parseDiagram, serializeDiagram, type Diagram, type ProcessNode, type PortType, type NodeKind, type Endpoint } from './model.js';
import { routeEdge } from './routing.js';
const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;
const svg = document.getElementById('canvas') as unknown as SVGSVGElement;
const key = 'diagramfoundry.v1';
let startupError = '';
let initial = exampleDiagram();
try { const saved = localStorage.getItem(key); if (saved) initial = parseDiagram(saved); }
catch (error) { startupError = `Could not restore the saved diagram: ${(error as Error).message} The sample is shown; stored data has not been overwritten.`; }
const store = new DiagramStore(initial);
let selectedNode: string | null = null;
let selectedEdge: string | null = null;
let serial = Date.now();
let drag: { id: string; startX: number; startY: number; x: number; y: number; nextX: number; nextY: number } | null = null;
const colors: Record<PortType, string> = { number: '#148981', text: '#7765b4', boolean: '#ba7b25' };
function notice(text: string, error = false): void { $('message').textContent = text; $('message').classList.toggle('error', error); }
function save(): void {
  try { localStorage.setItem(key, serializeDiagram(store.snapshot)); $('save-state').textContent = 'Saved on this device'; }
  catch { $('save-state').textContent = 'Browser storage unavailable'; notice('Your edits are in memory. Export JSON to keep a copy; browser storage is unavailable.', true); }
}
function act(action: () => void, message: string): void {
  try { action(); notice(message); save(); render(); }
  catch (error) { notice((error as Error).message, true); render(); }
}
function element<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>, text?: string): SVGElementTagNameMap[K] {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, String(value));
  if (text !== undefined) node.textContent = text;
  return node;
}
function drawCanvas(diagram: Diagram): void {
  const width = Math.max(1100, ...diagram.nodes.map(n => n.x + nodeBounds(n).width + 80));
  const height = Math.max(650, ...diagram.nodes.map(n => n.y + nodeBounds(n).height + 80));
  if (!drag) svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.replaceChildren();
  const defs = element('defs', {}); const filter = element('filter', { id: 'shadow', x: '-20%', y: '-30%', width: '140%', height: '170%' });
  filter.append(element('feDropShadow', { dx: 0, dy: 5, stdDeviation: 5, 'flood-color': '#173b50', 'flood-opacity': '.08' })); defs.append(filter); svg.append(defs);
  // Containers are painted first so their children and connections remain visible.
  const ordered = [...diagram.nodes].sort((a, b) => descendants(diagram, b.id).size - descendants(diagram, a.id).size);
  for (const node of ordered.filter(n => n.kind === 'process')) {
    const box = nodeBounds(node);
    const group = element('g', { class: 'node-group process-group', transform: `translate(${node.x},${node.y})`, 'data-node': node.id, tabindex: 0, role: 'button', 'aria-label': `${node.label}, nested process. Select to edit.` });
    group.append(element('rect', { class: 'node-card', width: box.width, height: box.height, rx: 12, fill: '#edf4f8', stroke: selectedNode === node.id ? '#138d80' : '#97b6c9', 'stroke-width': 2 }));
    const maxLabel = Math.max(12, Math.floor((box.width - 130) / 9));
    const label = element('text', { x: 20, y: 32, fill: '#25465c', 'font-size': 17, 'font-weight': 650 }, node.label.length > maxLabel ? node.label.slice(0, maxLabel - 1) + '…' : node.label);
    label.append(element('title', {}, node.label)); group.append(label);
    group.append(element('text', { x: box.width - 18, y: 32, 'text-anchor': 'end', fill: '#607c90', 'font-size': 11 }, 'PROCESS'));
    for (const output of [false, true]) Object.entries(output ? node.outputs : node.inputs).forEach(([port, type], index) => {
      const x = output ? box.width : 0, y = 88 + index * 25;
      group.append(element('circle', { cx: x, cy: y, r: 6, fill: colors[type], stroke: '#fff', 'stroke-width': 2 }));
      group.append(element('text', { x: output ? x - 10 : 10, y: y - 12, 'text-anchor': output ? 'end' : 'start', fill: colors[type], 'font-size': 12 }, `${port} · ${type}`));
    });
    svg.append(group);
  }
  const diagnostics: { edgeId: string; message: string }[] = [];
  for (const edge of diagram.edges) {
    const from = diagram.nodes.find(n => n.id === edge.from.nodeId)!; const to = diagram.nodes.find(n => n.id === edge.to.nodeId)!;
    const context = connectionContext(from, to);
    const route = routeEdge(diagram, edge);
    if (route.diagnostic) { diagnostics.push({ edgeId: edge.id, message: `${from.label} → ${to.label}: ${route.diagnostic}` }); continue; }
    const path = route.points.map((p, i) => `${i ? 'L' : 'M'} ${p.x} ${p.y}`).join(' ');
    const group = element('g', { class: 'edge-hit', 'data-edge': edge.id, tabindex: 0, role: 'button', 'aria-label': `Connection from ${from.label} to ${to.label}. Select to delete.` });
    group.append(element('path', { d: path, fill: 'none', stroke: 'transparent', 'stroke-width': 20 }));
    group.append(element('path', { class: 'edge-line', d: path, fill: 'none', stroke: selectedEdge === edge.id ? '#124b65' : colors[(context.fromOutput ? from.outputs : from.inputs)[edge.from.portId]!], 'stroke-width': selectedEdge === edge.id ? 4 : 2.5, opacity: .8 }));
    svg.append(group);
  }
  const routing = $('routing-status'); routing.replaceChildren(); routing.hidden = !diagnostics.length;
  for (const { edgeId, message } of diagnostics) {
    const row = document.createElement('li'); row.textContent = message;
    const select = document.createElement('button'); select.textContent = 'Select connection'; select.className = 'quiet';
    select.addEventListener('click', () => { selectedNode = null; selectedEdge = edgeId; render(); $('delete-edge').focus(); });
    row.append(select); routing.append(row);
  }
  for (const node of diagram.nodes.filter(n => n.kind !== 'process')) {
    const selected = selectedNode === node.id; const count = Math.max(1, Object.keys(node.inputs).length, Object.keys(node.outputs).length); const height = 120 + (count - 1) * 25;
    const group = element('g', { class: 'node-group', transform: `translate(${node.x},${node.y})`, 'data-node': node.id, tabindex: 0, role: 'button', 'aria-label': `${node.label}, ${node.kind}. Select to edit.` });
    group.append(element('rect', { class: 'node-card', width: 230, height, rx: 10, fill: '#fff', stroke: selected ? '#138d80' : '#cddbe5', 'stroke-width': selected ? 2.5 : 1.2, filter: 'url(#shadow)' }));
    group.append(element('rect', { x: 15, y: 16, width: 28, height: 28, rx: 7, fill: node.kind === 'source' ? '#e2f3ed' : node.kind === 'transform' ? '#eeebf8' : '#e7eef6' }));
    group.append(element('text', { x: 29, y: 35, 'text-anchor': 'middle', 'font-size': 16, fill: node.kind === 'transform' ? '#7961b3' : '#227c72', 'font-weight': 600 }, node.kind === 'source' ? '◉' : node.kind === 'transform' ? 'ƒ' : '▤'));
    group.append(element('text', { x: 53, y: 27, fill: '#8291a0', 'font-size': 10, 'font-weight': 700, 'letter-spacing': 1.1 }, node.kind.toUpperCase()));
    const label = element('text', { x: 53, y: 46, fill: '#1a344b', 'font-size': 16, 'font-weight': 650 }, node.label.length > 19 ? node.label.slice(0, 18) + '…' : node.label);
    label.append(element('title', {}, node.label)); group.append(label);
    group.append(element('line', { x1: 15, x2: 215, y1: 64, y2: 64, stroke: '#edf1f5' }));
    for (const output of [false, true]) {
      const ports = output ? node.outputs : node.inputs;
      Object.entries(ports).forEach(([port, type], index) => {
        const y = 88 + index * 25;
        group.append(element('circle', { cx: output ? 230 : 0, cy: y, r: 5, fill: colors[type], stroke: '#fff', 'stroke-width': 2 }));
        group.append(element('text', { x: output ? 213 : 17, y: y + 4, 'text-anchor': output ? 'end' : 'start', fill: colors[type], 'font-size': 14, 'font-weight': 600 }, `${port} · ${type}`));
      });
    }
    svg.append(group);
  }
  if (!diagram.nodes.length) {
    svg.append(element('text', { x: 550, y: 275, 'text-anchor': 'middle', fill: '#263e53', 'font-size': 24, 'font-weight': 650 }, 'A clear process starts with one step.'));
    svg.append(element('text', { x: 550, y: 312, 'text-anchor': 'middle', fill: '#738799', 'font-size': 16 }, 'Add a source from the panel to begin.'));
  }
}
function fillEndpoints(id: string, diagram: Diagram, output: boolean): void {
  const select = $<HTMLSelectElement>(id); const previous = select.value; select.replaceChildren();
  for (const node of diagram.nodes) {
    const maps = [{ ports: output ? node.outputs : node.inputs, boundary: false }];
    if (node.kind === 'process') maps.push({ ports: output ? node.inputs : node.outputs, boundary: true });
    for (const { ports, boundary } of maps) for (const [port, type] of Object.entries(ports)) {
      const option = document.createElement('option'); option.value = `${node.id}:${port}`; option.textContent = `${node.label} · ${port} (${type})${boundary ? ' · inside boundary' : ''}`; select.append(option);
    }
  }
  if (Array.from(select.options).some(o => o.value === previous)) select.value = previous;
  select.disabled = !select.options.length;
}
function render(): void {
  const diagram = store.snapshot;
  if (!diagram.nodes.some(n => n.id === selectedNode)) selectedNode = null;
  if (!diagram.edges.some(e => e.id === selectedEdge)) selectedEdge = null;
  drawCanvas(diagram);
  $<HTMLInputElement>('diagram-title').value = diagram.title;
  $('counts').textContent = `${diagram.nodes.length} steps · ${diagram.edges.length} connections`;
  $<HTMLButtonElement>('undo').disabled = !store.canUndo; $<HTMLButtonElement>('redo').disabled = !store.canRedo;
  fillEndpoints('from', diagram, true); fillEndpoints('to', diagram, false);
  $<HTMLButtonElement>('connect-button').disabled = $<HTMLSelectElement>('from').disabled || $<HTMLSelectElement>('to').disabled;
  const parents = $<HTMLSelectElement>('parent'); const previousParent = parents.value; parents.replaceChildren(); const top = document.createElement('option'); top.textContent = 'Top level'; top.value = ''; parents.append(top);
  for (const node of diagram.nodes.filter(n => n.kind === 'process')) { const option = document.createElement('option'); option.textContent = node.label; option.value = node.id; parents.append(option); }
  if (Array.from(parents.options).some(o => o.value === previousParent)) parents.value = previousParent;
  const selected = diagram.nodes.find(n => n.id === selectedNode);
  $('edit-form').hidden = !selected; $('empty-selection').hidden = !!selected || !!selectedEdge; $('edge-selection').hidden = !selectedEdge;
  $('process-size').hidden = selected?.kind !== 'process';
  if (selected) {
    if (selected.kind === 'process') { $<HTMLInputElement>('process-width').value = String(selected.width); $<HTMLInputElement>('process-height').value = String(selected.height); }
    $<HTMLInputElement>('node-label').value = selected.label;
    $<HTMLInputElement>('node-x').value = String(selected.x); $<HTMLInputElement>('node-y').value = String(selected.y);
  }
  const edge = diagram.edges.find(e => e.id === selectedEdge);
  if (edge) $('edge-description').textContent = `${diagram.nodes.find(n => n.id === edge.from.nodeId)!.label} to ${diagram.nodes.find(n => n.id === edge.to.nodeId)!.label}`;
  const list = $('node-list'); list.replaceChildren();
  for (const node of diagram.nodes) {
    const button = document.createElement('button'); button.textContent = node.label; button.classList.toggle('active', selectedNode === node.id);
    button.addEventListener('click', () => { selectedNode = node.id; selectedEdge = null; render(); }); list.append(button);
  }
  if (!diagram.nodes.length) list.textContent = 'No steps yet';
}
function endpoint(value: string): Endpoint { const [nodeId, portId] = value.split(':'); return { nodeId: nodeId!, portId: portId! }; }
$('kind').addEventListener('change', () => {
  const kind = $<HTMLSelectElement>('kind').value; $('input-field').hidden = kind === 'source'; $('output-field').hidden = kind === 'sink';
  $<HTMLInputElement>('new-label').value = `New ${kind}`;
});
$('input-field').hidden = true;
$('add-form').addEventListener('submit', event => {
  event.preventDefault(); const id = `step-${++serial}`; const n = store.snapshot.nodes.length;
  const node = createNode(id, $<HTMLSelectElement>('kind').value as NodeKind, $<HTMLInputElement>('new-label').value.trim(), $<HTMLSelectElement>('input-type').value as PortType, $<HTMLSelectElement>('output-type').value as PortType, 60 + n % 3 * 350, 50 + (Math.floor(n / 3) % 8) * 170);
  const parent = store.snapshot.nodes.find(n => n.id === $<HTMLSelectElement>('parent').value);
  if (parent) {
    const siblings = store.snapshot.nodes.filter(n => n.parentId === parent.id).length;
    node.parentId = parent.id; node.x = parent.x + 48 + (siblings % 2) * 270; node.y = parent.y + 140 + Math.floor(siblings / 2) * 150;
    if (node.kind === 'process') { node.width = Math.min(620, parent.width! - 96); node.height = Math.min(400, parent.height! - 164); }
  }
  act(() => { store.addNode(node); selectedNode = id; selectedEdge = null; }, `Added ${node.label}. Connect it to a matching port.`);
});
$('connect-form').addEventListener('submit', event => { event.preventDefault(); act(() => store.connect({ id: `connection-${++serial}`, from: endpoint($<HTMLSelectElement>('from').value), to: endpoint($<HTMLSelectElement>('to').value) }), 'Connection added. The port types match.'); });
$('edit-form').addEventListener('submit', event => {
  event.preventDefault(); if (!selectedNode) return;
  const node = store.snapshot.nodes.find(n => n.id === selectedNode)!;
  act(() => store.updateNode(selectedNode!, { label: $<HTMLInputElement>('node-label').value.trim(), x: Number($<HTMLInputElement>('node-x').value), y: Number($<HTMLInputElement>('node-y').value), ...(node.kind === 'process' ? { width: Number($<HTMLInputElement>('process-width').value), height: Number($<HTMLInputElement>('process-height').value) } : {}) }), 'Step updated.');
});
$('delete-node').addEventListener('click', () => { if (selectedNode) act(() => store.removeNode(selectedNode!), 'Step and its connections deleted. Undo restores them.'); });
$('delete-edge').addEventListener('click', () => { if (selectedEdge) act(() => store.removeEdge(selectedEdge!), 'Connection deleted.'); });
$('title-form').addEventListener('submit', event => { event.preventDefault(); act(() => store.renameDiagram($<HTMLInputElement>('diagram-title').value), 'Diagram renamed.'); });
$('undo').addEventListener('click', () => act(() => store.undo(), 'Undid the last change.'));
$('redo').addEventListener('click', () => act(() => store.redo(), 'Redid the change.'));
$('nested-sample').addEventListener('click', () => act(() => store.replace(nestedExample()), 'Nested sample loaded. Boundary ports connect the inner and outer process.'));
$('reset').addEventListener('click', () => act(() => store.replace(exampleDiagram()), 'Sample loaded. Undo returns to your previous diagram.'));
$('export').addEventListener('click', () => {
  const blob = new Blob([serializeDiagram(store.snapshot)], { type: 'application/json' }); const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = store.snapshot.title.replace(/[^a-zA-Z0-9_-]+/g, '-').slice(0, 60) + '.json'; anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000); notice('Diagram exported as versioned JSON.');
});
$('import').addEventListener('click', () => $<HTMLInputElement>('file').click());
$('file').addEventListener('change', async () => {
  const input = $<HTMLInputElement>('file'); const file = input.files?.[0]; if (!file) return;
  try { if (file.size > 2_000_000) throw new Error('The file exceeds the 2 MB import limit.'); const parsed = parseDiagram(await file.text()); act(() => store.replace(parsed), 'Diagram imported and validated. Undo restores your previous work.'); }
  catch (error) { notice((error as Error).message, true); }
  input.value = '';
});
function position(event: PointerEvent): { x: number; y: number } {
  const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM()!.inverse()); return { x: point.x, y: point.y };
}
svg.addEventListener('pointerdown', event => {
  if (event.button !== 0) return;
  const group = (event.target as Element).closest('[data-node]'); const edge = (event.target as Element).closest('[data-edge]');
  if (group) {
    selectedNode = group.getAttribute('data-node'); selectedEdge = null;
    const node = store.snapshot.nodes.find(n => n.id === selectedNode)!; const p = position(event);
    drag = { id: node.id, startX: p.x, startY: p.y, x: node.x, y: node.y, nextX: node.x, nextY: node.y };
    svg.setPointerCapture(event.pointerId); render();
  } else { selectedNode = null; selectedEdge = edge?.getAttribute('data-edge') ?? null; render(); }
});
svg.addEventListener('pointermove', event => {
  if (!drag) return; const p = position(event);
  drag.nextX = Math.round(Math.min(2000, Math.max(0, drag.x + p.x - drag.startX))); drag.nextY = Math.round(Math.min(1400, Math.max(0, drag.y + p.y - drag.startY)));
  const snapshot = store.snapshot; moveNode(snapshot, drag.id, drag.nextX, drag.nextY); drawCanvas(snapshot);
});
svg.addEventListener('pointerup', event => {
  if (!drag) return; const movement = drag; drag = null; svg.releasePointerCapture(event.pointerId);
  const node = store.snapshot.nodes.find(n => n.id === movement.id)!;
  if (node.x !== movement.nextX || node.y !== movement.nextY) act(() => store.updateNode(node.id, { label: node.label, x: movement.nextX, y: movement.nextY }), 'Step moved.'); else render();
});
svg.addEventListener('pointercancel', () => { drag = null; render(); });
svg.addEventListener('keydown', event => {
  const target = event.target as Element; const nodeId = target.closest('[data-node]')?.getAttribute('data-node'); const edgeId = target.closest('[data-edge]')?.getAttribute('data-edge');
  if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectedNode = nodeId ?? null; selectedEdge = edgeId ?? null; render(); if (selectedNode) $('node-label').focus(); else if (selectedEdge) $('delete-edge').focus(); }
});
document.addEventListener('keydown', event => {
  if ((event.target as HTMLElement).matches('input, textarea, select')) return;
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') { event.preventDefault(); act(() => event.shiftKey ? store.redo() : store.undo(), event.shiftKey ? 'Redid the change.' : 'Undid the last change.'); }
});
render();
if (startupError) { $('save-state').textContent = 'Saved diagram needs attention'; notice(startupError, true); }
