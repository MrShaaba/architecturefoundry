import { test, expect } from '@playwright/test';
import { nestedExample, createNode } from '../../dist/model.js';

async function importDocument(page, diagram) {
  await page.locator('#file').setInputFiles({ name: 'synthetic-diagram.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(diagram)) });
}
const saved = page => page.evaluate(() => JSON.parse(localStorage.getItem('diagramfoundry.v1')));
test('nested import, mouse drag, undo, reload and real file export retain the graph', async ({ page }, info) => {
  const errors = []; page.on('pageerror', error => errors.push(error.message));
  await page.goto('/'); await page.locator('#nested-sample').click();
  await expect(page.locator('#diagram-title')).toHaveValue('Nested instrument pipeline');
  await expect(page.locator('[data-edge]')).toHaveCount(4); await expect(page.locator('#routing-status')).toBeHidden();
  const original = await saved(page);
  const box = await page.locator('[data-node="process"]').boundingBox();
  await page.mouse.move(box.x + 30, box.y + 20); await page.mouse.down(); await page.mouse.move(box.x + 60, box.y + 40, { steps: 8 }); await page.mouse.up();
  const moved = await saved(page), dx = moved.nodes[1].x - original.nodes[1].x;
  expect(dx).toBeGreaterThan(0); expect(moved.nodes[2].x - original.nodes[2].x).toBe(dx);
  await page.locator('#undo').click(); expect(await saved(page)).toEqual(original);
  await page.locator('#redo').click(); expect(await saved(page)).toEqual(moved);
  await page.reload(); expect(await saved(page)).toEqual(moved);
  const downloadPromise = page.waitForEvent('download'); await page.locator('#export').click(); const download = await downloadPromise;
  const stream = await download.createReadStream(); const chunks = []; for await (const chunk of stream) chunks.push(chunk);
  expect(JSON.parse(Buffer.concat(chunks).toString())).toEqual(moved);
  await page.screenshot({ path: info.outputPath('nested-desktop.png'), fullPage: true }); expect(errors).toEqual([]);
});
test('create a process and a child through controls, connect exposed input, delete and undo', async ({ page }) => {
  await page.goto('/'); await importDocument(page, { version: 1, title: 'Build a process', nodes: [], edges: [] });
  await page.locator('#kind').selectOption('process'); await page.locator('#new-label').fill('Container'); await page.locator('#add-form button').click();
  const container = (await saved(page)).nodes[0];
  await page.locator('#parent').selectOption(container.id); await page.locator('#kind').selectOption('transform'); await page.locator('#new-label').fill('Child'); await page.locator('#add-form button').click();
  const child = (await saved(page)).nodes[1]; expect(child.parentId).toBe(container.id);
  await page.locator('#from').selectOption(`${container.id}:in`); await page.locator('#to').selectOption(`${child.id}:in`); await page.locator('#connect-button').click();
  await expect(page.locator('[data-edge]')).toHaveCount(1);
  await page.locator('#node-list button').filter({ hasText: /^Container$/ }).click(); await page.locator('#delete-node').click();
  expect((await saved(page)).nodes).toHaveLength(0); await page.locator('#undo').click(); expect((await saved(page)).nodes).toHaveLength(2);
});
test('invalid boundary bypass import retains saved bytes; unrouted edge can be selected and removed', async ({ page }) => {
  await page.goto('/'); await page.locator('#nested-sample').click(); const before = await saved(page);
  const invalid = nestedExample(); invalid.edges[0].to.nodeId = 'format'; await importDocument(page, invalid);
  await expect(page.locator('#message')).toContainText('exposed ports'); expect(await saved(page)).toEqual(before);
  const blocked = nestedExample(); const wall = createNode('block', 'source', 'Blocker', 'number', 'number', 374, 200); wall.parentId = 'process'; blocked.nodes.push(wall);
  await importDocument(page, blocked); await expect(page.locator('#routing-status')).toBeVisible();
  await page.locator('#routing-status button').first().click(); await page.locator('#delete-edge').click();
  expect((await saved(page)).edges).toHaveLength(3);
});
test('mobile layout stays within the viewport and keyboard selection works', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/'); await page.locator('#nested-sample').click();
  const node = page.locator('[data-node="format"]'); await node.focus(); await page.keyboard.press('Enter');
  await expect(page.locator('#node-label')).toBeFocused(); await page.locator('#node-label').fill('Renamed by keyboard');
  await page.locator('#edit-form button[type=submit]').click(); expect((await saved(page)).nodes[2].label).toBe('Renamed by keyboard');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: info.outputPath('nested-mobile.png'), fullPage: true });
});

test('label edits preserve imported fractional coordinates', async ({ page }) => {
  await page.goto('/'); const graph = nestedExample(); graph.nodes[0].x = 30.009; graph.nodes[0].y = 100.125;
  await importDocument(page, graph); await page.locator('#node-list button').first().click();
  await page.locator('#node-label').fill('Fractional source'); await page.locator('#edit-form button[type=submit]').click();
  const changed = (await saved(page)).nodes[0]; expect(changed.label).toBe('Fractional source'); expect(changed.x).toBe(30.009); expect(changed.y).toBe(100.125);
});
