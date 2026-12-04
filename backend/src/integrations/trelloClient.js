const API_BASE_URL = 'https://api.trello.com/1';

export class TrelloClientError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'TrelloClientError';
    this.status = status;
  }
}

export function createTrelloClient({ apiKey, token, boardId, fetchImpl = globalThis.fetch }) {
  if (!apiKey || !token || !boardId || typeof fetchImpl !== 'function') {
    throw new TrelloClientError('Trello client configuration is incomplete');
  }

  async function request(path, { method = 'GET', body } = {}) {
    const headers = {
      Accept: 'application/json',
      Authorization: `OAuth oauth_consumer_key="${apiKey}", oauth_token="${token}"`
    };
    if (body !== undefined) headers['Content-Type'] = 'application/json';

    let response;
    try {
      response = await fetchImpl(`${API_BASE_URL}${path}`, {
        method,
        headers,
        signal: AbortSignal.timeout(15000),
        ...(body === undefined ? {} : { body: JSON.stringify(body) })
      });
    } catch {
      throw new TrelloClientError('Could not connect to the Trello API');
    }

    if (!response.ok) {
      throw new TrelloClientError(`Trello API request failed (HTTP ${response.status})`, response.status);
    }

    try {
      return await response.json();
    } catch {
      throw new TrelloClientError('Trello API returned an invalid response');
    }
  }

  return {
    boardId,
    getBoard() {
      return request(`/boards/${encodeURIComponent(boardId)}?fields=id,name`);
    },
    getBoardLists() {
      return request(`/boards/${encodeURIComponent(boardId)}/lists?filter=all&fields=id,name,closed`);
    },
    getBoardCards() {
      return request(`/boards/${encodeURIComponent(boardId)}/cards?filter=all&fields=id,idBoard,name,desc,idList,closed`);
    },
    getCard(cardId) {
      return request(`/cards/${encodeURIComponent(cardId)}?fields=id,idBoard,name,desc,idList,closed`);
    },
    moveCard(cardId, listId) {
      return request(`/cards/${encodeURIComponent(cardId)}`, {
        method: 'PUT',
        body: { idList: listId }
      });
    }
  };
}
