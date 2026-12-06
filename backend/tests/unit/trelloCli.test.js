import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { parseTrelloCommand, validateTrelloEnvironment } from '../../src/integrations/trelloCli.js';
import { runTrelloCommand } from '../../scripts/syncTrelloTask.js';

describe('Trello CLI command parser', () => {
  it('acepta start, block y unblock con códigos HU o TASK', () => {
    assert.deepEqual(parseTrelloCommand(['reopen', 'TASK-09']), {
      action: 'reopen', code: 'TASK-09', testsPassed: false
    });
    assert.deepEqual(parseTrelloCommand(['start', 'TASK-09']), {
      action: 'start', code: 'TASK-09', testsPassed: false
    });
    assert.deepEqual(parseTrelloCommand(['block', 'HU-02']), {
      action: 'block', code: 'HU-02', testsPassed: false
    });
    assert.deepEqual(parseTrelloCommand(['unblock', 'TASK-40']), {
      action: 'unblock', code: 'TASK-40', testsPassed: false
    });
    assert.deepEqual(parseTrelloCommand(['show', 'HU-01']), {
      action: 'show', code: 'HU-01', testsPassed: false
    });
  });

  it('exige --tests-passed para finish', () => {
    assert.throws(() => parseTrelloCommand(['finish', 'TASK-09']), /--tests-passed/);
    assert.deepEqual(parseTrelloCommand(['finish', 'TASK-09', '--tests-passed']), {
      action: 'finish', code: 'TASK-09', testsPassed: true
    });
  });

  it('exige --tests-passed para complete', () => {
    assert.throws(() => parseTrelloCommand(['complete', 'TASK-09']), /--tests-passed/);
    assert.deepEqual(parseTrelloCommand(['complete', 'TASK-09', '--tests-passed']), {
      action: 'complete', code: 'TASK-09', testsPassed: true
    });
  });

  it('rechaza IDs no exactos, acciones no permitidas y argumentos extra', () => {
    assert.throws(() => parseTrelloCommand(['start', 'TASK-090']), /code|identifier/i);
    assert.throws(() => parseTrelloCommand(['testing', 'TASK-09']), /action|command/i);
    assert.throws(() => parseTrelloCommand(['approve', 'TASK-09']), /action|command/i);
    assert.throws(() => parseTrelloCommand(['start', 'TASK-09', 'extra']), /usage|argument/i);
    assert.throws(() => parseTrelloCommand(['reopen', 'TASK-09', 'extra']), /usage|argument/i);
  });

  it('informa solo nombres de variables faltantes, nunca sus valores', () => {
    assert.throws(
      () => validateTrelloEnvironment({ TRELLO_API_KEY: 'key-secret', TRELLO_TOKEN: 'token-secret' }),
      (error) => error.message.includes('TRELLO_BOARD_ID')
        && !error.message.includes('key-secret')
        && !error.message.includes('token-secret')
    );
  });

  it('permite consultar la tarjeta y redacta valores sensibles en su descripción', async () => {
    const boardId = 'bWAOy51D';
    const canonicalBoardId = '6b11f9ae0ffbf7354991b97e';
    const card = {
      id: 'card-1', idBoard: canonicalBoardId, idList: 'backlog',
      name: 'HU-01 — Consultar talleres',
      desc: 'Criterios de aceptación.\nTRELLO_TOKEN=token-secret\nmongodb+srv://user:secret@host/db',
      closed: false
    };
    const lists = [
      { id: 'backlog', name: 'Backlog', closed: false },
      { id: 'development', name: 'En desarrollo', closed: false },
      { id: 'review', name: 'En revisión', closed: false },
      { id: 'testing', name: 'En testing', closed: false },
      { id: 'completed', name: 'Completadas', closed: false },
      { id: 'blocked', name: 'Bloqueadas', closed: false }
    ];
    const output = [];
    const fetchImpl = async (url) => {
      const pathname = new URL(url).pathname;
      const data = pathname === `/1/boards/${boardId}` ? { id: canonicalBoardId, name: 'Board' }
        : pathname.endsWith('/lists') ? lists
        : pathname.endsWith('/cards') ? [card]
          : card;
      return { ok: true, status: 200, json: async () => data };
    };

    await runTrelloCommand(['show', 'HU-01'], {
      env: { TRELLO_API_KEY: 'key-secret', TRELLO_TOKEN: 'token-secret', TRELLO_BOARD_ID: boardId },
      fetchImpl,
      stdout: (line) => output.push(line)
    });

    const displayed = output.join('\n');
    assert.match(displayed, /HU-01 — Consultar talleres/);
    assert.equal(displayed.includes('token-secret'), false);
    assert.equal(displayed.includes('key-secret'), false);
    assert.equal(displayed.includes('mongodb\+srv:'), false);
    assert.match(displayed, /redacted/i);
  });
});
