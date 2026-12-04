import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createTrelloClient } from '../../src/integrations/trelloClient.js';

const credentials = {
  apiKey: 'fake-key-for-test-only',
  token: 'fake-token-for-test-only',
  boardId: 'bWAOy51D'
};

describe('Trello REST client', () => {
  it('autentica en el header y no incorpora credenciales a la URL', async () => {
    let request;
    const client = createTrelloClient({
      ...credentials,
      fetchImpl: async (url, options) => {
        request = { url: String(url), options };
        return { ok: true, status: 200, json: async () => [] };
      }
    });

    await client.getBoardLists();

    assert.match(request.url, /\/boards\/bWAOy51D\/lists/);
    assert.equal(request.url.includes(credentials.apiKey), false);
    assert.equal(request.url.includes(credentials.token), false);
    assert.equal(
      request.options.headers.Authorization,
      `OAuth oauth_consumer_key="${credentials.apiKey}", oauth_token="${credentials.token}"`
    );
  });

  it('consulta tarjetas y usa el endpoint de actualización solo al mover', async () => {
    const requests = [];
    const client = createTrelloClient({
      ...credentials,
      fetchImpl: async (url, options = {}) => {
        requests.push({ url: String(url), options });
        return { ok: true, status: 200, json: async () => ({ idList: 'target-list' }) };
      }
    });

    await client.getBoardCards();
    await client.getCard('card-id');
    await client.moveCard('card-id', 'target-list');

    assert.match(requests[0].url, /\/boards\/bWAOy51D\/cards\?/);
    assert.match(requests[1].url, /\/cards\/card-id\?/);
    assert.equal(requests[2].options.method, 'PUT');
    assert.deepEqual(JSON.parse(requests[2].options.body), { idList: 'target-list' });
    for (const request of requests) {
      assert.equal(request.url.includes(credentials.apiKey), false);
      assert.equal(request.url.includes(credentials.token), false);
    }
  });

  it('consulta la identidad canónica del tablero a partir del shortLink configurado', async () => {
    let requestedUrl;
    const client = createTrelloClient({
      ...credentials,
      fetchImpl: async (url) => {
        requestedUrl = String(url);
        return { ok: true, status: 200, json: async () => ({ id: 'canonical-board-id', name: 'Board' }) };
      }
    });

    const result = await client.getBoard();

    assert.match(requestedUrl, /\/boards\/bWAOy51D\?fields=id,name/);
    assert.equal(result.id, 'canonical-board-id');
  });

  it('no filtra ni expone el cuerpo de error de Trello', async () => {
    const client = createTrelloClient({
      ...credentials,
      fetchImpl: async () => ({
        ok: false,
        status: 401,
        json: async () => ({ message: `${credentials.token} response detail` })
      })
    });

    await assert.rejects(client.getBoardLists(), (error) => {
      assert.equal(error.status, 401);
      assert.equal(error.message.includes(credentials.apiKey), false);
      assert.equal(error.message.includes(credentials.token), false);
      assert.equal(error.message.includes('response detail'), false);
      return true;
    });
  });

  it('reemplaza errores de transporte por un mensaje seguro', async () => {
    const client = createTrelloClient({
      ...credentials,
      fetchImpl: async () => { throw new Error(`network details ${credentials.token}`); }
    });

    await assert.rejects(client.getBoardLists(), (error) => {
      assert.equal(error.message.includes(credentials.apiKey), false);
      assert.equal(error.message.includes(credentials.token), false);
      assert.match(error.message, /Trello/);
      return true;
    });
  });
});
