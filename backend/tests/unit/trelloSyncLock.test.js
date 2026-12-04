import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, it } from 'node:test';
import { withTrelloSyncLock } from '../../src/integrations/trelloSyncLock.js';

let tempDirectory;

afterEach(async () => {
  if (tempDirectory) await rm(tempDirectory, { recursive: true, force: true });
  tempDirectory = undefined;
});

describe('Trello synchronization lock', () => {
  it('serializes operations and removes the lock after completion', async () => {
    tempDirectory = await mkdtemp(join(tmpdir(), 'trello-lock-test-'));
    const lockPath = join(tempDirectory, 'sync.lock');
    let releaseOperation;
    const first = withTrelloSyncLock(lockPath, () => new Promise((resolve) => { releaseOperation = resolve; }));

    await new Promise((resolve) => setImmediate(resolve));
    assert.match(await readFile(lockPath, 'utf8'), /^\d+\s*$/u);
    await assert.rejects(withTrelloSyncLock(lockPath, async () => 'should not run'), /already in progress/i);

    releaseOperation('done');
    assert.equal(await first, 'done');
    await assert.rejects(readFile(lockPath), { code: 'ENOENT' });
  });

  it('fails closed if a lock already exists', async () => {
    tempDirectory = await mkdtemp(join(tmpdir(), 'trello-lock-test-'));
    const lockPath = join(tempDirectory, 'sync.lock');
    await withTrelloSyncLock(lockPath, async () => {
      await assert.rejects(withTrelloSyncLock(lockPath, async () => undefined), /already in progress/i);
    });
  });
});
