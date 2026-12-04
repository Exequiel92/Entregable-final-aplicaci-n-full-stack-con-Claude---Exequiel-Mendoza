import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createTrelloClient, TrelloClientError } from '../src/integrations/trelloClient.js';
import { parseTrelloCommand, validateTrelloEnvironment } from '../src/integrations/trelloCli.js';
import { withTrelloSyncLock } from '../src/integrations/trelloSyncLock.js';
import { createTrelloTaskSyncService, TrelloSyncError } from '../src/services/trelloTaskSyncService.js';

function sanitizeTaskText(value, secrets = []) {
  let safeText = String(value || '');
  for (const secret of secrets) {
    if (typeof secret === 'string' && secret.length > 0) safeText = safeText.split(secret).join('[credential redacted]');
  }
  return safeText
    .replace(/\b(?:TRELLO_API_KEY|TRELLO_TOKEN|MONGODB_URI|PASSWORD|PASSWD|SECRET|ACCESS_TOKEN|API_KEY)\s*[:=]\s*[^\s,;]+/giu, '[sensitive value redacted]')
    .replace(/mongodb(?:\+srv)?:\/\/[^\s"'<>]+/giu, '[MongoDB URI redacted]');
}

function displayResult(result, output) {
  if (result.changed) {
    output(`${result.code}: ${result.from} → ${result.to} (verified)`);
  } else {
    output(`${result.code}: already in ${result.to}; no move needed`);
  }
}

export async function runTrelloCommand(args = process.argv.slice(2), options = {}) {
  const command = parseTrelloCommand(args);
  const { apiKey, token, boardId } = validateTrelloEnvironment(options.env || process.env);
  const client = createTrelloClient({ apiKey, token, boardId, fetchImpl: options.fetchImpl });
  const service = createTrelloTaskSyncService({ client, boardId });
  const output = options.stdout || console.log;
  const redactWith = [apiKey, token];

  if (command.action === 'show') {
    const details = await service.getTaskDetails(command.code);
    output(`${details.code} — ${sanitizeTaskText(details.name, redactWith)}\nEstado: ${details.status}`);
    if (details.description) output(`\n${sanitizeTaskText(details.description, redactWith)}`);
    return details;
  }

  const lockPath = options.lockPath || resolve(fileURLToPath(new URL('../.trello-sync.lock', import.meta.url)));
  const result = await withTrelloSyncLock(lockPath, () => service.syncTask(command));
  displayResult(result, output);
  return result;
}

function safeErrorMessage(error) {
  if (error instanceof TrelloSyncError || error instanceof TrelloClientError) return error.message;
  return 'Trello synchronization failed. Details were suppressed to protect credentials.';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runTrelloCommand().catch((error) => {
    console.error(safeErrorMessage(error));
    process.exitCode = 1;
  });
}
