import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { findRepository, runQualityGate, sourceSnapshot } from './quality-gate.mjs';

const maxRetries = 3;

function readState(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

function runHook(client, input) {
  const isCodex = client === 'codex';
  const event = isCodex ? input.hook_event_name : input.hookEventName;
  const startsTurn = isCodex ? event === 'UserPromptSubmit' : event === 'PreInvocation';
  if ((!startsTurn && event !== 'Stop') || !input.cwd) return {};
  if (!isCodex && startsTurn && input.invocationNum !== 0) return {};

  const sessionId = isCodex ? input.session_id : input.conversationId;
  if (!sessionId || (isCodex && !input.turn_id)) return {};
  const turnKey = isCodex
    ? input.turn_id
    : createHash('sha256')
        .update(input.lastUserInput ?? '')
        .digest('hex');

  const root = findRepository(input.cwd);
  const sessionKey = createHash('sha256')
    .update(JSON.stringify([client, root, sessionId]))
    .digest('hex');
  const stateDirectory = join(tmpdir(), 'sidaewon-stop');
  const statePath = join(stateDirectory, `${sessionKey}.json`);
  const state = readState(statePath);

  if (startsTurn) {
    if (state?.turnKey === turnKey && (isCodex || state.retries > 0)) return {};
    mkdirSync(stateDirectory, { recursive: true });
    const baseline = { turnKey, ...sourceSnapshot(root, true), retries: 0 };
    writeFileSync(statePath, JSON.stringify(baseline), { mode: 0o600 });
    return {};
  }

  if (!state?.fileHashes || (isCodex && state.turnKey !== turnKey)) return {};
  if (!isCodex && input.terminationReason !== 'NO_TOOL_CALL') {
    rmSync(statePath, { force: true });
    return {};
  }
  if (!isCodex && !input.fullyIdle) return {};

  const { fileHashes } = sourceSnapshot(root);
  const files = Object.entries(fileHashes)
    .filter(([file, hash]) => state.fileHashes[file] !== hash)
    .map(([file]) => file);
  const failure = runQualityGate(root, files, state.designClasses);

  if (!failure) {
    rmSync(statePath, { force: true });
    return {};
  }

  const retries = state.retries;
  const summary = `AI Stop Hook · ${failure.stage} failed.\n${failure.details}`;

  if (retries >= maxRetries) {
    const reportPath = join(stateDirectory, `${sessionKey}.log`);
    writeFileSync(reportPath, `${summary}\n`, { mode: 0o600 });
    rmSync(statePath, { force: true });
    const message = `AI Stop Hook reached its retry limit. Report: ${reportPath}`;
    if (isCodex) return { systemMessage: message };
    console.error(message);
    return {};
  }

  writeFileSync(statePath, JSON.stringify({ ...state, retries: retries + 1 }), { mode: 0o600 });
  return {
    decision: isCodex ? 'block' : 'continue',
    reason: `${summary}\nRetry ${retries + 1}/${maxRetries}. Fix issues within the current task scope. Leave unrelated changes in place.`,
  };
}

const client = process.argv[2];
try {
  if (client !== 'codex' && client !== 'antigravity') throw new Error('Unknown Stop hook client.');
  const input = JSON.parse(readFileSync(0, 'utf8'));
  console.log(JSON.stringify(runHook(client, input)));
} catch (error) {
  const message = `AI Stop Hook could not run: ${error.message}`;
  if (client === 'codex') {
    console.log(JSON.stringify({ systemMessage: message }));
  } else {
    console.error(message);
    console.log('{}');
  }
}
