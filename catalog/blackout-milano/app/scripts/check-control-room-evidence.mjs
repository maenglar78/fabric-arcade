import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = new URL('../packages/frontend/src/', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('control-room-items.json', source), 'utf8'));
const rounds = JSON.parse(readFileSync(new URL('control-room-rounds.json', source), 'utf8'));
assert.equal(manifest.workspaceId, '6508c9c6-ca81-4809-b43d-3ac39a9917b7', 'Evidence must belong to the approved Dev workspace.');
assert.equal(manifest.snapshot, '2026-11-11T09:04:00Z', 'Evidence and narrative must use the same scenario clock.');
assert.deepEqual(Object.keys(manifest.items).sort(), rounds.map(round => round.id).sort(), 'All five rounds need an explicit evidence entry.');
for (const round of rounds) {
  const item = manifest.items[round.id];
  assert.equal(item.status, 'verified', `${round.title}: ${item.note || 'Evidence has not been verified.'}`);
  const url = new URL(item.url);
  assert.equal(url.protocol, 'https:');
  assert.ok(['app.fabric.microsoft.com', 'app.powerbi.com'].includes(url.hostname), `${round.title}: use a verified Fabric or Power BI item URL.`);
  assert.ok(url.pathname.includes(manifest.workspaceId), `${round.title}: evidence URL does not identify the approved workspace.`);
  assert.ok(item.label && item.note, `${round.title}: describe the real artifact and snapshot boundary.`);
  console.log(`${round.title}: ${item.label} - verified reference`);
}
console.log('Five evidence references are release-ready. This structural check does not replace live query and browser verification.');
