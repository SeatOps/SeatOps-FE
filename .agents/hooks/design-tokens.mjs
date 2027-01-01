import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const arbitraryClass =
  /(?<![\w-])(?<prefix>(?:(?:[\w@*/.-]+)?(?:\[[^\]\s]+\])?:)*!?)(?<utility>[\w-]+)-\[(?<value>[^\]\r\n]+)\](?<suffix>(?:\/(?:[\w.%]+|\[[^\]\s]+\]))?!?)/g;
const colorUtility =
  /^(?:bg|text|border(?:-[trblxyse])?|ring(?:-offset)?|outline|fill|stroke|decoration|from|via|to|shadow)$/;
const radiusUtility = /^rounded(?:-(?:[trblse]|[tb][lr]|[se][se]))?$/;
const hexValue = /^#([\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/i;
const colorFunction = /^(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/i;
const rgbValue = /^rgba?\(([^()]*)\)$/i;
const length = /^(?:0|(?:\d*\.)?\d+(?:px|rem|em|%))$/;
const boxShadow =
  /(?:^|\s)-?(?:\d+(?:\.\d+)?|\.\d+)(?:px|rem|em)?\s+-?(?:\d+(?:\.\d+)?|\.\d+)(?:px|rem|em)?(?:\s|$)/;
const tokenException = /\/\/\s*harness-ignore-token\b/;

function styleCategory(utility, value) {
  if (colorUtility.test(utility) && (hexValue.test(value) || colorFunction.test(value)))
    return 'color';
  if (utility === 'text' && length.test(value)) return 'text';
  if (radiusUtility.test(utility) && length.test(value)) return 'radius';
  if (utility === 'shadow' && boxShadow.test(value)) return 'shadow';
  return null;
}

export function designViolations(source) {
  const lines = source.split(/\r?\n/);
  return lines.flatMap((line, index) => {
    if (tokenException.test(line) || tokenException.test(lines[index - 1] ?? '')) return [];
    return Array.from(line.matchAll(arbitraryClass)).flatMap(
      ([className, prefix, utility, raw, suffix]) => {
        const value = raw
          .replace(/^(?:color|length):/, '')
          .replaceAll('_', ' ')
          .trim()
          .toLowerCase();
        const category = styleCategory(utility, value);
        if (!category) return [];
        return [{ className, prefix, utility, value, suffix, category, line: index + 1 }];
      },
    );
  });
}

function normalizeColor(value) {
  const hex = value.match(hexValue)?.[1];
  if (hex) {
    const components =
      hex.length <= 4 ? [...hex].map((digit) => digit.repeat(2)) : hex.match(/../g);
    const [red, green, blue, alpha = 255] = components.map((component) => parseInt(component, 16));
    return `${red} ${green} ${blue} / ${alpha / 255}`;
  }

  const rgb = value.match(rgbValue)?.[1];
  if (!rgb) return value;
  const components = rgb.trim().split(/[\s,/]+/);
  if (components.length < 3 || components.length > 4) return value;
  const [red, green, blue, alpha = '1'] = components;
  function colorComponent(component, maximum) {
    return component.endsWith('%') ? (parseFloat(component) / 100) * maximum : Number(component);
  }
  const channels = [red, green, blue].map((component) => colorComponent(component, 255));
  const opacity = colorComponent(alpha, 1);
  if (![...channels, opacity].every(Number.isFinite)) return value;
  return `${channels.join(' ')} / ${opacity}`;
}

function normalizeValue(category, value) {
  if (category === 'color') return normalizeColor(value);
  if (category !== 'shadow') return value === '0px' ? '0' : value;

  const color = value.match(/\brgba?\([^()]+\)|#[\da-f]{3,8}\b/i)?.[0];
  if (!color || value.includes('var(')) return value;
  const dimensions = value
    .replace(color, '')
    .trim()
    .split(/\s+/)
    .map((part) => (part === '0px' ? '0' : part));
  if (dimensions.length === 4 && dimensions[3] === '0') dimensions.pop();
  return `${dimensions.join(' ')} | ${normalizeColor(color)}`;
}

function tokenNames(root) {
  const theme = readFileSync(join(root, 'src/styles/theme.css'), 'utf8');
  const tokens = new Map();
  const declarations = theme
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .matchAll(/--(color|text|radius|shadow)-([\w-]+)\s*:\s*([^;]+);/g);
  for (const [, category, name, value] of declarations) {
    if (name.includes('--') || value.startsWith('var(')) continue;
    const key = `${category}:${normalizeValue(category, value.trim().toLowerCase())}`;
    if (!tokens.has(key)) tokens.set(key, name);
  }
  return tokens;
}

export function designTokenErrors(root, files, baseline) {
  const errors = [];
  for (const file of files) {
    if (!file.endsWith('.tsx')) continue;
    const existing = new Map();
    for (const className of baseline[file] ?? []) {
      existing.set(className, (existing.get(className) ?? 0) + 1);
    }
    const source = readFileSync(join(root, file), 'utf8');
    for (const violation of designViolations(source)) {
      const count = existing.get(violation.className) ?? 0;
      if (count > 0) {
        existing.set(violation.className, count - 1);
      } else {
        errors.push({ file, ...violation });
      }
    }
  }
  if (errors.length === 0) return [];

  const tokens = tokenNames(root);
  return errors.map(({ file, line, className, prefix, utility, value, suffix, category }) => {
    const token = tokens.get(`${category}:${normalizeValue(category, value)}`);
    const replacement = token
      ? `Use ${prefix}${utility}-${token}${suffix}.`
      : 'Use a design token from src/styles/theme.css.';
    return `${file}:${line} ${className}: ${replacement}`;
  });
}
