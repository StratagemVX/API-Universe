import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { writeFileSync, unlinkSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const entry = path.resolve('apps/web/src/components/isometric/layoutValidator.ts');
const outfile = path.resolve('apps/web/src/components/isometric/.layoutValidator.bundle.mjs');

await build({
  entryPoints: [entry],
  outfile,
  bundle: true,
  format: 'esm',
  platform: 'node',
  logLevel: 'silent',
});

const { validateIsoLayout } = await import(pathToFileURL(outfile).href);

test.after(() => {
  try {
    unlinkSync(outfile);
  } catch {
    // ignore cleanup error
  }
});

test('4-component diagonal layout has zero node or label collisions and >= 24px clearance', () => {
  const result = validateIsoLayout([
    { id: 'laptop', wx: -2.8, wy: 1.3, label: 'Client Laptop' },
    { id: 'dns', wx: -0.4, wy: -1.8, label: 'DNS Resolver' },
    { id: 'server', wx: 1.0, wy: 1.3, label: 'API Server' },
    { id: 'db', wx: 3.4, wy: -1.5, label: 'Database' },
  ]);

  assert.equal(result.valid, true, `Expected valid layout, got collisions: ${JSON.stringify(result)}`);
  assert.deepEqual(result.nodeCollisions, []);
  assert.deepEqual(result.labelCollisions, []);
  assert.ok(result.minClearancePx >= 24, `Expected >= 24px clearance, got ${result.minClearancePx}`);
});

test('validateIsoLayout detects overlapping nodes and labels', () => {
  const result = validateIsoLayout([
    { id: 'a', wx: 0, wy: 0, label: 'Node A' },
    { id: 'b', wx: 0.2, wy: 0.1, label: 'Node B' },
  ]);

  assert.equal(result.valid, false);
  assert.equal(result.nodeCollisions.length, 1);
  assert.equal(result.labelCollisions.length, 1);
});
