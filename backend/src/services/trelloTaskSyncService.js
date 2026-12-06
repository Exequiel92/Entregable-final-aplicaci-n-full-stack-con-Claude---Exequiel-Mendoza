const STATUS_NAMES = [
  'Backlog',
  'En desarrollo',
  'En revisión',
  'En testing',
  'Completadas',
  'Bloqueadas'
];

const TRANSITIONS = {
  start: { from: ['Backlog'], to: 'En desarrollo' },
  finish: { from: ['En desarrollo'], to: 'En revisión' },
  complete: { from: ['En revisión'], to: 'Completadas' },
  block: { from: ['Backlog', 'En desarrollo', 'En revisión'], to: 'Bloqueadas' },
  unblock: { from: ['Bloqueadas'], to: 'En desarrollo' },
  reopen: { from: ['En revisión'], to: 'Backlog' }
};

export class TrelloSyncError extends Error {
  constructor(message) {
    super(message);
    this.name = 'TrelloSyncError';
  }
}

function normalizeListName(name) {
  return String(name || '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()
    .toLocaleLowerCase('es');
}

function validateCode(value) {
  if (typeof value !== 'string' || !/^(?:HU|TASK)-\d{2}$/iu.test(value)) {
    throw new TrelloSyncError('Task code must use the exact HU-XX or TASK-XX format');
  }
  return value.toUpperCase();
}

function hasExactCodeInTitle(title, code) {
  const escaped = code.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
  return new RegExp(`(^|[^A-Z0-9-])${escaped}(?=$|[^A-Z0-9-])`, 'iu').test(title || '');
}

function resolveLists(lists) {
  const activeLists = lists.filter((list) => !list.closed);
  const resolved = new Map();

  for (const expectedName of STATUS_NAMES) {
    const matches = activeLists.filter((list) => normalizeListName(list.name) === normalizeListName(expectedName));
    if (matches.length !== 1) {
      const reason = matches.length === 0 ? 'is missing' : 'is ambiguous';
      throw new TrelloSyncError(`Required Trello list "${expectedName}" ${reason}`);
    }
    resolved.set(normalizeListName(expectedName), matches[0]);
  }

  return resolved;
}

function requireBoardCard(card, canonicalBoardId) {
  if (!card || card.idBoard !== canonicalBoardId) {
    throw new TrelloSyncError('The task card does not belong to the configured Trello board');
  }
  if (card.closed) {
    throw new TrelloSyncError('The task card is archived and cannot be moved');
  }
}

function statusForList(listsById, listId) {
  const list = [...listsById.values()].find((candidate) => candidate.id === listId);
  if (!list) throw new TrelloSyncError('The card is in a list outside the configured workflow');
  return list.name;
}

function findUniqueCard(cards, code) {
  const matches = cards.filter((card) => !card.closed && hasExactCodeInTitle(card.name, code));
  if (matches.length === 0) throw new TrelloSyncError(`No Trello card was found for ${code}`);
  if (matches.length > 1) throw new TrelloSyncError(`More than one Trello card matches ${code}`);
  return matches[0];
}

export function createTrelloTaskSyncService({ client, boardId = client?.boardId }) {
  if (!client || !boardId) throw new TrelloSyncError('Trello sync service configuration is incomplete');

  async function loadTask(code) {
    const canonicalCode = validateCode(code);
    const board = await client.getBoard();
    if (!board || typeof board.id !== 'string' || board.id.length === 0) {
      throw new TrelloSyncError('Could not resolve the canonical ID of the configured Trello board');
    }
    const canonicalBoardId = board.id;
    const lists = resolveLists(await client.getBoardLists());
    const boardCard = findUniqueCard(await client.getBoardCards(), canonicalCode);
    requireBoardCard(boardCard, canonicalBoardId);

    // Refresh the card immediately before using its state so stale board snapshots fail closed.
    const card = await client.getCard(boardCard.id);
    if (card?.id !== boardCard.id) throw new TrelloSyncError('Trello returned a different card than requested');
    requireBoardCard(card, canonicalBoardId);
    if (!hasExactCodeInTitle(card.name, canonicalCode)) {
      throw new TrelloSyncError(`The title for ${canonicalCode} changed during synchronization`);
    }

    return { code: canonicalCode, card, lists, canonicalBoardId };
  }

  return {
    async getTaskDetails(code) {
      const { code: canonicalCode, card, lists } = await loadTask(code);
      return {
        code: canonicalCode,
        name: card.name,
        description: card.desc || '',
        status: statusForList(lists, card.idList)
      };
    },

    async syncTask({ action, code, testsPassed = false }) {
      const transition = TRANSITIONS[action];
      if (!transition) throw new TrelloSyncError('Unsupported Trello task transition');
      if (['finish', 'complete'].includes(action) && testsPassed !== true) {
        throw new TrelloSyncError(`The ${action} transition requires the --tests-passed confirmation`);
      }

      const { code: canonicalCode, card, lists, canonicalBoardId } = await loadTask(code);
      const currentStatus = statusForList(lists, card.idList);
      const targetList = lists.get(normalizeListName(transition.to));
      if (!targetList) throw new TrelloSyncError(`Required Trello list "${transition.to}" is missing`);

      if (normalizeListName(currentStatus) === normalizeListName(transition.to)) {
        return { code: canonicalCode, card, from: currentStatus, to: transition.to, changed: false, verified: true };
      }

      if (!transition.from.some((name) => normalizeListName(name) === normalizeListName(currentStatus))) {
        throw new TrelloSyncError(`Transition ${currentStatus} → ${transition.to} is not allowed for ${canonicalCode}`);
      }

      await client.moveCard(card.id, targetList.id);
      const verifiedCard = await client.getCard(card.id);
      requireBoardCard(verifiedCard, canonicalBoardId);
      if (verifiedCard.idList !== targetList.id) {
        throw new TrelloSyncError(`Trello did not confirm the move of ${canonicalCode} to ${transition.to}`);
      }

      return {
        code: canonicalCode,
        card: verifiedCard,
        from: currentStatus,
        to: transition.to,
        changed: true,
        verified: true
      };
    }
  };
}
