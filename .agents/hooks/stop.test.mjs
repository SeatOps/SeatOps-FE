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

test('Stop hooks run the shared checks and stop requesting retries after the limit', async (context) => {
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
  function formatFixture() {
    execFileSync(
      process.execPath,
      [join(root, 'node_modules', 'prettier', 'bin', 'prettier.cjs'), '--write', '--', fixture],
      { cwd: root },
    );
  }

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
  const userEdit = '.test{color:red}';
  writeFileSync(css, userEdit);
  const codexFormat = invoke('codex', codex);
  assert.equal(codexFormat.decision, 'block');
  assert.match(codexFormat.reason, /Prettier failed.*src\/new\.css.*Retry 1\/3/s);
  assert.match(codexFormat.reason, /only on individual paths you directly edited/);
  const antigravityFormat = invoke('antigravity', antigravity);
  assert.equal(antigravityFormat.decision, 'continue');
  assert.match(antigravityFormat.reason, /Prettier failed.*src\/new\.css.*Retry 1\/3/s);

  await context.test('an unchanged Prettier error in a user edit stops retries', () => {
    const stopped = invoke('codex', codex);
    assert.equal(stopped.decision, undefined);
    assert.match(stopped.systemMessage, /stopped retrying after unchanged check failures/);
    const report = stopped.systemMessage.split('Report: ')[1];
    context.after(() => rmSync(report, { force: true }));
    assert.match(readFileSync(report, 'utf8'), /Prettier failed.*src\/new\.css/s);
    assert.deepEqual(invoke('antigravity', antigravity), {});
    assert.equal(readFileSync(css, 'utf8'), userEdit);
  });
  assert.equal(readFileSync(fixture, 'utf8'), original);

  writeFileSync(css, '.test {\n  color: red;\n}\n');
  assert.deepEqual(invoke('codex', codex), {});
  assert.deepEqual(invoke('antigravity', antigravity), {});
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

  formatFixture();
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
  writeFileSync(css, '.test {\n  color: blue;\n}\n');
  assert.match(invoke('codex', continuation).reason, /Retry 2\/3/);
  writeFileSync(css, '.test {\n  color: green;\n}\n');
  assert.match(invoke('codex', continuation).reason, /Retry 3\/3/);
  writeFileSync(css, '.test {\n  color: purple;\n}\n');
  const exhausted = invoke('codex', continuation);
  assert.equal(exhausted.decision, undefined);
  assert.match(exhausted.systemMessage, /reached its retry limit/);
  const report = exhausted.systemMessage.split('Report: ')[1];
  context.after(() => rmSync(report, { force: true }));
  assert.match(readFileSync(report, 'utf8'), /Design tokens failed/);

  writeFileSync(
    fixture,
    original.replace('text-[15px]', 'text-[15px] typo-md-bold shadow-default'),
  );
  formatFixture();
  assert.deepEqual(invoke('antigravity', { ...antigravity, executionNum: 1 }), {});
  assert.deepEqual(invoke('codex', codex), {});

  await context.test(
    'a TypeScript deletion triggers type checking even when other checks fail',
    () => {
      const dependency = join(root, 'src', 'dependency.tsx');
      const dependencySource = 'export const value = 1;\n';
      writeFileSync(dependency, dependencySource);
      execFileSync('git', ['-C', root, 'add', '--', 'src/dependency.tsx']);
      writeFileSync(join(root, 'src', 'consumer.ts'), 'export {value} from "./dependency";\n');

      assert.deepEqual(invoke('codex', codexStart), {});
      assert.deepEqual(invoke('antigravity', antigravityStart), {});
      rmSync(dependency);

      const codexResult = invoke('codex', codex);
      assert.equal(codexResult.decision, 'block');
      assert.match(codexResult.reason, /TypeScript failed.*consumer\.ts.*TS2307.*\.\/dependency/s);
      const antigravityResult = invoke('antigravity', antigravity);
      assert.equal(antigravityResult.decision, 'continue');
      assert.match(
        antigravityResult.reason,
        /TypeScript failed.*consumer\.ts.*TS2307.*\.\/dependency/s,
      );

      const brokenCss = join(root, 'src', 'unformatted.css');
      const unformattedCss = '.test{color:red}';
      writeFileSync(brokenCss, unformattedCss);
      const brokenComponent = join(root, 'src', 'BrokenFixture.tsx');
      writeFileSync(
        brokenComponent,
        'export function BrokenFixture(value: any) {\n  return <div className="bg-[#123456]">{value}</div>;\n}\n',
      );

      for (const [client, input, decision] of [
        ['codex', codex, 'block'],
        ['antigravity', antigravity, 'continue'],
      ]) {
        const result = invoke(client, input);
        assert.equal(result.decision, decision);
        assert.match(result.reason, /Prettier failed.*src\/unformatted\.css/s);
        assert.match(result.reason, /ESLint failed.*no-explicit-any/s);
        assert.match(result.reason, /Design tokens failed.*bg-\[#123456\]/s);
        assert.match(result.reason, /TypeScript failed.*consumer\.ts.*TS2307.*\.\/dependency/s);
      }
      assert.equal(readFileSync(brokenCss, 'utf8'), unformattedCss);

      rmSync(brokenCss);
      rmSync(brokenComponent);
      writeFileSync(dependency, dependencySource);
      assert.deepEqual(invoke('codex', codex), {});
      assert.deepEqual(invoke('antigravity', antigravity), {});
    },
  );

  await context.test('an unchanged TypeScript failure stops retries and writes a report', () => {
    writeFileSync(join(root, 'src', 'existing-error.ts'), 'export const count: number = "old";\n');
    assert.deepEqual(invoke('codex', codexStart), {});
    assert.deepEqual(invoke('antigravity', antigravityStart), {});
    const edited = join(root, 'src', 'edited.ts');
    writeFileSync(edited, 'export const value = 1;\n');

    const firstFailure = invoke('codex', codex);
    assert.match(firstFailure.reason, /TypeScript failed.*existing-error\.ts.*TS2322.*Retry 1\/3/s);
    assert.match(invoke('antigravity', antigravity).reason, /TypeScript failed.*Retry 1\/3/s);

    writeFileSync(edited, 'export const value = 2;\n');
    assert.match(invoke('codex', continuation).reason, /TypeScript failed.*Retry 2\/3/s);

    const stopped = invoke('codex', continuation);
    assert.equal(stopped.decision, undefined);
    assert.match(stopped.systemMessage, /stopped retrying after unchanged check failures/);
    const report = stopped.systemMessage.split('Report: ')[1];
    context.after(() => rmSync(report, { force: true }));
    assert.match(readFileSync(report, 'utf8'), /TypeScript failed.*existing-error\.ts.*TS2322/s);
    assert.deepEqual(invoke('codex', continuation), {});

    assert.match(invoke('antigravity', antigravity).reason, /TypeScript failed.*Retry 2\/3/s);
    assert.deepEqual(invoke('antigravity', antigravity), {});
  });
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
