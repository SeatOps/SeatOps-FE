import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { designTokenErrors } from './design-tokens.mjs';

const project = fileURLToPath(new URL('../../', import.meta.url));
const hook = fileURLToPath(new URL('stop.mjs', import.meta.url));
const antigravityConfig = JSON.parse(readFileSync(join(project, '.agents/hooks.json'), 'utf8'));

test('Stop hooks run the shared checks and stop requesting retries after the limit', (context) => {
  const root = mkdtempSync(join(tmpdir(), 'sidaewon-stop-test-'));
  context.after(() => rmSync(root, { recursive: true, force: true }));
  execFileSync('git', ['init', '--quiet', root]);
  mkdirSync(join(root, 'src', 'styles'), { recursive: true });
  copyFileSync(join(project, 'src/styles/theme.css'), join(root, 'src/styles/theme.css'));
  copyFileSync(join(project, 'eslint.config.js'), join(root, 'eslint.config.js'));
  writeFileSync(join(root, 'package.json'), '{"type":"module"}');
  writeFileSync(
    join(root, 'tsconfig.json'),
    '{"compilerOptions":{"jsx":"react-jsx","module":"esnext","moduleResolution":"bundler","types":["react"],"skipLibCheck":true},"include":["src"]}',
  );
  symlinkSync(join(project, 'node_modules'), join(root, 'node_modules'), 'junction');

  const codex = {
    hook_event_name: 'Stop',
    session_id: root,
    turn_id: 'test-turn',
    cwd: root,
  };
  const antigravity = {
    hookEventName: 'Stop',
    conversationId: root,
    cwd: root,
    fullyIdle: true,
    terminationReason: 'NO_TOOL_CALL',
    executionNum: 0,
  };
  function invoke(client, input) {
    if (client === 'antigravity') {
      const [{ command }] = antigravityConfig['sidaewon-quality'][input.hookEventName];
      assert.ok(command, 'Antigravity must declare its command directly');
      const isWindows = process.platform === 'win32';
      return JSON.parse(
        execFileSync(isWindows ? 'cmd.exe' : 'sh', [isWindows ? '/c' : '-c', command], {
          cwd: join(project, '.agents'),
          input: JSON.stringify(input),
        }),
      );
    }
    return JSON.parse(
      execFileSync(process.execPath, [hook, client], { input: JSON.stringify(input) }),
    );
  }

  const fixture = join(root, 'src', 'Stop hook fixture.tsx');
  const original = 'export function StopFixture(){return <div className="text-[15px]"/>}\n';
  writeFileSync(fixture, original);
  execFileSync('git', ['-C', root, 'add', '--', 'src/Stop hook fixture.tsx']);
  const codexStart = { ...codex, hook_event_name: 'UserPromptSubmit' };
  const antigravityStart = { ...antigravity, hookEventName: 'PreInvocation', invocationNum: 0 };
  assert.deepEqual(invoke('codex', codex), {});
  assert.deepEqual(invoke('codex', codexStart), {});
  assert.deepEqual(invoke('antigravity', antigravityStart), {});
  assert.deepEqual(invoke('codex', codex), {});
  assert.deepEqual(invoke('antigravity', antigravity), {});
  assert.equal(readFileSync(fixture, 'utf8'), original);

  assert.deepEqual(invoke('codex', codexStart), {});
  assert.deepEqual(invoke('antigravity', antigravityStart), {});
  const css = join(root, 'src', 'new.css');
  writeFileSync(css, '.test{color:red}');
  assert.deepEqual(invoke('codex', codex), {});
  assert.deepEqual(invoke('antigravity', antigravity), {});
  assert.match(readFileSync(css, 'utf8'), /color: red;/);
  assert.equal(readFileSync(fixture, 'utf8'), original);

  assert.deepEqual(invoke('codex', codexStart), {});
  assert.deepEqual(invoke('antigravity', antigravityStart), {});
  const addedClasses = [
    'data-[state=open]:bg-[#FCFCFC]/50',
    'text-[14px]',
    'rounded-t-[20px]',
    'shadow-[0_0_10px_0_rgba(0,0,0,0.10)]',
    'bg-[#123456]',
  ];
  writeFileSync(fixture, original.replace('text-[15px]', `text-[15px] ${addedClasses.join(' ')}`));
  assert.deepEqual(invoke('antigravity', { ...antigravity, fullyIdle: false }), {});
  assert.deepEqual(invoke('antigravity', { ...antigravityStart, invocationNum: 1 }), {});
  assert.match(readFileSync(fixture, 'utf8'), /StopFixture\(\)\{/);

  const first = invoke('codex', codex);
  assert.equal(first.decision, 'block');
  assert.match(first.reason, /Design tokens failed.*Retry 1\/3/s);
  assert.match(first.reason, /Use data-\[state=open\]:bg-gray-05\/50\./);
  assert.match(first.reason, /Use text-m\./);
  assert.match(first.reason, /Use rounded-t-lg\./);
  assert.match(first.reason, /Use shadow-default\./);
  assert.match(first.reason, /bg-\[#123456\]: Use a design token/);
  assert.doesNotMatch(first.reason, /text-\[15px\]/);
  assert.match(readFileSync(fixture, 'utf8'), /StopFixture\(\) \{/);

  const team = invoke('antigravity', antigravity);
  assert.equal(team.decision, 'continue');
  assert.match(team.reason, /Design tokens failed.*Retry 1\/3/s);
  assert.deepEqual(invoke('antigravity', antigravityStart), {});
  assert.deepEqual(invoke('codex', codexStart), {});

  const continuation = { ...codex, stop_hook_active: true };
  assert.match(invoke('codex', continuation).reason, /Retry 2\/3/);
  assert.match(invoke('codex', continuation).reason, /Retry 3\/3/);
  const exhausted = invoke('codex', continuation);
  assert.equal(exhausted.decision, undefined);
  const report = exhausted.systemMessage.split('Report: ')[1];
  context.after(() => rmSync(report, { force: true }));
  assert.match(readFileSync(report, 'utf8'), /Design tokens failed/);

  writeFileSync(
    fixture,
    original.replace('text-[15px]', 'text-[15px] typo-md-bold shadow-default'),
  );
  assert.deepEqual(invoke('antigravity', { ...antigravity, executionNum: 1 }), {});
  assert.deepEqual(invoke('codex', codex), {});
});

test('only excess occurrences are reported and exceptions still apply', (context) => {
  const root = mkdtempSync(join(tmpdir(), 'sidaewon-design-token-test-'));
  context.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'src', 'styles'), { recursive: true });
  writeFileSync(join(root, 'src/styles/theme.css'), '@theme { --color-panel: #fcfcfc; }');
  const file = 'src/DesignFixture.tsx';
  writeFileSync(
    join(root, file),
    [
      '// harness-ignore-token',
      'const exception = "rounded-[13px] shadow-[0_0_15px_#000]";',
      'const legacy = "bg-[#fcfcfc]";',
      'const newOccurrence = "bg-[#fcfcfc]";',
      'const rgbColor = "bg-[rgb(252_252_252)]";',
      'const layout = "p-[10px] gap-[11px] text-(length:--custom-size) typo-md-bold";',
    ].join('\n'),
  );
  assert.deepEqual(designTokenErrors(root, [file], { [file]: ['bg-[#fcfcfc]'] }), [
    `${file}:4 bg-[#fcfcfc]: Use bg-panel.`,
    `${file}:5 bg-[rgb(252_252_252)]: Use bg-panel.`,
  ]);
});
