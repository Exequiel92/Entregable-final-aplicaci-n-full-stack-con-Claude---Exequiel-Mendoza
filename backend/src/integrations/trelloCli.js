import { TrelloSyncError } from '../services/trelloTaskSyncService.js';

const SUPPORTED_ACTIONS = new Set(['show', 'start', 'finish', 'complete', 'block', 'unblock', 'reopen']);

export function parseTrelloCommand(args) {
  if (!Array.isArray(args) || args.length < 2 || args.length > 3) {
    throw new TrelloSyncError('Usage: trello <show|start|finish|complete|block|unblock|reopen> <HU-XX|TASK-XX> [--tests-passed]');
  }

  const [action, rawCode, flag] = args;
  if (!SUPPORTED_ACTIONS.has(action)) throw new TrelloSyncError('Unsupported Trello command');
  if (typeof rawCode !== 'string' || !/^(?:HU|TASK)-\d{2}$/iu.test(rawCode)) {
    throw new TrelloSyncError('Task code must use the exact HU-XX or TASK-XX format');
  }
  if (['finish', 'complete'].includes(action) && flag !== '--tests-passed') {
    throw new TrelloSyncError(`${action} requires --tests-passed after the task code`);
  }
  if (!['finish', 'complete'].includes(action) && flag !== undefined) {
    throw new TrelloSyncError('Unexpected command argument');
  }

  return {
    action,
    code: rawCode.toUpperCase(),
    testsPassed: ['finish', 'complete'].includes(action)
  };
}

export function validateTrelloEnvironment(env) {
  const missing = ['TRELLO_API_KEY', 'TRELLO_TOKEN', 'TRELLO_BOARD_ID']
    .filter((name) => typeof env[name] !== 'string' || env[name].trim().length === 0);
  if (missing.length) {
    throw new TrelloSyncError(`Missing required environment variable names: ${missing.join(', ')}`);
  }
  return {
    apiKey: env.TRELLO_API_KEY,
    token: env.TRELLO_TOKEN,
    boardId: env.TRELLO_BOARD_ID
  };
}
