import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { exampleDiagram } from '../dist/model.js';
const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
let counter = 0;
const key = 'diagramfoundry.v1';
async function app(saved) {
  const dom = new JSDOM(html, { url: 'http://127.0.0.1:4173/' });
  globalThis.document = dom.window.document;
  globalThis.localStorage = dom.window.localStorage;
  if (saved !== undefined) localStorage.setItem(key, typeof saved === 'string' ? saved : JSON.stringify(saved));
  await import(`../dist/app.js?test=${++counter}`);
  const get = id => dom.window.document.getElementById(id);
  const submit = id => get(id).dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
  const graph = () => JSON.parse(localStorage.getItem(key));
  const select = label => [...dom.window.document.querySelectorAll('#node-list button')].find(b => b.textContent === label).click();
  return { dom, get, submit, graph, select };
}
async function importFile(a, content) {
  Object.defineProperty(a.get('file'), 'files', { configurable: true, value: [{ size: content.length, text: async () => content }] });
  a.get('file').dispatchEvent(new a.dom.window.Event('change'));
  await new Promise(resolve => setImmediate(resolve));
}
test('controller initially renders sample steps, connections, endpoint choices and disabled history', async () => {
  const a = await app();
  assert.equal(a.get('counts').textContent, '3 steps · 2 connections');
  assert.equal(a.dom.window.document.querySelectorAll('[data-node]').length, 3);
  assert.equal(a.dom.window.document.querySelectorAll('[data-edge]').length, 2);
  assert.equal(a.get('from').options.length, 2); assert.equal(a.get('undo').disabled, true);
  assert.equal(a.get('diagram-title').value, 'Instrument readings'); a.dom.window.close();
});
test('sidebar edits update node labels, coordinates, SVG position and saved state; undo/redo works', async () => {
  const a = await app(); a.select('Read sensor');
  a.get('node-label').value = 'Sensor renamed'; a.get('node-x').value = '120'; a.get('node-y').value = '90'; a.submit('edit-form');
  assert.equal(a.graph().nodes[0].label, 'Sensor renamed'); assert.equal(a.graph().nodes[0].x, 120);
  assert.equal(a.dom.window.document.querySelector('[data-node="source"]').getAttribute('transform'), 'translate(120,90)');
  a.get('undo').click(); assert.equal(a.graph().nodes[0].label, 'Read sensor');
  a.get('redo').click(); assert.equal(a.graph().nodes[0].label, 'Sensor renamed'); a.dom.window.close();
});
test('invalid connection displays actionable error and leaves persisted and visible graph unchanged', async () => {
  const original = exampleDiagram(); const a = await app(original);
  a.get('from').value = 'source:out'; a.get('to').value = 'sink:in'; a.submit('connect-form');
  assert.match(a.get('message').textContent, /Cannot connect number to text/);
  assert.equal(a.get('message').classList.contains('error'), true);
  assert.deepEqual(a.graph(), original); assert.equal(a.get('undo').disabled, true);
  assert.equal(a.dom.window.document.querySelectorAll('[data-edge]').length, 2); a.dom.window.close();
});
test('controller adds nodes and deletes attached edges, with undo restoration', async () => {
  const a = await app(); a.select('Format reading'); a.get('delete-node').click();
  assert.equal(a.graph().nodes.length, 2); assert.equal(a.graph().edges.length, 0);
  a.get('undo').click(); assert.equal(a.graph().nodes.length, 3); assert.equal(a.graph().edges.length, 2);
  a.get('kind').value = 'sink'; a.get('kind').dispatchEvent(new a.dom.window.Event('change'));
  assert.equal(a.get('output-field').hidden, true); a.get('new-label').value = 'New receiver'; a.get('input-type').value = 'number'; a.submit('add-form');
  assert.equal(a.graph().nodes.at(-1).label, 'New receiver'); assert.deepEqual(a.graph().nodes.at(-1).outputs, {});
  const added = a.graph().nodes.at(-1); a.get('from').value = 'source:out'; a.get('to').value = `${added.id}:in`; a.submit('connect-form');
  assert.equal(a.graph().edges.length, 3); a.dom.window.close();
});
test('invalid import retains current state and does not create history', async () => {
  const initial = exampleDiagram(); const a = await app(initial);
  await importFile(a, '{broken'); assert.match(a.get('message').textContent, /not valid JSON/); assert.deepEqual(a.graph(), initial);
  const invalid = exampleDiagram(); invalid.edges[0].to.nodeId = 'missing';
  await importFile(a, JSON.stringify(invalid)); assert.match(a.get('message').textContent, /missing node/); assert.deepEqual(a.graph(), initial);
  assert.equal(a.get('undo').disabled, true); a.dom.window.close();
});
test('valid import is persisted, rendered and undoable', async () => {
  const a = await app(); const document = { version: 1, title: 'Imported blank', nodes: [], edges: [] };
  await importFile(a, JSON.stringify(document)); assert.equal(a.get('diagram-title').value, 'Imported blank'); assert.deepEqual(a.graph(), document);
  assert.match(a.get('canvas').textContent, /starts with one step/); a.get('undo').click(); assert.equal(a.graph().nodes.length, 3); a.dom.window.close();
});
test('saved document restores title, labels and positions without losing data', async () => {
  const saved = exampleDiagram(); saved.title = 'Saved work'; saved.nodes[0].label = 'Saved source'; saved.nodes[0].x = 235;
  const a = await app(saved); assert.equal(a.get('diagram-title').value, 'Saved work');
  assert.equal(a.dom.window.document.querySelector('[data-node="source"]').getAttribute('transform'), 'translate(235,180)');
  assert.deepEqual(a.graph(), saved); a.dom.window.close();
});
test('invalid saved JSON shows recovery notice and retains original saved bytes', async () => {
  const a = await app('{bad saved data'); assert.match(a.get('message').textContent, /Could not restore/);
  assert.equal(localStorage.getItem(key), '{bad saved data'); assert.equal(a.get('counts').textContent, '3 steps · 2 connections'); a.dom.window.close();
});
