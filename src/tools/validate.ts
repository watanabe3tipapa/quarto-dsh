import { parse } from 'yaml';
import {
  knowledge,
  isKnownCommonMetadata,
  isKnownExecuteKey,
  isKnownFormatKey,
  getFormatKeys,
  type YamlKeySpec,
} from '../knowledge/index.js';

export interface LintIssue {
  file: string;
  path: string;
  message: string;
  severity: 'error' | 'warning' | 'info';
}

export interface LintResult {
  ok: boolean;
  issues: LintIssue[];
}

function push(
  issues: LintIssue[],
  file: string,
  path: string,
  message: string,
  severity: 'error' | 'warning' | 'info' = 'error',
): void {
  issues.push({ file, path, message, severity });
}

function validateSpec(
  file: string,
  path: string,
  value: unknown,
  spec: YamlKeySpec,
  issues: LintIssue[],
): void {
  if (spec.type === 'enum' && spec.values) {
    if (typeof value === 'string' && !spec.values.includes(value)) {
      push(
        issues,
        file,
        path,
        `値 '${value}' は実在しません。有効な値: ${spec.values.join(', ')}`,
      );
    }
    return;
  }
  if (
    spec.type === 'object' &&
    spec.children &&
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value)
  ) {
    for (const [childKey, childValue] of Object.entries(value as Record<string, unknown>)) {
      const childSpec = spec.children[childKey];
      if (!childSpec) {
        push(issues, file, `${path}.${childKey}`, `未知のキー: '${childKey}'`);
        continue;
      }
      validateSpec(file, `${path}.${childKey}`, childValue, childSpec, issues);
    }
  }
}

function validateFormatSection(
  file: string,
  value: unknown,
  issues: LintIssue[],
): void {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return;
  for (const [format, formatConfig] of Object.entries(value as Record<string, unknown>)) {
    const formatKeys = getFormatKeys(format);
    if (Object.keys(formatKeys).length === 0) {
      push(issues, file, `format.${format}`, `未知の出力形式: '${format}'`);
      continue;
    }
    if (formatConfig === null || typeof formatConfig !== 'object' || Array.isArray(formatConfig)) continue;
    for (const [key, keyValue] of Object.entries(formatConfig as Record<string, unknown>)) {
      if (!isKnownFormatKey(format, key)) {
        push(issues, file, `format.${format}.${key}`, `未知のキー: '${key}'`);
        continue;
      }
      validateSpec(file, `format.${format}.${key}`, keyValue, formatKeys[key] as YamlKeySpec, issues);
    }
  }
}

export function validateQuartoYaml(content: string, file = '_quarto.yml'): LintResult {
  const issues: LintIssue[] = [];
  let doc: unknown;
  try {
    doc = parse(content);
  } catch (err) {
    return {
      ok: false,
      issues: [
        {
          file,
          path: '',
          message: `YAML パースエラー: ${err instanceof Error ? err.message : String(err)}`,
          severity: 'error',
        },
      ],
    };
  }
  if (doc === null || typeof doc !== 'object' || Array.isArray(doc)) {
    return { ok: true, issues: [] };
  }
  for (const [key, value] of Object.entries(doc as Record<string, unknown>)) {
    const spec = knowledge.yamlKeys.topLevel[key as keyof typeof knowledge.yamlKeys.topLevel];
    if (!spec) {
      if (isKnownCommonMetadata(key)) continue;
      push(issues, file, key, `未知のトップレベルキー: '${key}'`);
      continue;
    }
    if (key === 'format') {
      validateFormatSection(file, value, issues);
      continue;
    }
    if (key === 'execute') {
      if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
        for (const [childKey, childValue] of Object.entries(value as Record<string, unknown>)) {
          if (!isKnownExecuteKey(childKey)) {
            push(issues, file, `execute.${childKey}`, `未知のキー: '${childKey}'`);
            continue;
          }
          const spec2 = knowledge.yamlKeys.execute[childKey as keyof typeof knowledge.yamlKeys.execute];
          validateSpec(file, `execute.${childKey}`, childValue, spec2 as YamlKeySpec, issues);
        }
      }
      continue;
    }
    validateSpec(file, key, value, spec as YamlKeySpec, issues);
  }
  return { ok: issues.length === 0, issues };
}

export function validateFrontMatter(content: string, file: string): LintResult {
  const issues: LintIssue[] = [];
  let doc: unknown;
  try {
    doc = parse(content);
  } catch (err) {
    return {
      ok: false,
      issues: [
        {
          file,
          path: '',
          message: `front matter パースエラー: ${err instanceof Error ? err.message : String(err)}`,
          severity: 'error',
        },
      ],
    };
  }
  if (doc === null || typeof doc !== 'object' || Array.isArray(doc)) {
    return { ok: true, issues: [] };
  }
  for (const [key, value] of Object.entries(doc as Record<string, unknown>)) {
    const top = knowledge.yamlKeys.topLevel[key as keyof typeof knowledge.yamlKeys.topLevel];
    if (top) {
      if (key === 'format') {
        validateFormatSection(file, value, issues);
      } else if (key === 'execute') {
        const spec = knowledge.yamlKeys.execute;
        if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
          for (const [childKey, childValue] of Object.entries(value as Record<string, unknown>)) {
            if (!isKnownExecuteKey(childKey)) {
              push(issues, file, `execute.${childKey}`, `未知のキー: '${childKey}'`);
              continue;
            }
            validateSpec(
              file,
              `execute.${childKey}`,
              childValue,
              spec[childKey as keyof typeof spec] as YamlKeySpec,
              issues,
            );
          }
        }
      } else {
        validateSpec(file, key, value, top as YamlKeySpec, issues);
      }
      continue;
    }
    if (isKnownCommonMetadata(key)) continue;
    if (key === 'params' || key === 'listing' || key === 'bibliography') continue;
    push(issues, file, key, `front matter の未知キー: '${key}'`);
  }
  return { ok: issues.length === 0, issues };
}