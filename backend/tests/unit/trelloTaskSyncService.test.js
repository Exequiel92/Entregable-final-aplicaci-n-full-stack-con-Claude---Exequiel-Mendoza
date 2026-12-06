import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createTrelloTaskSyncService } from '../../src/services/trelloTaskSyncService.js';

const boardId = 'bWAOy51D';
const lists = [
  { id: 'backlog', name: 'Backlog', closed: false },
  { id: 'development', name: 'En desarrollo', closed: false },
  { id: 'review', name: 'En revisión', closed: false },
  { id: 'testing', name: 'En testing', closed: false },
  { id: 'completed', name: 'Completadas', closed: false },
  { id: 'blocked', name: 'Bloqueadas', closed: false }
];

function setup({ code = 'TASK-01', listId = 'backlog', cardName, cardBoardId = boardId, canonicalBoardId = boardId, responseListId } = {}) {
  const card = {
    id: 'card-1',
    idBoard: cardBoardId,
    idList: listId,
    name: cardName || `${code} — test card`,
    desc: `Acceptance criteria for ${code}`,
    closed: false
  };
  const calls = { moves: [], cardReads: 0 };
  const client = {
    getBoard: async () => ({ id: canonicalBoardId }),
    getBoardLists: async () => lists,
    getBoardCards: async () => [card],
    getCard: async () => { calls.cardReads += 1; return { ...card }; },
    moveCard: async (id, target) => {
      calls.moves.push({ id, target });
      card.idList = responseListId || target;
      return { ...card };
    }
  };
  return {
    calls,
    client,
    service: createTrelloTaskSyncService({ client, boardId })
  };
}

it('resuelve el ID canónico cuando la configuración usa el shortLink del tablero', async () => {
  const { service, calls } = setup({
    cardBoardId: '6b11f9ae0ffbf7354991b97e',
    canonicalBoardId: '6b11f9ae0ffbf7354991b97e'
  });

  const result = await service.getTaskDetails('TASK-01');

  assert.equal(result.code, 'TASK-01');
  assert.equal(result.status, 'Backlog');
  assert.deepEqual(calls.moves, []);
});

describe('Trello task sync service', () => {
  it('devuelve el detalle de la tarjeta por código exacto para que Codex consulte Trello', async () => {
    const { service, client } = setup({ code: 'HU-01' });
    client.getBoardCards = async () => [
      { id: 'card-1', idBoard: boardId, idList: 'backlog', name: 'HU-01 — Consulta', desc: 'Criterios desde Trello', closed: false },
      { id: 'card-2', idBoard: boardId, idList: 'backlog', name: 'HU-010 — No coincide', desc: '', closed: false }
    ];
    client.getCard = async () => ({ id: 'card-1', idBoard: boardId, idList: 'backlog', name: 'HU-01 — Consulta', desc: 'Criterios desde Trello', closed: false });

    const result = await service.getTaskDetails('HU-01');

    assert.deepEqual(result, {
      code: 'HU-01',
      name: 'HU-01 — Consulta',
      description: 'Criterios desde Trello',
      status: 'Backlog'
    });
  });

  it('mueve una tarjeta exacta de Backlog a En desarrollo y verifica el estado', async () => {
    const { service, calls } = setup();

    const result = await service.syncTask({ action: 'start', code: 'TASK-01' });

    assert.deepEqual(calls.moves, [{ id: 'card-1', target: 'development' }]);
    assert.equal(result.from, 'Backlog');
    assert.equal(result.to, 'En desarrollo');
    assert.equal(result.verified, true);
  });

  it('desbloquea una tarjeta de Bloqueadas a En desarrollo y verifica el estado', async () => {
    const { service, calls } = setup({ code: 'TASK-40', listId: 'blocked' });

    const result = await service.syncTask({ action: 'unblock', code: 'TASK-40' });

    assert.equal(result.from, 'Bloqueadas');
    assert.equal(result.to, 'En desarrollo');
    assert.equal(result.verified, true);
    assert.deepEqual(calls.moves, [{ id: 'card-1', target: 'development' }]);
  });

  it('solo permite desbloquear tarjetas desde Bloqueadas', async (t) => {
    for (const listId of ['backlog', 'review', 'testing', 'completed']) {
      await t.test(listId, async () => {
        const { service, calls } = setup({ code: 'TASK-40', listId });

        await assert.rejects(service.syncTask({ action: 'unblock', code: 'TASK-40' }), /transition|state/i);
        assert.deepEqual(calls.moves, []);
      });
    }
  });

  it('es idempotente al desbloquear una tarjeta que ya está en En desarrollo', async () => {
    const { service, calls } = setup({ code: 'TASK-40', listId: 'development' });

    const result = await service.syncTask({ action: 'unblock', code: 'TASK-40' });

    assert.equal(result.changed, false);
    assert.deepEqual(calls.moves, []);
  });

  it('reabre una tarjeta de En revisión en Backlog y verifica el estado', async () => {
    const { service, calls } = setup({ listId: 'review' });

    const result = await service.syncTask({ action: 'reopen', code: 'TASK-01' });

    assert.equal(result.from, 'En revisión');
    assert.equal(result.to, 'Backlog');
    assert.equal(result.verified, true);
    assert.deepEqual(calls.moves, [{ id: 'card-1', target: 'backlog' }]);
  });

  it('es idempotente al reabrir una tarjeta que ya está en Backlog', async () => {
    const { service, calls } = setup({ listId: 'backlog' });

    const result = await service.syncTask({ action: 'reopen', code: 'TASK-01' });

    assert.equal(result.changed, false);
    assert.deepEqual(calls.moves, []);
  });

  it('solo permite reabrir tarjetas desde En revisión', async (t) => {
    for (const listId of ['development', 'testing', 'completed', 'blocked']) {
      await t.test(listId, async () => {
        const { service, calls } = setup({ listId });

        await assert.rejects(service.syncTask({ action: 'reopen', code: 'TASK-01' }), /transition|state/i);
        assert.deepEqual(calls.moves, []);
      });
    }
  });

  it('no confunde TASK-09 con TASK-090 ni con menciones en la descripción', async () => {
    const { service, client, calls } = setup({ code: 'TASK-09' });
    const exactCard = {
      id: 'exact', idBoard: boardId, idList: 'backlog',
      name: 'TASK-09 — tarjeta correcta', desc: '', closed: false
    };
    client.getBoardCards = async () => [
      { id: 'long-code', idBoard: boardId, idList: 'backlog', name: 'TASK-090 — otra tarea', desc: '', closed: false },
      { id: 'description-only', idBoard: boardId, idList: 'backlog', name: 'Otra tarea', desc: 'TASK-09', closed: false },
      exactCard
    ];
    client.getCard = async () => ({ ...exactCard });
    client.moveCard = async (id, target) => {
      calls.moves.push({ id, target });
      exactCard.idList = target;
      return { ...exactCard };
    };

    const result = await service.syncTask({ action: 'start', code: 'TASK-09' });

    assert.equal(result.card.id, 'exact');
    assert.deepEqual(calls.moves, [{ id: 'exact', target: 'development' }]);
  });

  it('rechaza códigos ausentes o ambiguos sin mover tarjetas', async () => {
    const missing = setup({ code: 'TASK-03' });
    await assert.rejects(missing.service.syncTask({ action: 'start', code: 'TASK-02' }), /no Trello card.*found/i);
    assert.deepEqual(missing.calls.moves, []);

    const ambiguous = setup();
    ambiguous.client.getBoardCards = async () => [
      { id: 'one', idBoard: boardId, idList: 'backlog', name: 'TASK-01 — one', closed: false },
      { id: 'two', idBoard: boardId, idList: 'backlog', name: 'TASK-01 — two', closed: false }
    ];
    await assert.rejects(ambiguous.service.syncTask({ action: 'start', code: 'TASK-01' }), /more than one|ambiguous/i);
    assert.deepEqual(ambiguous.calls.moves, []);
  });

  it('verifica que la tarjeta pertenezca al tablero antes de moverla', async () => {
    const { service, calls } = setup({
      cardBoardId: 'another-board',
      canonicalBoardId: '6b11f9ae0ffbf7354991b97e'
    });

    await assert.rejects(service.syncTask({ action: 'start', code: 'TASK-01' }), /configured board|board/i);
    assert.deepEqual(calls.moves, []);
  });

  it('es idempotente cuando la tarjeta ya está en la lista destino', async () => {
    const { service, calls } = setup({ listId: 'development' });

    const result = await service.syncTask({ action: 'start', code: 'TASK-01' });

    assert.equal(result.changed, false);
    assert.deepEqual(calls.moves, []);
  });

  it('solo permite finalizar con tests aprobados y desde En desarrollo', async () => {
    const withoutApproval = setup({ listId: 'development' });
    await assert.rejects(
      withoutApproval.service.syncTask({ action: 'finish', code: 'TASK-01' }),
      /tests-passed|tests.*pass/i
    );
    assert.deepEqual(withoutApproval.calls.moves, []);

    const fromTesting = setup({ listId: 'testing' });
    await assert.rejects(
      fromTesting.service.syncTask({ action: 'finish', code: 'TASK-01', testsPassed: true }),
      /transition|state/i
    );
    assert.deepEqual(fromTesting.calls.moves, []);
  });

  it('permite pasar a En revisión cuando los tests pasan', async () => {
    const { service, calls } = setup({ listId: 'development' });

    const result = await service.syncTask({ action: 'finish', code: 'TASK-01', testsPassed: true });

    assert.equal(result.to, 'En revisión');
    assert.deepEqual(calls.moves, [{ id: 'card-1', target: 'review' }]);
  });

  it('solo permite completar desde En revisión y requiere tests aprobados', async () => {
    const withoutApproval = setup({ listId: 'review' });
    await assert.rejects(
      withoutApproval.service.syncTask({ action: 'complete', code: 'TASK-01' }),
      /tests-passed|tests.*pass/i
    );
    assert.deepEqual(withoutApproval.calls.moves, []);

    const { service, calls } = setup({ listId: 'review' });
    const result = await service.syncTask({
      action: 'complete',
      code: 'TASK-01',
      testsPassed: true
    });

    assert.equal(result.from, 'En revisión');
    assert.equal(result.to, 'Completadas');
    assert.equal(result.verified, true);
    assert.deepEqual(calls.moves, [{ id: 'card-1', target: 'completed' }]);
  });

  it('no permite completar desde estados anteriores ni desde En testing', async (t) => {
    for (const listId of ['backlog', 'development', 'testing', 'blocked']) {
      await t.test(listId, async () => {
        const { service, calls } = setup({ listId });

        await assert.rejects(
          service.syncTask({ action: 'complete', code: 'TASK-01', testsPassed: true }),
          /transition|state/i
        );
        assert.deepEqual(calls.moves, []);
      });
    }
  });

  it('permite bloquear desde Backlog, En desarrollo y En revisión', async (t) => {
    for (const [label, listId] of [['Backlog', 'backlog'], ['En desarrollo', 'development'], ['En revisión', 'review']]) {
      await t.test(label, async () => {
        const { service, calls } = setup({ listId });
        const result = await service.syncTask({ action: 'block', code: 'TASK-01' });
        assert.equal(result.to, 'Bloqueadas');
        assert.deepEqual(calls.moves, [{ id: 'card-1', target: 'blocked' }]);
      });
    }
  });

  it('nunca mueve automáticamente desde En testing o Completadas', async (t) => {
    for (const listId of ['testing', 'completed']) {
      await t.test(listId, async () => {
        const { service, calls } = setup({ listId });
        await assert.rejects(service.syncTask({ action: 'block', code: 'TASK-01' }), /transition|state/i);
        assert.deepEqual(calls.moves, []);
      });
    }
  });

  it('rechaza una respuesta de movimiento no verificada', async () => {
    const { service, calls } = setup({ responseListId: 'backlog' });

    await assert.rejects(service.syncTask({ action: 'start', code: 'TASK-01' }), /verify|confirm/i);
    assert.equal(calls.moves.length, 1);
  });
});
