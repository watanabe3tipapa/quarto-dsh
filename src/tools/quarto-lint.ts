import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { ToolSpec, ToolResult } from '../core/tools.js';
import { validateFrontMatter, validateQuartoYaml, type LintIssue } from './validate.js';
import type { QuartoToolContext } from './types.js';

const SKIP_DIRS = new Set(['_site', '_book', '_freeze', '_manuscript', 'node_modules', 'lib', 'docs']);

function collectQmdFiles(dir: string, depth = 0): string[] {
  if (depth > 3) return [];
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    let stat;
    try {
      stat = statSync(full);
    } catch {
      continue;
    }
    if (stat.isDirectory()) {
      if (!SKIP_DIRS.has(name)) out.push(...collectQmdFiles(full, depth + 1));
    } else if (name.endsWith('.qmd') && !name.startsWith('_')) {
      out.push(full);
    }
  }
  return out;
}

function extractFrontMatter(content: string): { yaml: string; rest: string } | null {
  if (!content.startsWith('---')) return null;
  const end = content.indexOf('\n---', 3);
  if (end === -1) return null;
  return { yaml: content.slice(3, end), rest: content.slice(end + 4) };
}

export const quartoLint: ToolSpec = {
  id: 'quarto-lint',
  name: 'quarto-lint',
  description: 'Validate _quarto.yml keys and qmd front matter against the frozen knowledge dictionary',
  schema: {
    type: 'object',
    properties: {
      cwd: { type: 'string', description: 'プロジェクトディレクトリ (既定: 現在)' },
    },
  },
  render: 'terminal',
  execute(args, tctx) {
    const ctx = tctx as QuartoToolContext;
    const cwd = (args.cwd as string | undefined) ?? ctx.cwd;
    const issues: LintIssue[] = [];
    const result: ToolResult = { ok: true, value: { issues: [] } };

    const yamlFile = join(cwd, '_quarto.yml');
    if (existsSync(yamlFile)) {
      const res = validateQuartoYaml(readFileSync(yamlFile, 'utf8'), '_quarto.yml');
      issues.push(...res.issues);
    }

    for (const file of collectQmdFiles(cwd)) {
      const content = readFileSync(file, 'utf8');
      const fm = extractFrontMatter(content);
      if (!fm) continue;
      const rel = file.startsWith(cwd + '/') ? file.slice(cwd.length + 1) : file;
      const res = validateFrontMatter(fm.yaml, rel);
      issues.push(...res.issues);
    }

    result.ok = issues.length === 0;
    result.value = { issues };
    result.rendered = renderIssues(issues);
    if (!result.ok) result.error = `${issues.length} 件の問題が見つかりました`;
    return result;
  },
};

export function renderIssues(issues: LintIssue[]): string {
  if (issues.length === 0) return 'OK: 問題はありません。';
  const lines = issues.map((issue) => {
    const loc = issue.path ? `:${issue.path}` : '';
    return `[${issue.severity}] ${issue.file}${loc} — ${issue.message}`;
  });
  return lines.join('\n');
}