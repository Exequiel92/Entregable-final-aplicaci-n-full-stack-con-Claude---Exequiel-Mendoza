import { open, unlink } from 'node:fs/promises';
import { TrelloSyncError } from '../services/trelloTaskSyncService.js';

export async function withTrelloSyncLock(lockPath, operation) {
  let handle;
  try {
    handle = await open(lockPath, 'wx');
  } catch (error) {
    if (error.code === 'EEXIST') {
      throw new TrelloSyncError('A Trello synchronization is already in progress (or a stale lock exists)');
    }
    throw new TrelloSyncError('Could not acquire the local Trello synchronization lock');
  }

  let operationError;
  try {
    await handle.writeFile(`${process.pid}\n`, 'utf8');
    return await operation();
  } catch (error) {
    operationError = error;
    throw error;
  } finally {
    try { await handle.close(); } catch {}
    try {
      await unlink(lockPath);
    } catch {
      if (!operationError) {
        throw new TrelloSyncError('Trello synchronization ended but its local lock could not be removed');
      }
    }
  }
}
