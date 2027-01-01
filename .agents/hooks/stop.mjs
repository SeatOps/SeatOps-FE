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
  const deletedTypeScript = Object.keys(state.fileHashes).some(
    (file) => /\.tsx?$/.test(file) && !Object.hasOwn(fileHashes, file),
  );
  const failures = runQualityGate(root, files, state.designClasses, deletedTypeScript);

  if (failures.length === 0) {
    rmSync(statePath, { force: true });
    return {};
  }

  const retries = state.retries;
  const summary = failures
    .map(({ stage, details }) => `AI Stop Hook · ${stage} failed.\n${details}`)
    .join('\n\n');
  const [firstFailure] = failures;
  let typeScriptFailure = null;
  if (failures.length === 1 && firstFailure.stage === 'TypeScript') {
    const sourceHashes = Object.keys(fileHashes)
      .sort()
      .map((file) => [file, fileHashes[file]]);
    typeScriptFailure = createHash('sha256')
      .update(JSON.stringify([sourceHashes, firstFailure.outputHash]))
      .digest('hex');
  }
  const repeatedTypeScriptFailure =
    typeScriptFailure !== null && typeScriptFailure === state.typeScriptFailure;

  if (repeatedTypeScriptFailure || retries >= maxRetries) {
    const reportPath = join(stateDirectory, `${sessionKey}.log`);
    writeFileSync(reportPath, `${summary}\n`, { mode: 0o600 });
    rmSync(statePath, { force: true });
    const reason = repeatedTypeScriptFailure
      ? 'stopped retrying after an unchanged TypeScript failure.'
      : 'reached its retry limit.';
    const message = `AI Stop Hook ${reason} Report: ${reportPath}`;
    if (isCodex) return { systemMessage: message };
    console.error(message);
    return {};
  }

  writeFileSync(statePath, JSON.stringify({ ...state, retries: retries + 1, typeScriptFailure }), {
    mode: 0o600,
  });
  const guidance = ['Fix issues within the current task scope. Leave unrelated changes in place.'];
  if (failures.some(({ stage }) => stage === 'Prettier')) {
    guidance.push(
      'Run Prettier --write only on individual paths you directly edited in this task. Report formatting issues in other files without modifying them.',
    );
  }
  return {
    decision: isCodex ? 'block' : 'continue',
    reason: `${summary}\nRetry ${retries + 1}/${maxRetries}. ${guidance.join(' ')}`,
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
