import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, realpathSync } from 'node:fs';
import { isAbsolute, join, relative, sep } from 'node:path';
import { designTokenErrors, designViolations } from './design-tokens.mjs';

const sourceFile = /^src\/.*\.(?:tsx?|css)$/;

function git(cwd, args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', windowsHide: true });
}

export function findRepository(cwd) {
  return realpathSync(git(cwd, ['rev-parse', '--show-toplevel']).trimEnd());
}

export function sourceSnapshot(root, captureDesignClasses = false) {
  const paths = git(root, [
    'ls-files',
    '-z',
    '--cached',
    '--others',
    '--exclude-standard',
    '--',
    'src/',
  ]);
  const fileHashes = {};
  const designClasses = {};

  for (const file of new Set(paths.split('\0'))) {
    if (!sourceFile.test(file)) continue;
    const path = join(root, file);
    try {
      if (!lstatSync(path, { throwIfNoEntry: false })?.isFile()) continue;
      const location = relative(root, realpathSync(path));
      if (isAbsolute(location) || !location.startsWith(`src${sep}`)) continue;
      const content = readFileSync(path);
      fileHashes[file] = createHash('sha256').update(content).digest('hex');
      if (captureDesignClasses && file.endsWith('.tsx')) {
        const classes = designViolations(content.toString('utf8')).map(
          ({ className }) => className,
        );
        if (classes.length > 0) designClasses[file] = classes;
      }
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  return { fileHashes, designClasses };
}

function checkFailure(stage, output, details = output.slice(-4000)) {
  return {
    stage,
    details,
    outputHash: createHash('sha256').update(output).digest('hex'),
  };
}

function runTool(root, stage, bin, args) {
  const result = spawnSync(process.execPath, [join(root, 'node_modules', bin), ...args], {
    cwd: root,
    encoding: 'utf8',
    timeout: 30_000,
    windowsHide: true,
  });

  if (result.status === 0) return null;

  const output =
    [result.error?.message, result.stdout, result.stderr].filter(Boolean).join('\n').trim() ||
    `Process ended with ${result.signal}.`;
  return checkFailure(stage, output);
}

export function runQualityGate(root, files, baselineDesignClasses, deletedTypeScript) {
  const failures = [];
  if (files.length > 0) {
    const formatting = runTool(root, 'Prettier', 'prettier/bin/prettier.cjs', [
      '--check',
      ...files,
    ]);
    if (formatting) failures.push(formatting);
  }

  const typeScriptFiles = files.filter((file) => /\.tsx?$/.test(file));

  if (typeScriptFiles.length > 0) {
    const lint = runTool(root, 'ESLint', 'eslint/bin/eslint.js', typeScriptFiles);
    if (lint) failures.push(lint);

    const designErrors = designTokenErrors(root, typeScriptFiles, baselineDesignClasses);
    if (designErrors.length > 0) {
      failures.push(
        checkFailure(
          'Design tokens',
          designErrors.join('\n'),
          designErrors.slice(0, 20).join('\n'),
        ),
      );
    }
  }

  if (typeScriptFiles.length > 0 || deletedTypeScript) {
    const typeScript = runTool(root, 'TypeScript', 'typescript/bin/tsc', ['-b', '--noEmit']);
    if (typeScript) failures.push(typeScript);
  }

  return failures;
}
