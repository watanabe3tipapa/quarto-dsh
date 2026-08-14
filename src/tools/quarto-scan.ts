import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ToolSpec, ToolResult } from '../core/tools.js';
import { getCalloutTypes, getChunkOptions } from '../knowledge/index.js';
import type { QuartoToolContext } from './types.js';
import { renderIssues } from './quarto-lint.js';
import type { LintIssue } from './validate.js';

export interface ScanIssue {
  file: string;
  line: number;
  message: string;
  severity: 'error' | 'warning' | 'info';
}

export function scanQmd(content: string, file: string): ScanIssue[] {
  const issues: ScanIssue[] = [];
  const lines = content.split('\n');
  const labels = new Set<string>();
  const refs: { id: string; line: number }[] = [];
  let inCodeBlock: string | null = null;
  let divBalance = 0;

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();

    const fence = trimmed.match(/^(`{3,4})\s*(.*)$/);
    if (fence) {
      if (inCodeBlock !== null) {
        if (inCodeBlock === fence[1]) inCodeBlock = null;
      } else {
        inCodeBlock = fence[1];
      }
      continue;
    }

    if (inCodeBlock !== null) {
      const opt = trimmed.match(/^#\|\s*([A-Za-z0-9_-]+)\s*:/);
      if (opt && !getChunkOptions().includes(opt[1])) {
        issues.push({
          file,
          line: i + 1,
          message: `未知のチャンクオプション: '#| ${opt[1]}'`,
          severity: 'warning',
        });
      }
      continue;
    }

    const divFence = trimmed.match(/^:{3,4}\s*(.*)$/);
    if (divFence) {
      if (divFence[1].trim() === '') {
        divBalance = Math.max(0, divBalance - 1);
      } else {
        divBalance++;
      }
    }

    const calloutMatch = trimmed.match(/\{\s*\.(callout-\w+)\s*\}/);
    if (calloutMatch) {
      const type = calloutMatch[1].replace('callout-', '');
      if (!getCalloutTypes().includes(type)) {
        issues.push({
          file,
          line: i + 1,
          message: `未知の callout 型: 'callout-${type}' (有効: ${getCalloutTypes().join(', ')})`,
          severity: 'error',
        });
      }
    }

    const refMatch = trimmed.match(/@(fig|tbl|sec|eq|lst)-([A-Za-z0-9_-]+)/);
    if (refMatch) {
      refs.push({ id: `${refMatch[1]}-${refMatch[2]}`, line: i + 1 });
    }

    const labelDef =
      trimmed.match(/\{\s*#(fig|tbl|sec|eq|lst)-[^}\s]+\s*\}/) ??
      trimmed.match(/#\| label:\s*(fig|tbl|sec|eq|lst)-[^\s]+/);
    if (labelDef) {
      labels.add(labelDef[1]);
    }

    if (trimmed.includes('{{<') && !/{{<\s*var\s+[A-Za-z0-9_-]+\s*>}}/.test(trimmed)) {
      issues.push({
        file,
        line: i + 1,
        message: `shortcode 構文が不正です (期待: {{< var name >}}): ${trimmed}`,
        severity: 'warning',
      });
    }
  }

  if (inCodeBlock !== null) {
    issues.push({
      file,
      line: lines.length,
      message: 'コードブロックが閉じられていません',
      severity: 'error',
    });
  }
  if (divBalance !== 0) {
    issues.push({
      file,
      line: lines.length,
      message: `Div の開閉が釣り合っていません (残り ${divBalance})`,
      severity: 'error',
    });
  }

  for (const ref of refs) {
    if (!labels.has(ref.id)) {
      issues.push({
        file,
        line: ref.line,
        message: `未定義の相互参照: '@${ref.id}' (fig は #| label: で定義)`,
        severity: 'warning',
      });
    }
  }

  return issues;
}

export const quartoScan: ToolSpec = {
  id: 'quarto-scan',
  name: 'quarto-scan',
  description: 'Scan a .qmd for notation issues (callouts, chunk options, cross-references, div balance)',
  schema: {
    type: 'object',
    properties: {
      file: { type: 'string', description: '対象 .qmd ファイル (cwd からの相対)' },
      cwd: { type: 'string', description: 'プロジェクトディレクトリ (既定: 現在)' },
    },
  },
  render: 'diff',
  execute(args, tctx) {
    const ctx = tctx as QuartoToolContext;
    const cwd = (args.cwd as string | undefined) ?? ctx.cwd;
    const file = (args.file as string | undefined) ?? 'index.qmd';
    const full = join(cwd, file);
    let content: string;
    try {
      content = readFileSync(full, 'utf8');
    } catch {
      return { ok: false, error: `ファイルを読めません: ${full}` };
    }
    const issues: LintIssue[] = scanQmd(content, file).map((s) => ({
      file: s.file,
      path: `line ${s.line}`,
      message: s.message,
      severity: s.severity,
    }));
    const result: ToolResult = {
      ok: issues.length === 0,
      value: { issues },
      rendered: renderIssues(issues),
    };
    if (!result.ok) result.error = `${issues.length} 件の問題が見つかりました`;
    return result;
  },
};